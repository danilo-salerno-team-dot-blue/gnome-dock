import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as AppFavorites from 'resource:///org/gnome/shell/ui/appFavorites.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {Intellihide} from './intellihide.js';
import {TrashMonitor} from './trash.js';

const ANIMATION_TIME_MS = 180;
const EDGE_TRIGGER_SIZE = 4;
const MAX_INDICATOR_DOTS = 4;
const DOCK_PADDING_EXTRA = 16;
const TOOLTIP_OFFSET = 10;

const ACCENT_CLASSES = {
    ubuntu: 'fud-accent-ubuntu',
    fedora: 'fud-accent-fedora',
    neutral: 'fud-accent-neutral',
};

/**
 * A single Ubuntu-style dock instance bound to one monitor.
 */
export class UbuntuDock {
    constructor(monitor, settings, openPrefsCallback) {
        this._monitor = monitor;
        this._settings = settings;
        this._openPrefs = openPrefsCallback;
        this._destroyed = false;

        this._position = settings.get_string('dock-position');
        this._extendPanel = settings.get_boolean('extend-panel');
        this._dockFixed = settings.get_boolean('dock-fixed');
        this._iconSize = settings.get_int('icon-size');
        this._opacity = settings.get_int('background-opacity');
        this._clickAction = settings.get_string('click-action');
        this._showTrash = settings.get_boolean('show-trash');
        this._showAppsButton = settings.get_boolean('show-apps-button');
        this._accentStyle = settings.get_string('accent-style');

        this._isVertical = this._position === 'left' || this._position === 'right';
        this._dockHidden = false;
        this._pointerInside = false;
        this._edgeHovered = false;
        this._menuOpenCount = 0;
        this._hideDelayId = 0;
        this._rebuildId = 0;
        this._lastRect = null;

        this._appButtons = new Map();
        this._buttonSignals = [];
        this._globalSignals = [];
        this._menus = [];
        this._menuManager = new PopupMenu.PopupMenuManager(Main.uiGroup);

        this._trashMonitor = null;
        this._trashButton = null;
        this._trashIcon = null;
        this._appsButton = null;
        this._intellihide = null;
        this._edgeTrigger = null;

        this._buildUI();
        this._connectSignals();
        this._rebuildApps();
        this._updateGeometry();

        if (!this._dockFixed) {
            this._createEdgeTrigger();
            this._intellihide = new Intellihide(
                this._monitor.index,
                () => this._lastRect,
                overlapped => this._onOverlapChanged(overlapped)
            );
        }
    }

    _buildUI() {
        const orientation = this._isVertical
            ? Clutter.Orientation.VERTICAL
            : Clutter.Orientation.HORIZONTAL;

        const accentClass = ACCENT_CLASSES[this._accentStyle] ?? ACCENT_CLASSES.ubuntu;
        const modeClass = this._extendPanel ? 'fud-extended' : 'fud-floating';

        this._actor = new St.BoxLayout({
            name: 'fedora-ubuntu-dock',
            style_class: `fud-dock fud-pos-${this._position} ${modeClass} ${accentClass}`,
            orientation,
            reactive: true,
            track_hover: true,
            x_expand: false,
            y_expand: false,
        });

        this._applySurfaceStyle();

        // Scrollable app area keeps the dock usable on small displays
        this._appsScroll = new St.ScrollView({
            style_class: 'fud-scroll',
            hscrollbar_policy: this._isVertical ? St.PolicyType.NEVER : St.PolicyType.EXTERNAL,
            vscrollbar_policy: this._isVertical ? St.PolicyType.EXTERNAL : St.PolicyType.NEVER,
            x_expand: !this._isVertical && this._extendPanel,
            y_expand: this._isVertical && this._extendPanel,
            overlay_scrollbars: true,
        });

        this._appsBox = new St.BoxLayout({
            style_class: 'fud-apps-box',
            orientation,
            x_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
            y_align: this._isVertical ? Clutter.ActorAlign.START : Clutter.ActorAlign.CENTER,
        });
        this._appsScroll.set_child(this._appsBox);
        this._actor.add_child(this._appsScroll);

        // Optional trailing section (Trash + Show Applications button)
        this._footerBox = new St.BoxLayout({
            style_class: 'fud-footer-box',
            orientation,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        if (this._showTrash)
            this._addTrashButton();

        if (this._showAppsButton)
            this._addShowAppsButton();

        if (this._showTrash || this._showAppsButton)
            this._actor.add_child(this._footerBox);

        this._tooltip = new St.Label({
            style_class: 'fud-tooltip',
            visible: false,
        });
        Main.layoutManager.uiGroup.add_child(this._tooltip);

        Main.layoutManager.addChrome(this._actor, {
            affectsStruts: this._dockFixed,
            trackFullscreen: true,
        });

        // Respect hover state for auto-hide
        this._actor.connect('notify::hover', () => {
            this._pointerInside = this._actor.hover;
            if (!this._dockFixed)
                this._updateVisibility();
        });

        // Update geometry whenever content size changes in floating mode
        this._actor.connect('notify::allocation', () => {
            if (!this._extendPanel)
                this._positionFloating();
        });

        // Hide the dock while Overview is open so GNOME's overview dash stays clean
        if (Main.overview.visible)
            this._actor.hide();
    }

    _applySurfaceStyle() {
        const alpha = Math.max(0.1, Math.min(1, this._opacity / 100)).toFixed(2);
        const dockThickness = this._iconSize + DOCK_PADDING_EXTRA;
        const sizeRule = this._isVertical
            ? `width: ${dockThickness}px;`
            : `height: ${dockThickness}px;`;

        this._actor.set_style(
            `background-color: rgba(26, 26, 28, ${alpha}); ${sizeRule}`
        );
    }

    _createEdgeTrigger() {
        this._edgeTrigger = new St.Widget({
            name: 'fedora-ubuntu-dock-trigger',
            reactive: true,
            track_hover: true,
            visible: true,
        });

        this._positionEdgeTrigger();

        this._edgeTrigger.connect('notify::hover', () => {
            this._edgeHovered = this._edgeTrigger.hover;
            if (this._edgeHovered)
                this._showDock();
            else
                this._scheduleHide();
        });

        Main.layoutManager.addChrome(this._edgeTrigger, {
            affectsStruts: false,
            trackFullscreen: true,
        });
    }

    _positionEdgeTrigger() {
        if (!this._edgeTrigger)
            return;

        const m = this._monitor;
        const topBarH = this._getTopBarHeight();

        if (this._position === 'left') {
            this._edgeTrigger.set_position(m.x, m.y + topBarH);
            this._edgeTrigger.set_size(EDGE_TRIGGER_SIZE, m.height - topBarH);
        } else if (this._position === 'right') {
            this._edgeTrigger.set_position(m.x + m.width - EDGE_TRIGGER_SIZE, m.y + topBarH);
            this._edgeTrigger.set_size(EDGE_TRIGGER_SIZE, m.height - topBarH);
        } else {
            this._edgeTrigger.set_position(m.x, m.y + m.height - EDGE_TRIGGER_SIZE);
            this._edgeTrigger.set_size(m.width, EDGE_TRIGGER_SIZE);
        }
    }

    _getTopBarHeight() {
        if (this._monitor.index === Main.layoutManager.primaryIndex && Main.panel?.visible)
            return Math.round(Main.panel.height || 0);
        return 0;
    }

    _updateGeometry() {
        const m = this._monitor;
        const topBarH = this._getTopBarHeight();
        const thickness = this._iconSize + DOCK_PADDING_EXTRA;

        if (this._extendPanel) {
            if (this._position === 'left') {
                this._lastRect = {
                    x: m.x,
                    y: m.y + topBarH,
                    width: thickness,
                    height: Math.max(0, m.height - topBarH),
                };
            } else if (this._position === 'right') {
                this._lastRect = {
                    x: m.x + m.width - thickness,
                    y: m.y + topBarH,
                    width: thickness,
                    height: Math.max(0, m.height - topBarH),
                };
            } else {
                this._lastRect = {
                    x: m.x,
                    y: m.y + m.height - thickness,
                    width: m.width,
                    height: thickness,
                };
            }

            this._actor.set_position(this._lastRect.x, this._lastRect.y);
            this._actor.set_size(this._lastRect.width, this._lastRect.height);
        } else {
            this._actor.set_size(-1, -1);
            this._positionFloating();
        }

        this._positionEdgeTrigger();
    }

    _positionFloating() {
        if (!this._actor || this._destroyed)
            return;

        const m = this._monitor;
        const topBarH = this._getTopBarHeight();
        const margin = 8;
        const [, natW] = this._actor.get_preferred_width(-1);
        const [, natH] = this._actor.get_preferred_height(-1);
        const thickness = this._iconSize + DOCK_PADDING_EXTRA;

        if (this._position === 'left') {
            const availH = m.height - topBarH - margin * 2;
            const h = Math.min(Math.max(natH, thickness), availH);
            const y = Math.round(m.y + topBarH + (m.height - topBarH - h) / 2);
            this._lastRect = {x: m.x + margin, y, width: thickness, height: h};
        } else if (this._position === 'right') {
            const availH = m.height - topBarH - margin * 2;
            const h = Math.min(Math.max(natH, thickness), availH);
            const y = Math.round(m.y + topBarH + (m.height - topBarH - h) / 2);
            this._lastRect = {x: m.x + m.width - thickness - margin, y, width: thickness, height: h};
        } else {
            const availW = m.width - margin * 2;
            const w = Math.min(Math.max(natW, thickness), availW);
            const x = Math.round(m.x + (m.width - w) / 2);
            this._lastRect = {x, y: m.y + m.height - thickness - margin, width: w, height: thickness};
        }

        if (!this._dockHidden)
            this._actor.set_position(this._lastRect.x, this._lastRect.y);
    }

    _connectSignals() {
        const appSystem = Shell.AppSystem.get_default();
        const appFavorites = AppFavorites.getAppFavorites();
        const windowTracker = Shell.WindowTracker.get_default();

        this._globalSignals.push(
            [appSystem, appSystem.connect('app-state-changed', () => this._scheduleRebuild())],
            [appSystem, appSystem.connect('installed-changed', () => this._scheduleRebuild())],
            [appFavorites, appFavorites.connect('changed', () => this._scheduleRebuild())],
            [windowTracker, windowTracker.connect('notify::focus-app', () => this._updateAppStates())],
            [Main.overview, Main.overview.connect('showing', () => this._onOverviewShowing())],
            [Main.overview, Main.overview.connect('hidden', () => this._onOverviewHidden())]
        );

        if (Main.panel) {
            this._globalSignals.push(
                [Main.panel, Main.panel.connect('notify::height', () => this._updateGeometry())]
            );
        }
    }

    _onOverviewShowing() {
        this._hideTooltip();
        this._actor.hide();
        if (this._edgeTrigger)
            this._edgeTrigger.hide();
    }

    _onOverviewHidden() {
        if (this._destroyed)
            return;

        if (this._edgeTrigger)
            this._edgeTrigger.show();

        this._actor.show();
        if (!this._dockFixed && this._intellihide) {
            this._intellihide.forceCheck();
            this._updateVisibility();
        }
    }

    _onOverlapChanged(_overlapped) {
        this._updateVisibility();
    }

    _updateVisibility() {
        if (this._dockFixed || Main.overview.visible)
            return;

        if (this._pointerInside || this._edgeHovered || this._menuOpenCount > 0) {
            this._showDock();
            return;
        }

        if (this._intellihide?.overlapped)
            this._scheduleHide();
        else
            this._showDock();
    }

    _cancelHideDelay() {
        if (this._hideDelayId) {
            GLib.source_remove(this._hideDelayId);
            this._hideDelayId = 0;
        }
    }

    _scheduleHide() {
        this._cancelHideDelay();
        this._hideDelayId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 260, () => {
            this._hideDelayId = 0;
            if (!this._pointerInside && !this._edgeHovered && this._menuOpenCount === 0 &&
                !this._dockFixed && this._intellihide?.overlapped)
                this._hideDock();
            return GLib.SOURCE_REMOVE;
        });
    }

    _showDock() {
        this._cancelHideDelay();
        if (!this._dockHidden || !this._lastRect)
            return;

        this._dockHidden = false;
        this._actor.remove_all_transitions();
        this._actor.ease({
            x: this._lastRect.x,
            y: this._lastRect.y,
            opacity: 255,
            duration: ANIMATION_TIME_MS,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }

    _hideDock() {
        if (this._dockHidden || !this._lastRect)
            return;

        this._hideTooltip();
        this._dockHidden = true;

        let targetX = this._lastRect.x;
        let targetY = this._lastRect.y;

        if (this._position === 'left')
            targetX = this._monitor.x - this._lastRect.width;
        else if (this._position === 'right')
            targetX = this._monitor.x + this._monitor.width;
        else
            targetY = this._monitor.y + this._monitor.height;

        this._actor.remove_all_transitions();
        this._actor.ease({
            x: targetX,
            y: targetY,
            opacity: 0,
            duration: ANIMATION_TIME_MS,
            mode: Clutter.AnimationMode.EASE_IN_QUAD,
        });
    }

    _scheduleRebuild() {
        if (this._destroyed || this._rebuildId)
            return;

        this._rebuildId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._rebuildId = 0;
            this._rebuildApps();
            return GLib.SOURCE_REMOVE;
        });
    }

    _clearAppButtons() {
        for (const [obj, id] of this._buttonSignals) {
            try {
                obj.disconnect(id);
            } catch {
                // Actor already finalized
            }
        }
        this._buttonSignals = [];

        for (const menu of this._menus) {
            this._menuManager.removeMenu(menu);
            menu.destroy();
        }
        this._menus = [];

        this._appsBox.destroy_all_children();
        this._appButtons.clear();
    }

    _rebuildApps() {
        if (this._destroyed)
            return;

        this._hideTooltip();
        this._clearAppButtons();

        const favorites = AppFavorites.getAppFavorites().getFavorites();
        const favoriteIds = new Set(favorites.map(app => app.get_id()));
        const running = Shell.AppSystem.get_default().get_running();

        const orderedApps = [...favorites];
        for (const app of running) {
            if (!favoriteIds.has(app.get_id()))
                orderedApps.push(app);
        }

        for (const app of orderedApps) {
            const item = this._createAppButton(app);
            this._appsBox.add_child(item.container);
            this._appButtons.set(app.get_id(), item);
        }

        this._updateAppStates();

        if (!this._extendPanel)
            this._positionFloating();
    }

    _createAppButton(app) {
        const container = new St.Widget({
            style_class: 'fud-app-item',
            layout_manager: new Clutter.BinLayout(),
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        const button = new St.Button({
            style_class: 'fud-app-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        const iconActor = app.create_icon_texture(this._iconSize);
        iconActor.set_size(this._iconSize, this._iconSize);
        button.set_child(iconActor);
        container.add_child(button);

        const dotsBox = new St.BoxLayout({
            style_class: 'fud-dots-box',
            orientation: this._isVertical
                ? Clutter.Orientation.VERTICAL
                : Clutter.Orientation.HORIZONTAL,
            x_align: this._position === 'left'
                ? Clutter.ActorAlign.START
                : this._position === 'right'
                    ? Clutter.ActorAlign.END
                    : Clutter.ActorAlign.CENTER,
            y_align: this._position === 'bottom'
                ? Clutter.ActorAlign.END
                : Clutter.ActorAlign.CENTER,
            x_expand: true,
            y_expand: true,
        });
        container.add_child(dotsBox);

        const menu = this._createAppMenu(button, app);
        this._menus.push(menu);

        this._buttonSignals.push(
            [button, button.connect('clicked', (_btn, btnNum) => {
                if (btnNum === Clutter.BUTTON_PRIMARY || btnNum === undefined)
                    this._activateApp(app);
            })],
            [button, button.connect('button-press-event', (_btn, event) => {
                const btnNum = event.get_button();
                if (btnNum === Clutter.BUTTON_SECONDARY) {
                    this._hideTooltip();
                    this._refreshAppMenu(menu, app);
                    menu.toggle();
                    return Clutter.EVENT_STOP;
                }
                if (btnNum === Clutter.BUTTON_MIDDLE) {
                    app.open_new_window(-1);
                    return Clutter.EVENT_STOP;
                }
                return Clutter.EVENT_PROPAGATE;
            })],
            [button, button.connect('scroll-event', (_btn, event) => {
                return this._handleAppScroll(app, event);
            })],
            [button, button.connect('notify::hover', () => {
                if (button.hover && !menu.isOpen)
                    this._showTooltip(button, app.get_name());
                else
                    this._hideTooltip();
            })]
        );

        return {app, container, button, dotsBox, menu};
    }

    _getAppWindows(app) {
        const all = app.get_windows().filter(w => !w.is_skip_taskbar());
        if (all.length === 0)
            return [];

        const activeWs = global.workspace_manager.get_active_workspace();
        const onWs = all.filter(w => w.located_on_workspace(activeWs));
        return onWs.length > 0 ? onWs : all;
    }

    _activateApp(app) {
        const windows = this._getAppWindows(app);
        if (windows.length === 0) {
            app.activate();
            return;
        }

        const focusWin = global.display.get_focus_window();
        if (windows.length === 1) {
            const win = windows[0];
            if (focusWin === win && this._clickAction === 'focus-or-minimize')
                win.minimize();
            else
                Main.activateWindow(win);
            return;
        }

        const idx = windows.indexOf(focusWin);
        const nextWin = windows[(idx + 1) % windows.length];
        Main.activateWindow(nextWin);
    }

    _handleAppScroll(app, event) {
        const dir = event.get_scroll_direction();
        if (dir !== Clutter.ScrollDirection.UP && dir !== Clutter.ScrollDirection.DOWN)
            return Clutter.EVENT_PROPAGATE;

        const windows = this._getAppWindows(app);
        if (windows.length <= 1)
            return Clutter.EVENT_PROPAGATE;

        const focusWin = global.display.get_focus_window();
        const idx = Math.max(0, windows.indexOf(focusWin));
        const delta = dir === Clutter.ScrollDirection.UP ? -1 : 1;
        const nextIdx = (idx + delta + windows.length) % windows.length;
        Main.activateWindow(windows[nextIdx]);
        return Clutter.EVENT_STOP;
    }

    _createAppMenu(sourceActor, app) {
        const side = this._getMenuSide();
        const menu = new PopupMenu.PopupMenu(sourceActor, 0.5, side);
        menu.actor.add_style_class_name('fud-popup-menu');
        Main.uiGroup.add_child(menu.actor);
        menu.actor.hide();

        menu.connect('open-state-changed', (_m, isOpen) => {
            this._menuOpenCount += isOpen ? 1 : -1;
            this._menuOpenCount = Math.max(0, this._menuOpenCount);
            if (!isOpen)
                this._updateVisibility();
        });

        this._menuManager.addMenu(menu);
        this._refreshAppMenu(menu, app);
        return menu;
    }

    _refreshAppMenu(menu, app) {
        menu.removeAll();

        const appFavorites = AppFavorites.getAppFavorites();
        const appId = app.get_id();
        const isFavorite = appFavorites.isFavorite(appId);
        const windows = app.get_windows().filter(w => !w.is_skip_taskbar());

        const newWinItem = new PopupMenu.PopupMenuItem('New Window');
        newWinItem.connect('activate', () => app.open_new_window(-1));
        menu.addMenuItem(newWinItem);

        const pinItem = new PopupMenu.PopupMenuItem(
            isFavorite ? 'Unpin from Dock' : 'Pin to Dock'
        );
        pinItem.connect('activate', () => {
            if (appFavorites.isFavorite(appId))
                appFavorites.removeFavorite(appId);
            else
                appFavorites.addFavorite(appId);
        });
        menu.addMenuItem(pinItem);

        if (windows.length > 0) {
            menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            const quitLabel = windows.length > 1
                ? `Quit (${windows.length} windows)`
                : 'Quit';
            const quitItem = new PopupMenu.PopupMenuItem(quitLabel);
            quitItem.connect('activate', () => app.request_quit());
            menu.addMenuItem(quitItem);
        }

        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const prefsItem = new PopupMenu.PopupMenuItem('Dock Settings');
        prefsItem.connect('activate', () => this._openPrefs());
        menu.addMenuItem(prefsItem);
    }

    _updateAppStates() {
        if (this._destroyed)
            return;

        const focusApp = Shell.WindowTracker.get_default().focus_app;

        for (const item of this._appButtons.values()) {
            const windows = item.app.get_windows().filter(w => !w.is_skip_taskbar());
            const count = Math.min(windows.length, MAX_INDICATOR_DOTS);
            const isFocused = focusApp === item.app && count > 0;

            if (isFocused)
                item.button.add_style_class_name('fud-focused');
            else
                item.button.remove_style_class_name('fud-focused');

            item.dotsBox.destroy_all_children();
            for (let i = 0; i < count; i++) {
                const dot = new St.Widget({
                    style_class: isFocused ? 'fud-dot fud-dot-focused' : 'fud-dot',
                });
                item.dotsBox.add_child(dot);
            }
        }
    }

    _addTrashButton() {
        const iconSize = Math.max(24, Math.round(this._iconSize * 0.85));

        this._trashButton = new St.Button({
            style_class: 'fud-app-button fud-utility-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._trashIcon = new St.Icon({
            icon_name: 'user-trash',
            icon_size: iconSize,
        });
        this._trashButton.set_child(this._trashIcon);
        this._footerBox.add_child(this._trashButton);

        this._trashMonitor = new TrashMonitor(() => {
            if (this._trashIcon && !this._destroyed)
                this._trashIcon.icon_name = this._trashMonitor.iconName;
        });

        const menu = new PopupMenu.PopupMenu(this._trashButton, 0.5, this._getMenuSide());
        menu.actor.add_style_class_name('fud-popup-menu');
        Main.uiGroup.add_child(menu.actor);
        menu.actor.hide();
        menu.connect('open-state-changed', (_m, isOpen) => {
            this._menuOpenCount += isOpen ? 1 : -1;
            this._menuOpenCount = Math.max(0, this._menuOpenCount);
            if (!isOpen)
                this._updateVisibility();
        });
        this._menuManager.addMenu(menu);
        this._trashMenu = menu;

        const openItem = new PopupMenu.PopupMenuItem('Open Trash');
        openItem.connect('activate', () => this._trashMonitor?.open());
        menu.addMenuItem(openItem);

        const emptyItem = new PopupMenu.PopupMenuItem('Empty Trash');
        emptyItem.connect('activate', () => this._trashMonitor?.empty());
        menu.addMenuItem(emptyItem);

        this._trashButton.connect('clicked', () => this._trashMonitor?.open());
        this._trashButton.connect('button-press-event', (_btn, event) => {
            if (event.get_button() === Clutter.BUTTON_SECONDARY) {
                this._hideTooltip();
                emptyItem.setSensitive(!this._trashMonitor?.isEmpty);
                menu.toggle();
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
        this._trashButton.connect('notify::hover', () => {
            if (this._trashButton.hover && !menu.isOpen)
                this._showTooltip(this._trashButton, 'Trash');
            else
                this._hideTooltip();
        });
    }

    _addShowAppsButton() {
        const iconSize = Math.max(22, Math.round(this._iconSize * 0.62));

        this._appsButton = new St.Button({
            style_class: 'fud-app-button fud-show-apps-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        const icon = new St.Icon({
            icon_name: 'view-app-grid-symbolic',
            icon_size: iconSize,
        });
        this._appsButton.set_child(icon);
        this._footerBox.add_child(this._appsButton);

        this._appsButton.connect('clicked', () => {
            this._hideTooltip();
            if (Main.overview.visible && Main.overview.dash?.showAppsButton?.checked) {
                Main.overview.hide();
            } else if (typeof Main.overview.showApps === 'function') {
                Main.overview.showApps();
            } else {
                Main.overview.show();
                if (Main.overview.dash?.showAppsButton)
                    Main.overview.dash.showAppsButton.checked = true;
            }
        });

        this._appsButton.connect('notify::hover', () => {
            if (this._appsButton.hover)
                this._showTooltip(this._appsButton, 'Show Applications');
            else
                this._hideTooltip();
        });
    }

    _getMenuSide() {
        if (this._position === 'left')
            return St.Side.LEFT;
        if (this._position === 'right')
            return St.Side.RIGHT;
        return St.Side.BOTTOM;
    }

    _showTooltip(anchor, text) {
        if (!text || this._dockHidden)
            return;

        this._tooltip.set_text(text);
        this._tooltip.show();

        const [ax, ay] = anchor.get_transformed_position();
        const [aw, ah] = anchor.get_transformed_size();
        const [, tw] = this._tooltip.get_preferred_width(-1);
        const [, th] = this._tooltip.get_preferred_height(-1);

        let x = ax;
        let y = ay;

        if (this._position === 'left') {
            x = ax + aw + TOOLTIP_OFFSET;
            y = ay + (ah - th) / 2;
        } else if (this._position === 'right') {
            x = ax - tw - TOOLTIP_OFFSET;
            y = ay + (ah - th) / 2;
        } else {
            x = ax + (aw - tw) / 2;
            y = ay - th - TOOLTIP_OFFSET;
        }

        this._tooltip.set_position(Math.round(x), Math.round(y));
    }

    _hideTooltip() {
        this._tooltip?.hide();
    }

    destroy() {
        this._destroyed = true;
        this._cancelHideDelay();

        if (this._rebuildId) {
            GLib.source_remove(this._rebuildId);
            this._rebuildId = 0;
        }

        if (this._intellihide) {
            this._intellihide.destroy();
            this._intellihide = null;
        }

        if (this._trashMonitor) {
            this._trashMonitor.destroy();
            this._trashMonitor = null;
        }

        if (this._trashMenu) {
            this._menuManager.removeMenu(this._trashMenu);
            this._trashMenu.destroy();
            this._trashMenu = null;
        }

        for (const [obj, id] of this._globalSignals) {
            try {
                obj.disconnect(id);
            } catch {
                // Object already disposed
            }
        }
        this._globalSignals = [];

        this._clearAppButtons();

        if (this._tooltip) {
            Main.layoutManager.uiGroup.remove_child(this._tooltip);
            this._tooltip.destroy();
            this._tooltip = null;
        }

        if (this._edgeTrigger) {
            Main.layoutManager.removeChrome(this._edgeTrigger);
            this._edgeTrigger.destroy();
            this._edgeTrigger = null;
        }

        if (this._actor) {
            Main.layoutManager.removeChrome(this._actor);
            this._actor.destroy();
            this._actor = null;
        }
    }
}
