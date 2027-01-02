// SPDX-License-Identifier: GPL-3.0-or-later

import Atk from 'gi://Atk';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

// Official GNOME 47–51 org.gnome.desktop.interface accent-color RGB palette
const GNOME_ACCENT_RGB = {
    blue: [0.21, 0.52, 0.89],
    teal: [0.13, 0.56, 0.64],
    green: [0.23, 0.58, 0.51],
    yellow: [0.78, 0.53, 0.02],
    orange: [0.93, 0.36, 0.00],
    red: [0.90, 0.24, 0.28],
    pink: [0.84, 0.38, 0.60],
    purple: [0.57, 0.25, 0.67],
    slate: [0.44, 0.48, 0.56],
};

import * as AppFavorites from 'resource:///org/gnome/shell/ui/appFavorites.js';
import {AppMenu} from 'resource:///org/gnome/shell/ui/appMenu.js';
import {Dash} from 'resource:///org/gnome/shell/ui/dash.js';
import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {BadgeMonitor, normalizeDesktopId} from './badges.js';
import {drawAppGridIcon, drawTrashIcon} from './icons.js';
import {Intellihide} from './intellihide.js';
import {
    createShelfReflection,
    updateShelfReflectionGeometry,
    updateShelfReflectionStyle,
} from './reflections.js';
import {drawShelf3D} from './shelf3d.js';
import {drawSurface2D} from './surface2d.js';
import {DockTooltip} from './tooltip.js';
import {TrashMonitor} from './trash.js';
import {MountMonitor} from './volumes.js';
import {flushPendingPreviewDestroys, showWindowPreviewMenu} from './windowPreviews.js';

const ANIMATION_TIME_MS = 180;
const HOVER_ANIMATION_MS = 135;
const EDGE_TRIGGER_SIZE = 4;
const MAX_INDICATOR_DOTS = 4;
const MIN_ICON_SIZE = 12;
const DEFAULT_ICON_SIZE = 46;
const SCREEN_EDGE_GUTTER = 20;

const ACCENT_CLASSES = {
    system: 'gd-accent-system',
    orange: 'gd-accent-orange',
    blue: 'gd-accent-blue',
    neutral: 'gd-accent-neutral',
};

const STYLE_CLASSES = {
    classic: 'gd-style-classic',
    'shelf-3d': 'gd-style-shelf-3d',
    'shelf-3d-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark',
    'shelf-wood': 'gd-style-shelf-3d gd-style-shelf-wood',
    'shelf-wood-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-wood gd-style-shelf-wood-dark',
    'shelf-metal-light': 'gd-style-shelf-3d gd-style-shelf-metal-light',
    'shelf-metal-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-metal-dark',
    'shelf-matte-light': 'gd-style-shelf-3d gd-style-shelf-matte-light',
    'shelf-matte-dark': 'gd-style-shelf-3d gd-style-shelf-3d-dark gd-style-shelf-matte-dark',
    'classic-light': 'gd-style-classic-light',
    frosted: 'gd-style-frosted',
    'frosted-light': 'gd-style-frosted-light',
    'minimal-dark': 'gd-style-minimal gd-style-minimal-dark',
    'minimal-light': 'gd-style-minimal gd-style-minimal-light',
    'liquid-dark': 'gd-style-liquid gd-style-liquid-dark',
    'liquid-light': 'gd-style-liquid gd-style-liquid-light',
};

const HOVER_PROFILES = {
    classic: {scale: 1.16, lift: 5},
    'classic-light': {scale: 1.16, lift: 5},
    'shelf-3d': {scale: 1.24, lift: 7},
    'shelf-3d-dark': {scale: 1.24, lift: 7},
    'shelf-wood': {scale: 1.24, lift: 7},
    'shelf-wood-dark': {scale: 1.24, lift: 7},
    'shelf-metal-light': {scale: 1.24, lift: 7},
    'shelf-metal-dark': {scale: 1.24, lift: 7},
    'shelf-matte-light': {scale: 1.24, lift: 7},
    'shelf-matte-dark': {scale: 1.24, lift: 7},
    frosted: {scale: 1.16, lift: 5},
    'frosted-light': {scale: 1.16, lift: 5},
    'minimal-dark': {scale: 1.22, lift: 6},
    'minimal-light': {scale: 1.22, lift: 6},
    'liquid-dark': {scale: 1.44, lift: 14},
    'liquid-light': {scale: 1.44, lift: 14},
};

/**
 * A single Shelf Dock instance bound to one monitor.
 * Replaces GNOME's built-in Overview dash seamlessly across desktop and Overview.
 */
export class ShelfDock {
    constructor(monitor, settings, openPrefsCallback) {
        this._monitor = monitor;
        this._settings = settings;
        this._openPrefs = openPrefsCallback;
        this._destroyed = false;

        this._position = settings.get_string('dock-position');
        this._dockStyle = settings.get_string('dock-style');
        this._extendPanel = settings.get_boolean('extend-panel');
        this._dockFixed = settings.get_boolean('dock-fixed');
        this._hoverAnimation = settings.get_boolean('hover-animation');
        this._preferredIconSize = settings.get_int('icon-size');
        this._effectiveIconSize = this._preferredIconSize;
        this._opacity = settings.get_int('background-opacity');
        this._backgroundBlur = settings.get_boolean('background-blur');
        this._blurRadius = settings.get_int('blur-radius');
        this._edgeMargin = settings.get_int('edge-margin');
        this._clickAction = settings.get_string('click-action');
        this._showTrash = settings.get_boolean('show-trash');
        this._showAppsButton = settings.get_boolean('show-apps-button');
        this._accentStyle = settings.get_string('accent-style');
        this._shelfIconEffect = settings.get_string('shelf-icon-effect');
        this._shelfReflectionOpacity = settings.get_int('shelf-reflection-opacity');
        this._shelfAngle = settings.get_int('shelf-angle');
        this._isolateWorkspaces = settings.get_boolean('isolate-workspaces');
        this._scrollWorkspace = settings.get_boolean('scroll-workspace');
        this._useSystemIcons = settings.get_boolean('use-system-icons');
        this._showMounts = settings.get_boolean('show-mounts');
        this._lastShelfRepaintSig = '';
        this._lastWsScrollMs = 0;
        this._mountMonitor = null;
        this._mountWrappers = [];
        this._mountSignals = [];
        this._mountMenus = [];
        this._appsMenu = null;
        this._activePreviewMenu = null;
        this._hoverPreviewMenu = null;
        this._previewShowTimerId = 0;
        this._previewHideTimerId = 0;
        this._previewAnchor = null;
        this._previewHovered = false;
        this._powerProfileMonitor = null;
        this._powerProfileId = 0;
        this._powerSaverEnabled = false;
        try {
            if (typeof Gio.PowerProfileMonitor?.dup_default === 'function') {
                this._powerProfileMonitor = Gio.PowerProfileMonitor.dup_default();
                this._powerSaverEnabled = Boolean(this._powerProfileMonitor.power_saver_enabled);
                this._powerProfileId = this._powerProfileMonitor.connect('notify::power-saver-enabled', () => {
                    if (this._destroyed)
                        return;
                    this._powerSaverEnabled = Boolean(this._powerProfileMonitor.power_saver_enabled);
                    this._updateAppStates();
                });
            }
        } catch {
            this._powerProfileMonitor = null;
        }

        this._isVertical = this._position === 'left' || this._position === 'right';
        this._isMinimal = this._dockStyle.startsWith('minimal');
        this._isShelf3D = this._dockStyle.startsWith('shelf-');
        this._isShelfDark = this._dockStyle.endsWith('-dark');
        this._isShelfWood = this._dockStyle.startsWith('shelf-wood');
        this._isShelfMatte = this._dockStyle.startsWith('shelf-matte');
        this._isShelfMetal = this._dockStyle.startsWith('shelf-metal');
        this._blurLayer = null;
        this._blurEffect = null;
        this._surfaceCanvas = null;
        this._surfaceRepaintId = 0;
        this._waveActive = false;
        this._waveTimeline = null;
        this._waveTimelineId = 0;
        this._waveLastTimeUs = 0;
        this._waveCursor = null;
        this._waveState = new Map();
        this._restCenters = null;
        this._trashIconRepaintId = 0;
        this._appsIconRepaintId = 0;
        this._tooltip = null;
        this._dropIndicator = null;
        this._dropInsertIdx = -1;
        this._draggedItem = null;
        this._interfaceSettings = null;
        this._interfaceAccentId = 0;
        this._interfaceAnimId = 0;
        this._enableAnimations = true;
        this._a11ySettings = null;
        this._a11yHcId = 0;
        this._highContrast = false;
        this._inOverview = Boolean(Main.overview?.visible);
        try {
            this._interfaceSettings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
            if (this._interfaceSettings.settings_schema?.has_key('accent-color')) {
                this._interfaceAccentId = this._interfaceSettings.connect('changed::accent-color', () => {
                    if (this._destroyed || this._accentStyle !== 'system')
                        return;
                    this._surfaceCanvas?.queue_repaint();
                    if (!this._useSystemIcons)
                        this._appsIcon?.queue_repaint?.();
                });
            }
            if (this._interfaceSettings.settings_schema?.has_key('enable-animations')) {
                this._enableAnimations = this._interfaceSettings.get_boolean('enable-animations');
                this._interfaceAnimId = this._interfaceSettings.connect('changed::enable-animations', () => {
                    if (this._destroyed)
                        return;
                    this._enableAnimations = this._interfaceSettings.get_boolean('enable-animations');
                    if (!this._enableAnimations)
                        this._resetHoverTransforms();
                });
            }
        } catch {
            this._interfaceSettings = null;
        }
        try {
            this._a11ySettings = new Gio.Settings({schema_id: 'org.gnome.desktop.a11y.interface'});
            if (this._a11ySettings.settings_schema?.has_key('high-contrast')) {
                this._highContrast = this._a11ySettings.get_boolean('high-contrast');
                this._a11yHcId = this._a11ySettings.connect('changed::high-contrast', () => {
                    if (this._destroyed)
                        return;
                    this._highContrast = this._a11ySettings.get_boolean('high-contrast');
                    if (this._highContrast)
                        this._actor?.add_style_class_name('gd-high-contrast');
                    else
                        this._actor?.remove_style_class_name('gd-high-contrast');
                    this._tooltip?.setHighContrast(this._highContrast);
                    this._surfaceCanvas?.queue_repaint();
                    this._queueShelfRepaint(true);
                });
            }
        } catch {
            this._a11ySettings = null;
        }

        this._dockHidden = false;
        this._placed = false;
        this._pointerInside = false;
        this._edgeHovered = false;
        this._menuOpenCount = 0;
        this._hideDelayId = 0;
        this._rebuildId = 0;
        this._layoutIdleId = 0;
        this._lastRect = null;
        this._appliedPos = {x: null, y: null};
        this._appliedSize = {w: null, h: null};

        this._appButtons = new Map();
        this._buttonSignals = [];
        this._actorSignals = [];
        this._edgeTriggerSignals = [];
        this._trashSignals = [];
        this._appsBtnSignals = [];
        this._globalSignals = [];
        this._menuSignals = new Map();
        this._menus = [];
        this._menuManager = new PopupMenu.PopupMenuManager(Main.uiGroup);

        this._trashMonitor = null;
        this._trashButton = null;
        this._trashIcon = null;
        this._trashReflection = null;
        this._trashWrapper = null;
        this._trashSpacer = null;
        this._trashMenu = null;
        this._appsButton = null;
        this._appsTile = null;
        this._appsIcon = null;
        this._appsReflection = null;
        this._appsWrapper = null;
        this._appsSpacer = null;
        this._separator = null;
        this._runningSep = null;
        this._shelfCanvas = null;
        this._intellihide = null;
        this._edgeTrigger = null;
        this._badgeMonitor = null;
        this._resizeHandle = null;
        this._resizeGrip = null;
        this._resizeSignals = [];
        this._resizeStageId = 0;
        this._isResizing = false;
        this._resizeStartCoord = 0;
        this._resizeStartSize = this._preferredIconSize;
        this._isDragging = false;
        this._dropTargetButton = null;

        this._buildUI();
        this._connectSignals();
        this._badgeMonitor = new BadgeMonitor(
            (appId, state) => this._updateBadgeForApp(appId, state),
            Main.messageTray
        );
        this._rebuildApps();
        this._scheduleLayoutUpdate();

        if (!this._dockFixed) {
            this._createEdgeTrigger();
            this._intellihide = new Intellihide(
                this._monitor.index,
                () => this._lastRect,
                overlapped => this._onOverlapChanged(overlapped)
            );
        }
    }

    get monitorIndex() {
        return this._monitor.index;
    }

    _getScaleFactor() {
        return St.ThemeContext.get_for_stage(global.stage).scale_factor || 1;
    }

    _getRenderScale() {
        // Prefer fractional resource_scale / monitor geometry_scale (e.g. 1.5x at 2880x1800)
        // over St.ThemeContext.scale_factor which stays integer on Wayland fractional scaling.
        const rs = this._actor?.get_resource_scale?.();
        if (typeof rs === 'number' && Number.isFinite(rs) && rs > 0.5)
            return rs;
        const gs = this._monitor?.geometry_scale;
        if (typeof gs === 'number' && Number.isFinite(gs) && gs > 0.5)
            return gs;
        return this._getScaleFactor();
    }

    _getSurfaceScale(area, surfH) {
        if (area && area.height > 0 && surfH > 0)
            return Math.max(0.5, surfH / area.height);
        return this._getRenderScale();
    }

    getReservedOverviewHeight() {
        const scale = this._getScaleFactor();
        // Reserve extra clearance for WindowPreview's hanging app icon (64px * 0.7)
        // and caption label so neither slips behind the dock in Overview.
        const previewCaptionClearance = 44;
        return Math.round((this._getLayoutMetrics().thickness + this._getBottomMargin() + previewCaptionClearance) * scale);
    }

    _getLayoutMetrics(iconSize = this._effectiveIconSize) {
        const compact = iconSize < 36;
        const ultraCompact = iconSize < 22;
        const is3D = this._isShelf3D;

        // Balanced icon rhythm (~12.5-13.6% visual gap); tighten further below 22px
        // so very dense vertical docks still fit inside the monitor with clean bevels.
        const btnPad = ultraCompact ? 1 : (compact ? 2 : 3);
        const spacing = 0;
        const slotSize = iconSize + btnPad * 2;

        // Dedicated indicator lane outside the button (prevents overlap at any icon size)
        // On 3D shelves, leave generous visible glass deck depth in front of icons
        const dotLane = is3D
            ? (ultraCompact ? 10 : (compact ? 14 : 20))
            : (ultraCompact ? 5 : 7);

        let borderStart = 0;
        let borderEnd = 0;
        let padMain = 0;
        let padCrossStart = 0;
        let padCrossEnd = 0;
        let borderRadius = 0;

        if (is3D) {
            // Leave visible angled trapezoid side bevels even on wide/dense docks
            padMain = this._extendPanel ? 12 : (ultraCompact ? 10 : (compact ? 16 : 22));
            padCrossStart = ultraCompact ? 4 : (compact ? 6 : 8);
            // Anchor the front lip cleanly flush to the monitor edge
            padCrossEnd = ultraCompact ? 2 : (compact ? 3 : 4);
        } else if (this._dockStyle.startsWith('minimal')) {
            borderStart = 0;
            borderEnd = 0;
            padCrossStart = compact ? 4 : 6;
            padCrossEnd = compact ? 2 : 3;
            borderRadius = 0;
            padMain = this._extendPanel ? 10 : (compact ? 6 : 8);
        } else if (this._dockStyle.startsWith('liquid')) {
            borderStart = 1;
            borderEnd = this._extendPanel ? 0 : 1;
            padCrossStart = compact ? 5 : 6;
            padCrossEnd = compact ? 2 : 3;
            const rawThickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;
            borderRadius = this._extendPanel ? 0 : Math.max(14, Math.min(26, Math.round(rawThickness * 0.30)));
            padMain = this._extendPanel ? 10 : Math.max(compact ? 8 : 10, Math.round(borderRadius * 0.50));
        } else if (this._dockStyle.startsWith('frosted')) {
            borderStart = 1;
            borderEnd = this._extendPanel ? 0 : 1;
            padCrossStart = compact ? 5 : 6;
            padCrossEnd = compact ? 2 : 3;
            const rawThickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;
            borderRadius = this._extendPanel ? 0 : Math.max(10, Math.min(22, Math.round(rawThickness * 0.28)));
            padMain = this._extendPanel ? 10 : Math.max(compact ? 8 : 10, Math.round(borderRadius * 0.55));
        } else {
            // Classic Dark / Light — clean balanced modern GNOME 51 pill dock
            borderStart = 1;
            borderEnd = this._extendPanel ? 0 : 1;
            padCrossStart = compact ? 5 : 6;
            padCrossEnd = compact ? 2 : 3;
            const rawThickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;
            borderRadius = this._extendPanel ? 0 : Math.max(12, Math.min(24, Math.round(rawThickness * 0.30)));
            padMain = this._extendPanel ? 10 : Math.max(compact ? 9 : 11, Math.round(borderRadius * 0.55));
        }

        const thickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;

        // Separator spans ~78% of the icon size, aligned with the icon slot (excluding dot lane)
        const sepLength = Math.max(18, Math.round(iconSize * 0.78));
        const sepMargin = is3D ? (compact ? 5 : 6) : (compact ? 4 : 5);

        // Button corner radius stays proportional so focused tiles never poke into dock corners
        const btnRadius = Math.max(8, Math.min(14, Math.round(slotSize * 0.26)));

        return {
            compact,
            btnPad,
            spacing,
            slotSize,
            dotLane,
            borderStart,
            borderEnd,
            padMain,
            padCrossStart,
            padCrossEnd,
            borderRadius,
            thickness,
            sepLength,
            sepMargin,
            btnRadius,
        };
    }

    _getButtonStyle(m = this._getLayoutMetrics()) {
        // St CSS uses content-box sizing: width/height must exclude btnPad so
        // the allocated button (inner + btnPad * 2) equals m.slotSize exactly.
        const inner = Math.max(1, m.slotSize - m.btnPad * 2);
        return `padding: ${m.btnPad}px; width: ${inner}px; height: ${inner}px; border-radius: ${m.btnRadius}px;`;
    }

    _getBottomMargin() {
        if (this._extendPanel)
            return 0;
        if (this._edgeMargin >= 0)
            return this._edgeMargin;
        if (this._isShelf3D)
            return 0;
        if (this._dockStyle === 'frosted')
            return 6;
        return 8;
    }

    _computeEffectiveIconSize(appCount, hasRunningSep = false) {
        const footerCount = (this._mountWrappers?.length ?? 0) +
            (this._showTrash ? 1 : 0) +
            (this._showAppsButton ? 1 : 0);
        const totalItems = appCount + footerCount;
        if (totalItems <= 0)
            return this._preferredIconSize;

        const scale = this._getScaleFactor();
        const m = this._monitor;
        const topBarH = this._getTopBarHeight();
        const available = (this._isVertical
            ? m.height - topBarH
            : m.width) / scale - SCREEN_EDGE_GUTTER;

        const hasSeparator = appCount > 0 && footerCount > 0;
        const sepCount = (hasSeparator ? 1 : 0) + (hasRunningSep ? 1 : 0);
        const groupGaps = Math.max(0, appCount - 1) + Math.max(0, footerCount - 1);

        // Compute exact extent from _getLayoutMetrics() so JS never underestimates
        // padding/borders/spacing when crossing the compact threshold (36px).
        for (let size = this._preferredIconSize; size >= MIN_ICON_SIZE; size--) {
            const metrics = this._getLayoutMetrics(size);
            const sepSpace = sepCount * (1 + metrics.sepMargin * 2);
            const total = metrics.borderStart + metrics.borderEnd +
                metrics.padMain * 2 +
                totalItems * metrics.slotSize +
                groupGaps * metrics.spacing +
                sepSpace;
            if (total <= available)
                return size;
        }

        return MIN_ICON_SIZE;
    }

    _buildUI() {
        const orientation = this._isVertical
            ? Clutter.Orientation.VERTICAL
            : Clutter.Orientation.HORIZONTAL;

        const accentClass = ACCENT_CLASSES[this._accentStyle] ?? ACCENT_CLASSES.system;
        const styleClass = STYLE_CLASSES[this._dockStyle] ?? STYLE_CLASSES.classic;
        const modeClass = this._extendPanel ? 'gd-extended' : 'gd-floating';

        this._actor = new St.Widget({
            name: 'shelf-dock',
            style_class: `gd-dock gd-pos-${this._position} ${modeClass} ${styleClass} ${accentClass}${this._highContrast ? ' gd-high-contrast' : ''}`,
            layout_manager: new Clutter.BinLayout(),
            reactive: false,
            opacity: 0,
            track_hover: true,
            x_expand: false,
            y_expand: false,
        });

        // Live GPU background blur only in straight-edged extend-panel mode:
        // Mutter's Shell.BlurEffect (BACKGROUND) ignores CSS border-radius and
        // would bleed dark rectangular corners past squircles and 3D trapezoids.
        if (!this._isMinimal && !this._isShelf3D && this._extendPanel) {
            this._blurLayer = new St.Widget({
                style_class: 'gd-blur-layer',
                reactive: false,
                clip_to_allocation: true,
                x_expand: true,
                y_expand: true,
            });
            this._actor.add_child(this._blurLayer);
            this._syncBlurEffect();
        }

        // Behind-the-icons Cairo canvas for true 3D perspective shelves
        if (this._isShelf3D) {
            this._shelfCanvas = new St.DrawingArea({
                style_class: 'gd-shelf-canvas',
                x_expand: true,
                y_expand: true,
            });
            this._shelfRepaintId = this._shelfCanvas.connect('repaint', area => this._drawShelf3D(area));
            this._actor.add_child(this._shelfCanvas);
        } else if (!this._isMinimal) {
            // Dedicated Cairo squircle & Fresnel Liquid Glass surface renderer
            this._surfaceCanvas = new St.DrawingArea({
                style_class: 'gd-surface-canvas',
                x_expand: true,
                y_expand: true,
            });
            this._surfaceRepaintId = this._surfaceCanvas.connect('repaint', area => this._drawSurface2D(area));
            this._actor.add_child(this._surfaceCanvas);
        }

        this._contentBox = new St.BoxLayout({
            style_class: 'gd-content-box',
            orientation,
            x_expand: true,
            y_expand: true,
            x_align: this._isVertical
                ? Clutter.ActorAlign.CENTER
                : this._extendPanel
                    ? Clutter.ActorAlign.CENTER
                    : Clutter.ActorAlign.FILL,
            y_align: this._isVertical
                ? this._extendPanel
                    ? Clutter.ActorAlign.CENTER
                    : Clutter.ActorAlign.FILL
                : Clutter.ActorAlign.END,
        });
        this._actor.add_child(this._contentBox);

        // Place apps directly inside _contentBox (no St.ScrollView) so hover zoom
        // and lift never clip; _computeEffectiveIconSize guarantees items fit on screen.
        this._appsBox = new St.BoxLayout({
            style_class: 'gd-apps-box',
            orientation,
            accessible_name: 'Applications',
            accessible_role: Atk.Role.LIST,
            x_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
            y_align: this._isVertical ? Clutter.ActorAlign.START : Clutter.ActorAlign.END,
        });
        this._appsBox._delegate = {
            handleDragOver: (source, actor, x, y) => this._handleDragOver(source, actor, x, y),
            acceptDrop: (source, actor, x, y) => this._acceptDrop(source, actor, x, y),
        };
        this._contentBox.add_child(this._appsBox);

        // Optional trailing section (Separator + Mounts + Trash + Show Applications button)
        if (this._showMounts || this._showTrash || this._showAppsButton) {
            this._separator = new St.Widget({
                style_class: 'gd-separator',
                x_align: Clutter.ActorAlign.CENTER,
                y_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END,
            });
            this._contentBox.add_child(this._separator);

            this._footerBox = new St.BoxLayout({
                style_class: 'gd-footer-box',
                orientation,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END,
            });

            if (this._showMounts)
                this._initMountSection();

            if (this._showTrash)
                this._addTrashButton();

            if (this._showAppsButton)
                this._addShowAppsButton();

            this._contentBox.add_child(this._footerBox);
        }

        this._buildResizeHandle();
        if (this._separator)
            this._attachResizeBehavior(this._separator);

        this._applySurfaceStyle();

        this._tooltip = new DockTooltip(() => ({
            hidden: this._dockHidden,
            destroyed: this._destroyed,
            position: this._position,
            scale: this._getScaleFactor(),
            monitor: this._monitor,
        }));
        this._tooltip.setHighContrast(this._highContrast);

        this._dropIndicator = new St.Widget({
            style_class: `gd-drop-indicator ${accentClass}`,
            reactive: false,
            visible: false,
        });
        Main.layoutManager.uiGroup.add_child(this._dropIndicator);

        // Keep dock mounted above both desktop and Overview; hides on fullscreen
        Main.layoutManager.addChrome(this._actor, {
            affectsStruts: this._dockFixed,
            trackFullscreen: true,
        });

        this._actorSignals.push(
            [this._actor, this._actor.connect('notify::hover', () => {
                this._pointerInside = this._actor.hover;
                if (!this._actor.hover) {
                    if (this._hoverAnimation)
                        this._settleFisheyeWave();
                    if (this._dropInsertIdx >= 0)
                        this._clearDropVisuals();
                }
                if (!this._dockFixed)
                    this._updateVisibility();
            })],
            // Continuous cursor-tracking capsule fisheye magnification + workspace scroll
            [this._actor, this._actor.connect('captured-event', (_a, event) => {
                const type = event.type();
                if (this._hoverAnimation && !this._isDragging && !this._isResizing && this._menuOpenCount === 0 &&
                    type === Clutter.EventType.MOTION) {
                    const [stageX, stageY] = event.get_coords();
                    this._applyFisheyeAt(stageX, stageY);
                } else if (this._scrollWorkspace && !this._isDragging && this._menuOpenCount === 0 &&
                    type === Clutter.EventType.SCROLL) {
                    return this._handleDockScroll(event);
                }
                return Clutter.EVENT_PROPAGATE;
            })],
            // Never mutate allocation synchronously inside notify::allocation;
            // defer geometry/repaint to idle to avoid stage-view warnings.
            [this._actor, this._actor.connect('notify::allocation', () => {
                this._scheduleLayoutUpdate();
            })]
        );
    }

    applyLiveSettings() {
        if (this._destroyed || !this._actor)
            return;

        this._opacity = this._settings.get_int('background-opacity');
        this._backgroundBlur = this._settings.get_boolean('background-blur');
        this._blurRadius = this._settings.get_int('blur-radius');
        const nextEdgeMargin = this._settings.get_int('edge-margin');
        const edgeMarginChanged = nextEdgeMargin !== this._edgeMargin;
        this._edgeMargin = nextEdgeMargin;
        const nextHover = this._settings.get_boolean('hover-animation');
        if (this._hoverAnimation && !nextHover)
            this._resetHoverTransforms();
        this._hoverAnimation = nextHover;
        this._clickAction = this._settings.get_string('click-action');
        this._scrollWorkspace = this._settings.get_boolean('scroll-workspace');
        const nextIsolate = this._settings.get_boolean('isolate-workspaces');
        if (nextIsolate !== this._isolateWorkspaces) {
            this._isolateWorkspaces = nextIsolate;
            this._updateAppStates();
        }

        const nextShelfEffect = this._settings.get_string('shelf-icon-effect');
        const nextReflOpacity = this._settings.get_int('shelf-reflection-opacity');
        this._shelfAngle = this._settings.get_int('shelf-angle');
        if (nextShelfEffect !== this._shelfIconEffect || nextReflOpacity !== this._shelfReflectionOpacity) {
            this._shelfIconEffect = nextShelfEffect;
            this._shelfReflectionOpacity = nextReflOpacity;
            const showRefl = this._shouldShowShelfReflection();
            const reflPct = this._getEffectiveReflectionOpacity();
            for (const item of this._appButtons.values())
                updateShelfReflectionStyle(item.reflection, showRefl, reflPct);
            updateShelfReflectionStyle(this._trashReflection, showRefl, reflPct);
            updateShelfReflectionStyle(this._appsReflection, showRefl, reflPct);
        }

        const newAccent = this._settings.get_string('accent-style');
        if (newAccent !== this._accentStyle) {
            const oldClass = ACCENT_CLASSES[this._accentStyle];
            if (oldClass) {
                this._actor.remove_style_class_name(oldClass);
                this._dropIndicator?.remove_style_class_name(oldClass);
            }
            this._accentStyle = newAccent;
            const newClass = ACCENT_CLASSES[this._accentStyle] ?? ACCENT_CLASSES.system;
            this._actor.add_style_class_name(newClass);
            this._dropIndicator?.add_style_class_name(newClass);
        }

        this._syncBlurEffect();
        this._applySurfaceStyle();
        if (edgeMarginChanged)
            this._updateGeometry();
        this._queueShelfRepaint(true);
        this._surfaceCanvas?.queue_repaint();
        if (!this._useSystemIcons)
            this._appsIcon?.queue_repaint?.();
    }

    _syncBlurEffect() {
        if (!this._blurLayer)
            return;

        if (this._backgroundBlur && !this._isMinimal && !this._isShelf3D && this._extendPanel && !this._inOverview) {
            const pxRadius = Math.max(4, Math.min(80, Math.round(this._blurRadius * this._getRenderScale())));
            if (!this._blurEffect) {
                this._blurEffect = new Shell.BlurEffect({
                    mode: Shell.BlurMode.BACKGROUND,
                    radius: pxRadius,
                    brightness: 1.0,
                });
                this._blurLayer.add_effect(this._blurEffect);
            } else {
                this._blurEffect.radius = pxRadius;
                this._blurEffect.brightness = 1.0;
            }
            this._blurLayer.show();
        } else {
            if (this._blurEffect) {
                this._blurLayer.remove_effect(this._blurEffect);
                this._blurEffect = null;
            }
            this._blurLayer.hide();
        }
    }

    _getAccentRgb() {
        if (this._accentStyle === 'blue')
            return GNOME_ACCENT_RGB.blue;
        if (this._accentStyle === 'orange')
            return GNOME_ACCENT_RGB.orange;
        if (this._accentStyle === 'neutral')
            return [0.94, 0.94, 0.96];
        // Live GNOME 47–51 system accent color (blue/teal/green/yellow/orange/red/pink/purple/slate)
        try {
            if (this._interfaceSettings?.settings_schema?.has_key('accent-color')) {
                const name = this._interfaceSettings.get_string('accent-color');
                if (GNOME_ACCENT_RGB[name])
                    return GNOME_ACCENT_RGB[name];
            }
        } catch {
            // Fall back cleanly to system blue
        }
        return GNOME_ACCENT_RGB.blue;
    }

    _drawSurface2D(area) {
        const cr = area.get_context();
        if (this._destroyed || !this._actor || !this._actor.get_stage()) {
            cr.$dispose();
            return;
        }
        const [w, h] = area.get_surface_size();
        if (w <= 2 || h <= 2) {
            cr.$dispose();
            return;
        }
        const m = this._getLayoutMetrics();
        drawSurface2D(cr, w, h, Math.max(0.15, Math.min(1, this._opacity / 100)), this._getSurfaceScale(area, h), {
            style: this._dockStyle,
            borderRadius: m.borderRadius,
            extendPanel: this._extendPanel,
            highContrast: this._highContrast,
        });
        cr.$dispose();
    }

    _applySurfaceStyle() {
        if (!this._actor || !this._contentBox)
            return;

        const m = this._getLayoutMetrics();
        const sizeRule = this._isVertical
            ? `width: ${m.thickness}px;`
            : `height: ${m.thickness}px;`;
        const radiusRule = this._extendPanel ? '' : `border-radius: ${m.borderRadius}px;`;

        if (this._position === 'left') {
            this._contentBox.set_style(
                `padding: ${m.padMain}px ${m.padCrossStart}px ${m.padMain}px ${m.padCrossEnd}px;`
            );
        } else if (this._position === 'right') {
            this._contentBox.set_style(
                `padding: ${m.padMain}px ${m.padCrossEnd}px ${m.padMain}px ${m.padCrossStart}px;`
            );
        } else {
            this._contentBox.set_style(
                `padding: ${m.padCrossStart}px ${m.padMain}px ${m.padCrossEnd}px ${m.padMain}px;`
            );
        }

        // All surfaces are rendered crisply in Cairo (shelf3d.js / surface2d.js);
        // keep actor fill/border transparent so CSS never double-draws over squircles.
        this._actor.set_style(`background-color: transparent; border: none; ${radiusRule} ${sizeRule}`);
        this._syncBlurEffect();
        this._surfaceCanvas?.queue_repaint();
    }

    _buildResizeHandle() {
        const isVert = this._isVertical;
        this._resizeHandle = new St.Widget({
            style_class: 'gd-resize-handle',
            layout_manager: new Clutter.BinLayout(),
            reactive: true,
            track_hover: true,
            x_expand: !isVert,
            y_expand: isVert,
            x_align: this._position === 'left'
                ? Clutter.ActorAlign.END
                : this._position === 'right'
                    ? Clutter.ActorAlign.START
                    : Clutter.ActorAlign.FILL,
            y_align: isVert
                ? Clutter.ActorAlign.FILL
                : Clutter.ActorAlign.START,
        });
        this._resizeHandle.set_style(isVert ? 'width: 5px;' : 'height: 5px;');

        this._resizeGrip = new St.Widget({
            style_class: 'gd-resize-grip',
            reactive: false,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._resizeGrip.set_style(isVert
            ? 'width: 2px; height: 32px;'
            : 'width: 32px; height: 2px;');
        this._resizeHandle.add_child(this._resizeGrip);
        // Keep the resize handle BELOW app icons so it never overlaps icons or steals clicks
        if (this._contentBox && typeof this._actor.insert_child_below === 'function')
            this._actor.insert_child_below(this._resizeHandle, this._contentBox);
        else
            this._actor.add_child(this._resizeHandle);

        this._attachResizeBehavior(this._resizeHandle);
    }

    _attachResizeBehavior(actor) {
        actor.reactive = true;
        const cursor = this._isVertical
            ? Clutter.CursorType.EW_RESIZE
            : Clutter.CursorType.NS_RESIZE;
        if (typeof actor.set_cursor_type === 'function')
            actor.set_cursor_type(cursor);

        this._resizeSignals.push(
            [actor, actor.connect('button-press-event', (_a, event) => {
                if (event.get_button() !== Clutter.BUTTON_PRIMARY)
                    return Clutter.EVENT_PROPAGATE;
                if ((event.get_click_count?.() ?? 1) >= 2) {
                    this._preferredIconSize = DEFAULT_ICON_SIZE;
                    this._applyLiveIconSize();
                    this._settings.set_int('icon-size', DEFAULT_ICON_SIZE);
                    return Clutter.EVENT_STOP;
                }
                const [sx, sy] = event.get_coords();
                this._startResizeDrag(sx, sy);
                return Clutter.EVENT_STOP;
            })]
        );
    }

    _startResizeDrag(startX, startY) {
        this._stopResizeDrag(false);
        this._isResizing = true;
        this._hideTooltip();
        this._resetHoverTransforms();
        this._resizeStartCoord = this._isVertical ? startX : startY;
        this._resizeStartSize = this._preferredIconSize;
        this._resizeHandle?.add_style_class_name('gd-resizing');

        this._resizeStageId = global.stage.connect('captured-event', (_stage, event) => {
            const type = event.type();
            if (type === Clutter.EventType.MOTION) {
                const [x, y] = event.get_coords();
                const coord = this._isVertical ? x : y;
                const scale = this._getScaleFactor();
                // Growing direction: UP on bottom dock, RIGHT on left dock, LEFT on right dock
                const rawDelta = this._position === 'left'
                    ? (coord - this._resizeStartCoord)
                    : (this._resizeStartCoord - coord);
                const nextPref = Math.max(24, Math.min(64,
                    Math.round((this._resizeStartSize + rawDelta / scale) / 2) * 2
                ));
                if (nextPref !== this._preferredIconSize) {
                    this._preferredIconSize = nextPref;
                    this._applyLiveIconSize();
                }
                return Clutter.EVENT_STOP;
            }
            if (type === Clutter.EventType.BUTTON_RELEASE) {
                this._stopResizeDrag(true);
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
    }

    _stopResizeDrag(persist) {
        if (this._resizeStageId) {
            global.stage.disconnect(this._resizeStageId);
            this._resizeStageId = 0;
        }
        if (this._isResizing) {
            this._isResizing = false;
            this._resizeHandle?.remove_style_class_name('gd-resizing');
            if (persist && this._settings && !this._destroyed &&
                this._settings.get_int('icon-size') !== this._preferredIconSize) {
                this._settings.set_int('icon-size', this._preferredIconSize);
            }
        }
    }

    _applyLiveIconSize() {
        if (this._destroyed || !this._actor)
            return;

        this._effectiveIconSize = this._computeEffectiveIconSize(
            this._appButtons.size,
            Boolean(this._runningSep)
        );
        const m = this._getLayoutMetrics();
        const btnStyle = this._getButtonStyle(m);
        const laneStyle = this._isVertical
            ? `width: ${m.dotLane}px;`
            : `height: ${m.dotLane}px;`;

        this._appsBox?.set_style(`spacing: ${m.spacing}px;`);
        this._footerBox?.set_style(`spacing: ${m.spacing}px;`);
        if (this._separator)
            this._styleSeparator(this._separator, m);
        if (this._runningSep)
            this._styleSeparator(this._runningSep, m);

        for (const item of this._appButtons.values()) {
            item.button.set_style(btnStyle);
            if (item.iconActor && 'icon_size' in item.iconActor)
                item.iconActor.icon_size = this._effectiveIconSize;
            this._updateShelfReflectionGeometry(item.reflection, this._effectiveIconSize);
            item.dotsBox?.set_style(laneStyle);
        }

        this._syncFooterIconSizes();
        this._applySurfaceStyle();
        this._updateGeometry();
        this._queueShelfRepaint(true);
    }

    _drawShelf3D(area) {
        const cr = area.get_context();
        if (this._destroyed || !this._actor || !this._actor.get_stage()) {
            cr.$dispose();
            return;
        }
        const [w, h] = area.get_surface_size();
        if (w <= 2 || h <= 2) {
            cr.$dispose();
            return;
        }

        const extraButtons = [];
        if (this._trashButton)
            extraButtons.push(this._trashButton);
        if (this._appsButton)
            extraButtons.push(this._appsButton);

        drawShelf3D(cr, w, h, Math.max(0.15, Math.min(1, this._opacity / 100)), this._getSurfaceScale(area, h), {
            position: this._position,
            isDark: this._isShelfDark,
            isWood: this._isShelfWood,
            isMatte: this._isShelfMatte,
            isMetal: this._isShelfMetal,
            highContrast: this._highContrast,
            extendPanel: this._extendPanel,
            rootActor: this._actor,
            appItems: this._appButtons.values(),
            extraButtons,
            separator: this._separator,
            runningSeparator: this._runningSep,
            showShadow: this._shelfIconEffect === 'both' || this._shelfIconEffect === 'shadow',
            angleDeg: this._shelfAngle,
        });

        cr.$dispose();
    }

    _createEdgeTrigger() {
        this._edgeTrigger = new St.Widget({
            name: 'shelf-dock-trigger',
            reactive: true,
            track_hover: true,
            visible: true,
        });

        this._positionEdgeTrigger();

        this._edgeTriggerSignals.push(
            [this._edgeTrigger, this._edgeTrigger.connect('notify::hover', () => {
                if (this._destroyed)
                    return;
                this._edgeHovered = this._edgeTrigger.hover;
                if (this._edgeHovered)
                    this._showDock();
                else
                    this._scheduleHide();
            })]
        );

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

    _scheduleLayoutUpdate() {
        if (this._destroyed || this._layoutIdleId)
            return;

        this._layoutIdleId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._layoutIdleId = 0;
            if (!this._destroyed)
                this._updateGeometry();
            return GLib.SOURCE_REMOVE;
        });
    }

    _setActorPosition(x, y) {
        const rx = Math.round(x);
        const ry = Math.round(y);
        if (this._appliedPos.x === rx && this._appliedPos.y === ry)
            return;

        this._appliedPos.x = rx;
        this._appliedPos.y = ry;
        this._actor.set_position(rx, ry);
    }

    _setActorSize(w, h) {
        const rw = Math.round(w);
        const rh = Math.round(h);
        if (this._appliedSize.w === rw && this._appliedSize.h === rh)
            return;

        this._appliedSize.w = rw;
        this._appliedSize.h = rh;
        this._actor.set_size(rw, rh);
    }

    _updateGeometry() {
        if (!this._actor || this._destroyed || !this._actor.get_stage())
            return;

        const m = this._monitor;
        const scale = this._getScaleFactor();
        const topBarH = this._getTopBarHeight();
        const thickness = Math.round(this._getLayoutMetrics().thickness * scale);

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

            this._setActorSize(this._lastRect.width, this._lastRect.height);
            if (!this._dockHidden)
                this._setActorPosition(this._lastRect.x, this._lastRect.y);
        } else {
            this._positionFloating();
        }

        this._positionEdgeTrigger();
        this._queueShelfRepaint();
        this._surfaceCanvas?.queue_repaint();

        if (!this._placed) {
            this._placed = true;
            this._actor.reactive = true;
            if (!this._dockHidden)
                this._actor.set_opacity(255);
        }
    }

    _positionFloating() {
        if (!this._actor || this._destroyed || !this._actor.get_stage())
            return;
        this._restCenters = null;

        const m = this._monitor;
        const scale = this._getScaleFactor();
        const topBarH = this._getTopBarHeight();
        const margin = Math.round(this._getBottomMargin() * scale);
        const gutter = Math.round(SCREEN_EDGE_GUTTER * scale);
        const metrics = this._getLayoutMetrics();
        const borderMain = Math.round((metrics.borderStart + metrics.borderEnd) * scale);
        const [, natW] = this._contentBox.get_preferred_width(-1);
        const [, natH] = this._contentBox.get_preferred_height(-1);
        const thickness = Math.round(metrics.thickness * scale);

        if (this._position === 'left') {
            const availH = m.height - topBarH - gutter;
            const h = Math.min(Math.max(natH + borderMain, thickness), availH);
            const y = Math.round(m.y + topBarH + (m.height - topBarH - h) / 2);
            this._lastRect = {x: m.x + margin, y, width: thickness, height: h};
        } else if (this._position === 'right') {
            const availH = m.height - topBarH - gutter;
            const h = Math.min(Math.max(natH + borderMain, thickness), availH);
            const y = Math.round(m.y + topBarH + (m.height - topBarH - h) / 2);
            this._lastRect = {x: m.x + m.width - thickness - margin, y, width: thickness, height: h};
        } else {
            const availW = m.width - gutter;
            const w = Math.min(Math.max(natW + borderMain, thickness), availW);
            const x = Math.round(m.x + (m.width - w) / 2);
            this._lastRect = {x, y: m.y + m.height - thickness - margin, width: w, height: thickness};
        }

        this._setActorSize(this._lastRect.width, this._lastRect.height);
        if (!this._dockHidden)
            this._setActorPosition(this._lastRect.x, this._lastRect.y);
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
            [global.display, global.display.connect('window-demands-attention', () => this._updateAppStates())],
            [global.display, global.display.connect('window-marked-urgent', () => this._updateAppStates())],
            [global.workspace_manager, global.workspace_manager.connect('active-workspace-changed', () => {
                if (this._isolateWorkspaces)
                    this._updateAppStates();
            })],
            [Main.overview, Main.overview.connect('showing', () => this._onOverviewShowing())],
            [Main.overview, Main.overview.connect('hidden', () => this._onOverviewHidden())]
        );

        if (Main.panel) {
            this._globalSignals.push(
                [Main.panel, Main.panel.connect('notify::height', () => this._scheduleLayoutUpdate())]
            );
        }

        const themeContext = St.ThemeContext.get_for_stage(global.stage);
        this._globalSignals.push(
            [themeContext, themeContext.connect('notify::scale-factor', () => this._onScaleFactorChanged())]
        );

        const nativeShowApps = Main.overview.dash?.showAppsButton;
        if (nativeShowApps) {
            this._globalSignals.push(
                [nativeShowApps, nativeShowApps.connect('notify::checked', () => this._syncShowAppsState())]
            );
        }
    }

    _isLightStyle() {
        return this._dockStyle.endsWith('-light') ||
            this._dockStyle === 'shelf-3d' ||
            this._dockStyle === 'shelf-wood';
    }

    _syncShowAppsState() {
        if (!this._appsButton || this._destroyed)
            return;
        const active = Main.overview.visible && Boolean(Main.overview.dash?.showAppsButton?.checked);
        if (active)
            this._appsButton.add_style_class_name('gd-show-apps-active');
        else
            this._appsButton.remove_style_class_name('gd-show-apps-active');
        if (!this._useSystemIcons)
            this._appsIcon?.queue_repaint?.();
    }

    _onScaleFactorChanged() {
        if (this._destroyed || !this._actor)
            return;

        this._effectiveIconSize = this._computeEffectiveIconSize(
            this._appButtons.size,
            Boolean(this._runningSep)
        );
        const m = this._getLayoutMetrics();
        this._appsBox?.set_style(`spacing: ${m.spacing}px;`);
        this._footerBox?.set_style(`spacing: ${m.spacing}px;`);
        const btnStyle = this._getButtonStyle(m);
        for (const item of this._appButtons.values())
            item.button.set_style(btnStyle);
        this._applySurfaceStyle();
        this._syncFooterIconSizes();
        this._scheduleLayoutUpdate();
    }

    _onOverviewShowing() {
        if (this._destroyed)
            return;

        // Avoid redundant GPU double-blur over GNOME's already-blurred Overview backdrop
        this._inOverview = true;
        this._syncBlurEffect();
        // Always reveal our dock during Overview since we replace the native dash
        this._hideTooltip();
        this._showDock();
        this._syncShowAppsState();
    }

    _onOverviewHidden() {
        if (this._destroyed)
            return;

        this._inOverview = false;
        this._syncBlurEffect();
        this._syncShowAppsState();
        if (!this._dockFixed && this._intellihide) {
            this._intellihide.forceCheck();
            this._updateVisibility();
        }
    }

    _onOverlapChanged(_overlapped) {
        if (this._destroyed)
            return;
        this._updateVisibility();
    }

    _updateVisibility() {
        if (this._destroyed)
            return;

        if (this._dockFixed || Main.overview.visible) {
            this._showDock();
            return;
        }

        if (this._pointerInside || this._edgeHovered || this._menuOpenCount > 0 || this._isDragging) {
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
        if (this._destroyed)
            return;

        this._cancelHideDelay();
        this._hideDelayId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 260, () => {
            this._hideDelayId = 0;
            if (!this._destroyed && !this._pointerInside && !this._edgeHovered && !this._previewHovered &&
                this._menuOpenCount === 0 && !this._isDragging && !this._dockFixed &&
                !Main.overview.visible && this._intellihide?.overlapped)
                this._hideDock();
            return GLib.SOURCE_REMOVE;
        });
    }

    _showDock() {
        this._cancelHideDelay();
        if (this._destroyed || !this._dockHidden || !this._lastRect)
            return;

        this._dockHidden = false;
        this._appliedPos = {x: this._lastRect.x, y: this._lastRect.y};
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
        if (this._destroyed || this._dockHidden || !this._lastRect)
            return;

        this._hideTooltip();
        this._closeHoverPreview();
        this._dockHidden = true;

        let targetX = this._lastRect.x;
        let targetY = this._lastRect.y;

        if (this._position === 'left')
            targetX = this._monitor.x - this._lastRect.width;
        else if (this._position === 'right')
            targetX = this._monitor.x + this._monitor.width;
        else
            targetY = this._monitor.y + this._monitor.height;

        this._appliedPos = {x: targetX, y: targetY};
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

    _disconnectMenu(menu) {
        const id = this._menuSignals.get(menu);
        if (id) {
            try {
                menu.disconnect(id);
            } catch {
                // Menu already finalized
            }
            this._menuSignals.delete(menu);
        }
    }

    _clearAppButtons() {
        this._closeHoverPreview();
        this._setDropHighlight(null);
        this._isDragging = false;

        for (const [obj, id] of this._buttonSignals) {
            try {
                obj.disconnect(id);
            } catch {
                // Actor already finalized
            }
        }
        this._buttonSignals = [];

        for (const menu of this._menus) {
            this._disconnectMenu(menu);
            this._menuManager.removeMenu(menu);
            menu.destroy();
        }
        this._menus = [];
        this._menuOpenCount = this._trashMenu?.isOpen ? 1 : 0;

        this._appsBox.destroy_all_children();
        this._runningSep = null;
        this._appButtons.clear();
    }

    _styleSeparator(sep, m) {
        if (!sep)
            return;
        if (this._position === 'left') {
            sep.set_style(
                `width: ${m.sepLength}px; height: 1px; margin: ${m.sepMargin}px 0 ${m.sepMargin}px ${m.dotLane}px;`
            );
        } else if (this._position === 'right') {
            sep.set_style(
                `width: ${m.sepLength}px; height: 1px; margin: ${m.sepMargin}px ${m.dotLane}px ${m.sepMargin}px 0;`
            );
        } else {
            const vOffset = Math.round((m.slotSize - m.sepLength) / 2);
            sep.set_style(
                `width: 1px; height: ${m.sepLength}px; margin: 0 ${m.sepMargin}px ${m.dotLane + vOffset}px ${m.sepMargin}px;`
            );
        }
    }

    _syncFooterIconSizes() {
        const m = this._getLayoutMetrics();
        const btnStyle = this._getButtonStyle(m);
        const laneStyle = this._isVertical
            ? `width: ${m.dotLane}px; min-width: ${m.dotLane}px;`
            : `height: ${m.dotLane}px; min-height: ${m.dotLane}px;`;

        if (this._trashIcon && this._trashButton) {
            const size = Math.min(m.slotSize, Math.max(18, Math.round(this._effectiveIconSize)));
            if (this._useSystemIcons) {
                this._trashIcon.icon_size = size;
            } else {
                this._trashIcon.set_size(size, size);
                this._trashIcon.queue_repaint?.();
            }
            this._updateShelfReflectionGeometry(this._trashReflection, size);
            this._trashButton.set_style(btnStyle);
            this._trashSpacer?.set_style(laneStyle);
        }

        if (this._appsIcon && this._appsButton) {
            const tileSize = Math.min(m.slotSize, Math.max(20, Math.round(this._effectiveIconSize)));
            if (this._useSystemIcons) {
                this._appsIcon.icon_size = Math.round(tileSize * 0.72);
            } else {
                this._appsIcon.set_size(tileSize, tileSize);
                this._appsIcon.queue_repaint?.();
            }
            this._updateShelfReflectionGeometry(this._appsReflection, tileSize);
            this._appsButton.set_style(btnStyle);
            this._appsSpacer?.set_style(laneStyle);
        }

        this._restCenters = null;
        for (const [id, item] of this._appButtons) {
            if (item.progressTrack?.visible && item.progressFill)
                this._applyProgressState(item.progressTrack, item.progressFill, this._badgeMonitor?.getState(id));
        }
        this._styleSeparator(this._separator, m);
        this._styleSeparator(this._runningSep, m);
    }

    _rebuildApps() {
        if (this._destroyed)
            return;

        const favorites = AppFavorites.getAppFavorites().getFavorites();
        const favoriteIds = new Set(favorites.map(app => app.get_id()));
        const running = Shell.AppSystem.get_default().get_running();

        const orderedApps = [...favorites];
        let unpinnedCount = 0;
        for (const app of running) {
            if (!favoriteIds.has(app.get_id())) {
                orderedApps.push(app);
                unpinnedCount++;
            }
        }
        const hasRunningSep = favorites.length > 0 && unpinnedCount > 0;

        // Skip full teardown when the app list is unchanged (avoids flicker and
        // preserves open right-click menus during app-state-changed events).
        const currentIds = Array.from(this._appButtons.keys());
        const sameOrder = currentIds.length === orderedApps.length &&
            orderedApps.every((app, idx) => app.get_id() === currentIds[idx]) &&
            Boolean(this._runningSep) === hasRunningSep;
        if (sameOrder && currentIds.length > 0) {
            this._updateAppStates();
            return;
        }

        this._hideTooltip();
        this._clearAppButtons();

        this._effectiveIconSize = this._computeEffectiveIconSize(orderedApps.length, hasRunningSep);
        const m = this._getLayoutMetrics();

        this._appsBox.set_style(`spacing: ${m.spacing}px;`);
        this._footerBox?.set_style(`spacing: ${m.spacing}px;`);
        this._applySurfaceStyle();
        this._syncFooterIconSizes();

        for (let i = 0; i < orderedApps.length; i++) {
            if (hasRunningSep && i === favorites.length) {
                this._runningSep = new St.Widget({
                    style_class: 'gd-running-separator',
                    x_align: Clutter.ActorAlign.CENTER,
                    y_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END,
                });
                this._styleSeparator(this._runningSep, m);
                this._appsBox.add_child(this._runningSep);
            }
            const app = orderedApps[i];
            const item = this._createAppButton(app);
            this._appsBox.add_child(item.container);
            this._appButtons.set(app.get_id(), item);
        }

        if (this._separator)
            this._separator.visible = orderedApps.length > 0;

        this._updateAppStates();
        this._scheduleLayoutUpdate();
    }

    _configureHoverPivot(actor) {
        if (this._position === 'bottom')
            actor.set_pivot_point(0.5, 1.0);
        else if (this._position === 'left')
            actor.set_pivot_point(0.0, 0.5);
        else
            actor.set_pivot_point(1.0, 0.5);
    }

    _getOrderedHoverButtons() {
        const buttons = [];
        for (const item of this._appButtons.values())
            buttons.push(item.button);
        if (this._trashButton)
            buttons.push(this._trashButton);
        if (this._appsButton)
            buttons.push(this._appsButton);
        return buttons;
    }

    _easeButton(btn, scale, tx, ty, duration = HOVER_ANIMATION_MS) {
        btn.remove_all_transitions();
        btn.ease({
            scale_x: scale,
            scale_y: scale,
            translation_x: tx,
            translation_y: ty,
            duration,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }

    _stopWaveTicker() {
        if (this._waveTimeline) {
            this._waveTimeline.stop();
            if (this._waveTimelineId) {
                this._waveTimeline.disconnect(this._waveTimelineId);
                this._waveTimelineId = 0;
            }
            this._waveTimeline = null;
        }
        this._waveLastTimeUs = 0;
    }

    _resetHoverTransforms() {
        this._stopWaveTicker();
        this._waveActive = false;
        this._waveCursor = null;
        this._restCenters = null;
        this._waveState.clear();
        for (const btn of this._getOrderedHoverButtons()) {
            btn.remove_all_transitions();
            btn.set_scale(1.0, 1.0);
            btn.set_translation(0, 0, 0);
        }
    }

    _captureRestCenters(buttons) {
        // Sample immutable layout rest bounds from allocation boxes (never transformed
        // position/size, which includes active scale/translation and caused oscillation).
        const entries = [];
        for (const btn of buttons) {
            const parent = btn.get_parent();
            if (!parent)
                continue;
            const [px, py] = parent.get_transformed_position();
            const box = btn.get_allocation_box();
            const x = px + box.x1;
            const y = py + box.y1;
            const w = box.x2 - box.x1;
            const h = box.y2 - box.y1;
            entries.push({
                btn,
                x,
                y,
                w,
                h,
                center: this._isVertical ? y + h * 0.5 : x + w * 0.5,
                factor: 0,
                growth: 0,
                tgtScale: 1.0,
                tgtTx: 0,
                tgtTy: 0,
            });
        }
        this._restCenters = entries;
        return entries;
    }

    _ensureWaveTicker() {
        if (this._waveTimeline || this._destroyed || !this._actor)
            return;
        // Lock 1:1 to compositor VSync (60/120/144/165/240 Hz) with dt-normalized damping
        this._waveLastTimeUs = GLib.get_monotonic_time();
        this._waveTimeline = new Clutter.Timeline({
            actor: this._actor,
            duration: 1000,
            repeat_count: -1,
        });
        this._waveTimelineId = this._waveTimeline.connect('new-frame', () => {
            if (this._destroyed || !this._hoverAnimation) {
                this._stopWaveTicker();
                return;
            }
            const nowUs = GLib.get_monotonic_time();
            // Clamp dt to 33ms so a transient GC pause never jumps on 120Hz+ VRR displays
            const dt = Math.min(0.033, Math.max(0.001, (nowUs - this._waveLastTimeUs) / 1e6));
            this._waveLastTimeUs = nowUs;
            if (!this._stepFisheyeWave(dt))
                this._stopWaveTicker();
        });
        this._waveTimeline.start();
    }

    _stepFisheyeWave(dt = 0.0083) {
        let entries = this._restCenters;
        if (!entries || entries.length === 0) {
            const buttons = this._getOrderedHoverButtons();
            if (buttons.length === 0)
                return false;
            entries = this._captureRestCenters(buttons);
        }

        const profile = HOVER_PROFILES[this._dockStyle] ?? HOVER_PROFILES.classic;
        const maxDelta = profile.scale - 1.0;
        const slot = this._getLayoutMetrics().slotSize;
        const waveRadius = Math.max(96, slot * 3.05);
        // Frame-rate independent exponential damping (identical feel at 60–240 Hz)
        const speed = this._waveActive ? 22 : 16;
        const lerp = 1 - Math.exp(-speed * dt);
        const count = entries.length;

        if (this._waveActive && this._waveCursor !== null) {
            const cursor = this._waveCursor;
            for (let i = 0; i < count; i++) {
                const e = entries[i];
                const dist = Math.abs(cursor - e.center);
                const t = dist >= waveRadius ? 1 : dist / waveRadius;
                const factor = t >= 1 ? 0 : Math.pow(Math.cos(t * Math.PI * 0.5), 1.55);
                e.factor = factor;
                e.growth = slot * maxDelta * factor * 0.54;
            }

            for (let i = 0; i < count; i++) {
                const e = entries[i];
                const scale = 1.0 + maxDelta * e.factor;
                const lift = profile.lift * e.factor;
                let spread = 0;
                const signedDist = e.center - cursor;
                if (signedDist > 1 || signedDist < -1) {
                    const dir = signedDist > 0 ? 1 : -1;
                    for (let j = 0; j < count; j++) {
                        if (j === i)
                            continue;
                        const ej = entries[j];
                        if ((dir > 0 && ej.center < e.center && ej.center >= cursor) ||
                            (dir < 0 && ej.center > e.center && ej.center <= cursor)) {
                            spread += ej.growth;
                        }
                    }
                    spread += e.growth * 0.32;
                    spread *= dir;
                }
                e.tgtScale = scale;
                e.tgtTx = this._position === 'bottom' ? spread : (this._position === 'left' ? lift : -lift);
                e.tgtTy = this._position === 'bottom' ? -lift : spread;
            }
        } else {
            for (let i = 0; i < count; i++) {
                const e = entries[i];
                e.tgtScale = 1.0;
                e.tgtTx = 0;
                e.tgtTy = 0;
            }
        }

        let maxErr = 0;
        let tooltipEntry = null;
        let tooltipState = null;

        for (let i = 0; i < count; i++) {
            const e = entries[i];
            const btn = e.btn;
            let st = this._waveState.get(btn);
            if (!st) {
                st = {scale: 1.0, tx: 0, ty: 0};
                this._waveState.set(btn, st);
            }
            const ds = e.tgtScale - st.scale;
            const dx = e.tgtTx - st.tx;
            const dy = e.tgtTy - st.ty;
            st.scale += ds * lerp;
            st.tx += dx * lerp;
            st.ty += dy * lerp;

            const err = Math.max(Math.abs(ds), Math.abs(dx) * 0.05, Math.abs(dy) * 0.05);
            if (err > maxErr)
                maxErr = err;

            btn.set_scale(st.scale, st.scale);
            btn.set_translation(st.tx, st.ty, 0);

            if (btn === this._tooltip?.anchor) {
                tooltipEntry = e;
                tooltipState = st;
            }
        }

        // Zero-layout live tooltip positioning straight from cached rest bounds + state
        if (this._tooltip?.visible && tooltipEntry && tooltipState && this._tooltip.hasSize)
            this._tooltip.positionFromRest(tooltipEntry, tooltipState);

        if (!this._waveActive && maxErr < 0.002) {
            for (let i = 0; i < count; i++) {
                entries[i].btn.set_scale(1.0, 1.0);
                entries[i].btn.set_translation(0, 0, 0);
            }
            this._waveState.clear();
            this._restCenters = null;
            return false;
        }
        return true;
    }

    _settleFisheyeWave() {
        if (this._destroyed)
            return;
        this._waveActive = false;
        this._waveCursor = null;
        this._ensureWaveTicker();
    }

    _applyFisheyeAt(stageX, stageY) {
        if (!this._hoverAnimation || !this._enableAnimations || this._destroyed)
            return;
        const next = this._isVertical ? stageY : stageX;
        if (this._waveActive && this._waveCursor !== null && Math.abs(next - this._waveCursor) < 0.25)
            return;
        this._waveActive = true;
        this._waveCursor = next;
        if (!this._restCenters)
            this._captureRestCenters(this._getOrderedHoverButtons());
        this._ensureWaveTicker();
    }

    _animateHover(actor, hovered) {
        if (!this._hoverAnimation || !this._enableAnimations || !actor || this._destroyed)
            return;
        if (!hovered && !this._pointerInside)
            this._settleFisheyeWave();
    }

    _createItemContainer() {
        return new St.BoxLayout({
            style_class: 'gd-app-item',
            orientation: this._isVertical
                ? Clutter.Orientation.HORIZONTAL
                : Clutter.Orientation.VERTICAL,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.END,
        });
    }

    _shouldShowShelfReflection() {
        return this._isShelf3D &&
            !this._isVertical &&
            (this._shelfIconEffect === 'both' || this._shelfIconEffect === 'reflection');
    }

    _getEffectiveReflectionOpacity() {
        // Matte shelves use a soft satin reflection (38% of the glossy intensity slider).
        return this._isShelfMatte
            ? Math.max(4, Math.round(this._shelfReflectionOpacity * 0.38))
            : this._shelfReflectionOpacity;
    }

    _updateShelfReflectionGeometry(reflActor, iconSize) {
        updateShelfReflectionGeometry(reflActor, iconSize, this._getLayoutMetrics());
    }

    _createShelfReflection(iconActor, iconSize) {
        if (!this._isShelf3D || this._isVertical)
            return null;
        return createShelfReflection({
            iconActor,
            iconSize,
            metrics: this._getLayoutMetrics(),
            visible: this._shouldShowShelfReflection(),
            opacityPct: this._getEffectiveReflectionOpacity(),
        });
    }

    _createDotLaneBox() {
        const m = this._getLayoutMetrics();
        const box = new St.BoxLayout({
            style_class: 'gd-dots-box',
            orientation: this._isVertical
                ? Clutter.Orientation.VERTICAL
                : Clutter.Orientation.HORIZONTAL,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
            x_expand: !this._isVertical,
            y_expand: this._isVertical,
        });
        if (this._isShelf3D) {
            // Center glowing orbs dead-center on the 8-10px front lip face
            const lipPad = 1;
            if (this._position === 'left')
                box.set_style(`width: ${m.dotLane}px; min-width: ${m.dotLane}px; padding-left: ${lipPad}px;`);
            else if (this._position === 'right')
                box.set_style(`width: ${m.dotLane}px; min-width: ${m.dotLane}px; padding-right: ${lipPad}px;`);
            else
                box.set_style(`height: ${m.dotLane}px; min-height: ${m.dotLane}px; padding-bottom: ${lipPad}px;`);
        } else {
            box.set_style(
                this._isVertical
                    ? `width: ${m.dotLane}px; min-width: ${m.dotLane}px;`
                    : `height: ${m.dotLane}px; min-height: ${m.dotLane}px;`
            );
        }
        return box;
    }

    _packItem(container, button, dotBox) {
        if (this._position === 'left') {
            container.add_child(dotBox);
            container.add_child(button);
        } else {
            container.add_child(button);
            container.add_child(dotBox);
        }
    }

    _applyBadgeState(badgeLabel, state) {
        if (!badgeLabel)
            return;

        if (!state || (!state.visible && !state.urgent) || (state.visible && state.count <= 0 && !state.urgent)) {
            badgeLabel.hide();
            return;
        }

        if (state.visible && state.count > 0) {
            badgeLabel.text = state.count > 99 ? '99+' : String(state.count);
            badgeLabel.remove_style_class_name('gd-badge-urgent');
        } else {
            badgeLabel.text = '•';
            badgeLabel.add_style_class_name('gd-badge-urgent');
        }
        badgeLabel.show();
    }

    _applyProgressState(progressTrack, progressFill, state) {
        if (!progressTrack || !progressFill)
            return;
        if (!state || !state.progressVisible) {
            progressTrack.hide();
            return;
        }
        const pct = Math.max(0.06, Math.min(1, state.progress || 0));
        const innerW = Math.max(8, this._effectiveIconSize - 10);
        progressFill.set_width(Math.round(innerW * pct));
        progressTrack.show();
    }

    _animateUrgentHop(button) {
        if (!button || this._destroyed || !this._enableAnimations || this._isDragging || this._waveActive)
            return;
        const hop = -7;
        const prop = this._position === 'bottom' ? 'translation_y' : 'translation_x';
        const delta = this._position === 'left' ? -hop : hop;
        button.remove_all_transitions();
        button.ease({
            [prop]: delta,
            duration: 140,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => {
                if (this._destroyed || !button.get_stage())
                    return;
                button.ease({
                    [prop]: 0,
                    duration: 210,
                    mode: Clutter.AnimationMode.EASE_OUT_BOUNCE,
                });
            },
        });
    }

    _updateBadgeForApp(appId, state) {
        if (this._destroyed)
            return;
        let item = this._appButtons.get(appId);
        if (!item) {
            const norm = normalizeDesktopId(appId);
            if (norm) {
                for (const [id, candidate] of this._appButtons) {
                    if (normalizeDesktopId(id) === norm) {
                        item = candidate;
                        break;
                    }
                }
            }
        }
        if (!item)
            return;
        const wasUrgent = Boolean(item.wasUrgent);
        const nowUrgent = Boolean(state?.urgent);
        item.wasUrgent = nowUrgent;
        if (item.badgeLabel)
            this._applyBadgeState(item.badgeLabel, state);
        if (item.progressTrack && item.progressFill)
            this._applyProgressState(item.progressTrack, item.progressFill, state);
        if (!wasUrgent && nowUrgent)
            this._animateUrgentHop(item.button);
    }

    _setDropHighlight(button) {
        if (this._dropTargetButton === button)
            return;
        this._dropTargetButton?.remove_style_class_name('gd-drop-target');
        this._dropTargetButton = button;
        this._dropTargetButton?.add_style_class_name('gd-drop-target');
        if (!button)
            this._clearDropVisuals();
    }

    _clearDropVisuals() {
        this._dropInsertIdx = -1;
        this._dropIndicator?.hide();
        if (this._draggedItem) {
            this._draggedItem.container?.set_opacity(255);
            this._draggedItem = null;
        }
        for (const item of this._appButtons.values()) {
            const c = item.container;
            if (!c)
                continue;
            c.remove_all_transitions();
            c.ease({
                translation_x: 0,
                translation_y: 0,
                opacity: 255,
                duration: 120,
                mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            });
        }
    }

    _applyDropVisuals(favorites, insertIdx, draggedId) {
        if (!this._dropIndicator || this._destroyed || favorites.length === 0) {
            this._clearDropVisuals();
            return;
        }

        const slot = this._getLayoutMetrics().slotSize;
        const partPx = Math.max(8, Math.round(slot * 0.24));
        const appFavorites = AppFavorites.getAppFavorites();
        const draggedItem = draggedId ? this._appButtons.get(draggedId) : null;
        this._draggedItem = draggedItem ?? null;

        // Smoothly part favorite icons around insertIdx to make room visually
        if (this._dropInsertIdx !== insertIdx) {
            this._dropInsertIdx = insertIdx;
            for (let i = 0; i < favorites.length; i++) {
                const {id, item} = favorites[i];
                const c = item.container;
                if (!c)
                    continue;
                const shift = i < insertIdx ? -partPx : partPx;
                const tx = this._isVertical ? 0 : shift;
                const ty = this._isVertical ? shift : 0;
                const op = id === draggedId ? 115 : 255;
                c.remove_all_transitions();
                c.ease({
                    translation_x: tx,
                    translation_y: ty,
                    opacity: op,
                    duration: 120,
                    mode: Clutter.AnimationMode.EASE_OUT_QUAD,
                });
            }
            // Dim non-favorite slots aren't shifted; ensure any unpinned items sit clean
            for (const item of this._appButtons.values()) {
                if (!appFavorites.isFavorite(item.app.get_id()) && item.container) {
                    const tx = this._isVertical ? 0 : (insertIdx === favorites.length ? partPx : 0);
                    const ty = this._isVertical ? (insertIdx === favorites.length ? partPx : 0) : 0;
                    item.container.remove_all_transitions();
                    item.container.ease({
                        translation_x: tx,
                        translation_y: ty,
                        duration: 120,
                        mode: Clutter.AnimationMode.EASE_OUT_QUAD,
                    });
                }
            }
        }

        // Position crisp glowing insertion bar dead-center inside the parted seam
        const scale = this._getScaleFactor();
        const barThick = Math.max(3, Math.round(3 * scale));
        const barLen = Math.max(24, Math.round(this._effectiveIconSize * 0.88 * scale));
        const [boxX, boxY] = this._appsBox.get_transformed_position();

        let seamX;
        let seamY;
        const refEntry = insertIdx < favorites.length
            ? favorites[insertIdx].item
            : favorites[favorites.length - 1].item;
        const refBox = refEntry.container.get_allocation_box();

        if (this._isVertical) {
            const refStart = boxY + refBox.y1;
            const refEnd = boxY + refBox.y2;
            const seamMain = insertIdx < favorites.length ? refStart : refEnd;
            seamX = boxX + (refBox.x1 + refBox.x2 - barLen) * 0.5;
            seamY = seamMain - barThick * 0.5;
            this._dropIndicator.set_size(barLen, barThick);
        } else {
            const refStart = boxX + refBox.x1;
            const refEnd = boxX + refBox.x2;
            const seamMain = insertIdx < favorites.length ? refStart : refEnd;
            seamX = seamMain - barThick * 0.5;
            seamY = boxY + (refBox.y1 + refBox.y2 - barLen) * 0.5;
            this._dropIndicator.set_size(barThick, barLen);
        }

        this._dropIndicator.set_position(Math.round(seamX), Math.round(seamY));
        this._dropIndicator.show();
    }

    _findFavoriteDropInfo(x, y) {
        const appFavorites = AppFavorites.getAppFavorites();
        const favorites = [];
        for (const item of this._appButtons.values()) {
            const id = item.app.get_id();
            if (appFavorites.isFavorite(id))
                favorites.push({id, item});
        }
        if (favorites.length === 0)
            return {favorites, insertIdx: 0, targetIdx: 0};

        // Split every favorite slot at its midpoint so drops can land before [0] OR after [last]
        const coord = this._isVertical ? y : x;
        for (let i = 0; i < favorites.length; i++) {
            const box = favorites[i].item.container.get_allocation_box();
            const mid = this._isVertical
                ? (box.y1 + box.y2) * 0.5
                : (box.x1 + box.x2) * 0.5;
            if (coord < mid)
                return {favorites, insertIdx: i, targetIdx: i};
        }
        return {
            favorites,
            insertIdx: favorites.length,
            targetIdx: favorites.length,
        };
    }

    _getAppFromDragSource(source) {
        if (!source)
            return null;
        if (source._gdDock === this && source._gdApp)
            return source._gdApp;
        return Dash.getAppFromSource(source);
    }

    _canModifyFavorites(app) {
        return Boolean(app) && !app.is_window_backed() && global.settings.is_writable('favorite-apps');
    }

    _handleDragOver(source, _actor, x, y) {
        const app = this._getAppFromDragSource(source);
        if (!this._canModifyFavorites(app))
            return DND.DragMotionResult.CONTINUE;

        if (this._dropTargetButton === this._appsButton)
            this._hideTooltip();
        this._dropTargetButton?.remove_style_class_name('gd-drop-target');
        this._dropTargetButton = null;

        const {favorites, insertIdx} = this._findFavoriteDropInfo(x, y);
        this._applyDropVisuals(favorites, insertIdx, app.get_id());
        return DND.DragMotionResult.MOVE_DROP;
    }

    _acceptDrop(source, _actor, x, y) {
        const app = this._getAppFromDragSource(source);
        this._clearDropVisuals();
        this._setDropHighlight(null);
        if (!this._canModifyFavorites(app))
            return false;

        const appId = app.get_id();
        const appFavorites = AppFavorites.getAppFavorites();
        const favIds = appFavorites.getFavorites().map(a => a.get_id());
        const oldIdx = favIds.indexOf(appId);
        const {insertIdx} = this._findFavoriteDropInfo(x, y);

        if (oldIdx >= 0) {
            // Adjust rightward moves since removing oldIdx shifts subsequent indices down by 1
            const adjusted = oldIdx < insertIdx ? insertIdx - 1 : insertIdx;
            const clamped = Math.max(0, Math.min(adjusted, favIds.length - 1));
            if (clamped !== oldIdx)
                appFavorites.moveFavoriteToPos(appId, clamped);
            return true;
        }

        // Pin unpinned running app or Overview App Grid item at the dropped seam
        const insertPos = Math.max(0, Math.min(insertIdx, favIds.length));
        appFavorites.addFavoriteAtPos(appId, insertPos);
        return true;
    }

    _animateLaunch(button) {
        if (!button || this._destroyed || this._hoverAnimation)
            return;

        const hop = -5;
        const prop = this._position === 'bottom'
            ? {translation_y: hop}
            : this._position === 'left'
                ? {translation_x: -hop}
                : {translation_x: hop};
        button.remove_all_transitions();
        button.ease({
            ...prop,
            duration: 110,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => {
                if (this._destroyed || !button.get_stage())
                    return;
                button.ease({
                    translation_x: 0,
                    translation_y: 0,
                    duration: 160,
                    mode: Clutter.AnimationMode.EASE_IN_QUAD,
                });
            },
        });
    }

    _createAppButton(app) {
        const m = this._getLayoutMetrics();
        const appId = app.get_id();
        const container = this._createItemContainer();

        const button = new St.Button({
            style_class: 'gd-app-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            accessible_name: app.get_name(),
            accessible_role: Atk.Role.PUSH_BUTTON,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        button.set_style(this._getButtonStyle(m));
        this._configureHoverPivot(button);

        // Let GNOME Shell handle scale_factor natively instead of forcing unscaled set_size()
        const iconActor = app.create_icon_texture(this._effectiveIconSize);
        const initialState = this._badgeMonitor?.getState(appId);
        const badgeLabel = new St.Label({
            style_class: 'gd-badge',
            visible: false,
            x_align: Clutter.ActorAlign.END,
            y_align: Clutter.ActorAlign.START,
            x_expand: true,
            y_expand: true,
        });
        this._applyBadgeState(badgeLabel, initialState);

        const progressFill = new St.Widget({
            style_class: 'gd-progress-fill',
            x_align: Clutter.ActorAlign.START,
            y_align: Clutter.ActorAlign.CENTER,
        });
        const progressTrack = new St.Bin({
            style_class: 'gd-progress-track',
            visible: false,
            x_align: Clutter.ActorAlign.FILL,
            y_align: Clutter.ActorAlign.END,
            x_expand: true,
            y_expand: true,
            child: progressFill,
        });
        this._applyProgressState(progressTrack, progressFill, initialState);

        const iconWrap = new St.Widget({
            layout_manager: new Clutter.BinLayout(),
            x_expand: true,
            y_expand: true,
        });
        const reflection = this._createShelfReflection(iconActor, this._effectiveIconSize);
        if (reflection)
            iconWrap.add_child(reflection);
        iconWrap.add_child(iconActor);
        iconWrap.add_child(progressTrack);
        iconWrap.add_child(badgeLabel);
        button.set_child(iconWrap);

        const dotsBox = this._createDotLaneBox();
        this._packItem(container, button, dotsBox);

        const menu = this._createAppMenu(button, app);
        this._menus.push(menu);

        // Allow native DND reordering for favorites, dragging running apps to pin,
        // and dragging favorites onto Show Apps to unpin (skip window-backed apps)
        if (!app.is_window_backed()) {
            button._delegate = {
                _gdDock: this,
                _gdApp: app,
                _gdAppId: appId,
                getDragActor: () => app.create_icon_texture(this._effectiveIconSize),
                getDragActorSource: () => iconActor,
            };
            const draggable = DND.makeDraggable(button, {
                restoreOnSuccess: false,
                dragActorMaxSize: m.slotSize,
                dragActorOpacity: 215,
            });
            const endDrag = () => {
                this._isDragging = false;
                this._clearDropVisuals();
                this._setDropHighlight(null);
                this._hideTooltip();
                this._updateVisibility();
            };
            this._buttonSignals.push(
                [draggable, draggable.connect('drag-begin', () => {
                    this._isDragging = true;
                    this._hideTooltip();
                    this._resetHoverTransforms();
                })],
                [draggable, draggable.connect('drag-cancelled', endDrag)],
                [draggable, draggable.connect('drag-end', endDrag)]
            );
        }

        this._buttonSignals.push(
            [button, button.connect('clicked', (_btn, btnNum) => {
                if (btnNum === Clutter.BUTTON_PRIMARY || btnNum === undefined)
                    this._activateApp(app, button);
            })],
            [button, button.connect('button-press-event', (_btn, event) => {
                const btnNum = event.get_button();
                if (btnNum === Clutter.BUTTON_PRIMARY &&
                    (event.get_state() & Clutter.ModifierType.CONTROL_MASK)) {
                    if (Main.overview.visible)
                        Main.overview.hide();
                    app.open_new_window(-1);
                    return Clutter.EVENT_STOP;
                }
                if (btnNum === Clutter.BUTTON_SECONDARY) {
                    this._hideTooltip();
                    this._animateHover(button, false);
                    menu.toggle();
                    return Clutter.EVENT_STOP;
                }
                if (btnNum === Clutter.BUTTON_MIDDLE) {
                    if (Main.overview.visible)
                        Main.overview.hide();
                    app.open_new_window(-1);
                    return Clutter.EVENT_STOP;
                }
                return Clutter.EVENT_PROPAGATE;
            })],
            [button, button.connect('scroll-event', (_btn, event) => {
                return this._handleAppScroll(app, event);
            })],
            [button, button.connect('notify::hover', () => {
                const hovered = button.hover && !menu.isOpen && !this._isDragging && !this._isResizing;
                this._animateHover(button, hovered);
                if (hovered) {
                    const wins = this._getAppWindows(app);
                    if (wins.length > 0 && !this._activePreviewMenu) {
                        this._cancelPreviewHide();
                        if (this._previewAnchor !== button || !this._hoverPreviewMenu)
                            this._showTooltip(button, app.get_name());
                        this._scheduleHoverPreview(button, app);
                    } else {
                        this._closeHoverPreview();
                        this._showTooltip(button, app.get_name());
                    }
                } else {
                    this._hideTooltip();
                    this._cancelPreviewShow();
                    if (this._previewAnchor === button)
                        this._schedulePreviewHide();
                }
            })]
        );

        return {
            app,
            container,
            button,
            iconActor,
            reflection,
            badgeLabel,
            progressTrack,
            progressFill,
            wasUrgent: Boolean(initialState?.urgent),
            dotsBox,
            menu,
        };
    }

    _getAppWindowsAll(app) {
        return app.get_windows().filter(w => !w.is_skip_taskbar());
    }

    _getAppWindows(app) {
        const all = this._getAppWindowsAll(app);
        if (all.length === 0)
            return [];

        const activeWs = global.workspace_manager.get_active_workspace();
        const onWs = all.filter(w => w.located_on_workspace(activeWs));
        return onWs.length > 0 ? onWs : all;
    }

    _activateApp(app, button = null) {
        this._closeHoverPreview();
        const windows = this._getAppWindows(app);
        if (windows.length === 0) {
            if (Main.overview.visible)
                Main.overview.hide();
            this._animateLaunch(button);
            app.activate();
            return;
        }

        const focusWin = global.display.get_focus_window();
        if (windows.length === 1) {
            const win = windows[0];
            if (!Main.overview.visible && focusWin === win && this._clickAction === 'focus-or-minimize') {
                win.minimize();
            } else {
                if (Main.overview.visible)
                    Main.overview.hide();
                Main.activateWindow(win);
            }
            return;
        }

        if (windows.length > 1 && this._clickAction === 'focus-or-previews') {
            this._hideTooltip();
            if (this._activePreviewMenu) {
                this._activePreviewMenu.close();
                this._activePreviewMenu = null;
                return;
            }
            this._activePreviewMenu = showWindowPreviewMenu({
                sourceActor: button ?? this._actor,
                side: this._getMenuSide(),
                windows,
                menuManager: this._menuManager,
                onClosed: () => {
                    this._activePreviewMenu = null;
                    if (this._destroyed)
                        return;
                    this._menuOpenCount = Math.max(0, this._menuOpenCount - 1);
                    this._updateVisibility();
                },
            });
            this._menuOpenCount += 1;
            return;
        }

        if (Main.overview.visible)
            Main.overview.hide();
        const idx = windows.indexOf(focusWin);
        const nextWin = windows[(idx + 1) % windows.length];
        Main.activateWindow(nextWin);
    }

    _handleDockScroll(event) {
        const dir = event.get_scroll_direction();
        if (dir !== Clutter.ScrollDirection.UP && dir !== Clutter.ScrollDirection.DOWN)
            return Clutter.EVENT_PROPAGATE;

        // If cursor is over a multi-window app button, let _handleAppScroll cycle windows
        const target = event.get_source?.();
        if (target) {
            for (const item of this._appButtons.values()) {
                if ((target === item.button || item.button.contains?.(target)) &&
                    this._getAppWindows(item.app).length > 1) {
                    return Clutter.EVENT_PROPAGATE;
                }
            }
        }

        const nowMs = GLib.get_monotonic_time() / 1000;
        if (nowMs - this._lastWsScrollMs < 180)
            return Clutter.EVENT_STOP;
        this._lastWsScrollMs = nowMs;

        const wsMgr = global.workspace_manager;
        const activeIdx = wsMgr.get_active_workspace_index();
        const count = wsMgr.get_n_workspaces();
        const delta = dir === Clutter.ScrollDirection.UP ? -1 : 1;
        const nextIdx = activeIdx + delta;
        if (nextIdx >= 0 && nextIdx < count) {
            const ws = wsMgr.get_workspace_by_index(nextIdx);
            ws?.activate(global.get_current_time());
        }
        return Clutter.EVENT_STOP;
    }

    _queueShelfRepaint(force = false) {
        if (!this._shelfCanvas || this._destroyed)
            return;
        if (force) {
            this._lastShelfRepaintSig = '';
            this._shelfCanvas.queue_repaint();
            return;
        }
        const [w, h] = this._shelfCanvas.get_size();
        const focusApp = Shell.WindowTracker.get_default().focus_app;
        const stateSig = Array.from(this._appButtons.values())
            .map(item => `${item.app.get_id()}:${this._getAppWindowsAll(item.app).length > 0 ? 1 : 0}:${focusApp === item.app ? 1 : 0}`)
            .join(',');
        const sig = `${Math.round(w)}x${Math.round(h)}|${this._dockStyle}|${this._accentStyle}|${this._opacity}|${this._highContrast ? 1 : 0}|${stateSig}`;
        if (sig === this._lastShelfRepaintSig)
            return;
        this._lastShelfRepaintSig = sig;
        this._shelfCanvas.queue_repaint();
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
        if (Main.overview.visible)
            Main.overview.hide();
        Main.activateWindow(windows[nextIdx]);
        return Clutter.EVENT_STOP;
    }

    _createAppMenu(sourceActor, app) {
        const side = this._getMenuSide();
        const menu = new AppMenu(sourceActor, side, {
            favoritesSection: true,
            showSingleWindows: true,
        });
        menu.actor.add_style_class_name('gd-popup-menu');
        menu.setApp(app);
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        menu.addAction('Dock Settings', () => this._openPrefs());

        Main.uiGroup.add_child(menu.actor);
        menu.actor.hide();

        const openStateId = menu.connect('open-state-changed', (_m, isOpen) => {
            if (this._destroyed)
                return;
            this._menuOpenCount += isOpen ? 1 : -1;
            this._menuOpenCount = Math.max(0, this._menuOpenCount);
            if (!isOpen)
                this._updateVisibility();
        });
        this._menuSignals.set(menu, openStateId);

        this._menuManager.addMenu(menu);
        return menu;
    }

    _updateAppStates() {
        if (this._destroyed)
            return;

        const focusApp = Shell.WindowTracker.get_default().focus_app;
        const activeWs = this._isolateWorkspaces
            ? global.workspace_manager.get_active_workspace()
            : null;

        for (const item of this._appButtons.values()) {
            const allWindows = this._getAppWindowsAll(item.app);
            const windows = activeWs
                ? allWindows.filter(w => w.located_on_workspace(activeWs))
                : allWindows;
            const count = Math.min(windows.length, MAX_INDICATOR_DOTS);
            const isFocused = focusApp === item.app && count > 0;
            const isUrgent = !isFocused && windows.some(w => Boolean(w.demands_attention || w.urgent));

            if (isFocused)
                item.button.add_style_class_name('gd-focused');
            else
                item.button.remove_style_class_name('gd-focused');

            item.dotsBox.destroy_all_children();
            const dotXAlign = this._isShelf3D && this._position === 'left'
                ? Clutter.ActorAlign.START
                : this._isShelf3D && this._position === 'right'
                    ? Clutter.ActorAlign.END
                    : Clutter.ActorAlign.CENTER;
            const dotYAlign = this._isShelf3D && this._position === 'bottom'
                ? Clutter.ActorAlign.END
                : Clutter.ActorAlign.CENTER;

            const dotClass = isFocused
                ? 'gd-dot gd-dot-focused'
                : isUrgent
                    ? 'gd-dot gd-dot-urgent'
                    : 'gd-dot';

            for (let i = 0; i < count; i++) {
                const dot = new St.Widget({
                    style_class: dotClass,
                    x_align: dotXAlign,
                    y_align: dotYAlign,
                });
                if (isUrgent && this._enableAnimations && !this._powerSaverEnabled) {
                    dot.ease({
                        opacity: 110,
                        duration: 720,
                        mode: Clutter.AnimationMode.EASE_IN_OUT_SINE,
                        repeatCount: -1,
                        autoReverse: true,
                    });
                }
                item.dotsBox.add_child(dot);
            }
        }

        // Refresh 3D glass deck LED reflection flares only when signature actually changes
        this._queueShelfRepaint();
    }

    _initMountSection() {
        this._mountMonitor = new MountMonitor(() => {
            if (!this._destroyed)
                this._rebuildMountButtons();
        });
        this._rebuildMountButtons();
    }

    _clearMountButtons() {
        this._disconnectPairs(this._mountSignals);
        for (const menu of this._mountMenus) {
            this._disconnectMenu(menu);
            this._menuManager?.removeMenu(menu);
            menu.destroy();
        }
        this._mountMenus.length = 0;
        for (const wrapper of this._mountWrappers) {
            wrapper.get_parent()?.remove_child(wrapper);
            wrapper.destroy();
        }
        this._mountWrappers.length = 0;
    }

    _rebuildMountButtons() {
        if (!this._footerBox || !this._mountMonitor || this._destroyed)
            return;
        this._clearMountButtons();

        const m = this._getLayoutMetrics();
        const iconSize = Math.min(m.slotSize, Math.max(18, Math.round(this._effectiveIconSize)));
        const mounts = this._mountMonitor.getMounts();

        let insertIdx = 0;
        for (const mount of mounts) {
            const wrapper = this._createItemContainer();
            const label = mount.get_name?.() || 'Drive';
            const btn = new St.Button({
                style_class: 'gd-app-button gd-utility-button',
                reactive: true,
                can_focus: true,
                track_hover: true,
                accessible_name: label,
                accessible_role: Atk.Role.PUSH_BUTTON,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
            btn.set_style(this._getButtonStyle(m));
            this._configureHoverPivot(btn);

            const gicon = mount.get_icon?.();
            const icon = new St.Icon({
                gicon: gicon ?? undefined,
                icon_name: gicon ? undefined : 'drive-removable-media',
                icon_size: iconSize,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
            btn.set_child(icon);

            const spacer = this._createDotLaneBox();
            this._packItem(wrapper, btn, spacer);
            this._footerBox.insert_child_at_index(wrapper, insertIdx++);
            this._mountWrappers.push(wrapper);

            const menu = new PopupMenu.PopupMenu(btn, 0.5, this._getMenuSide());
            menu.actor.add_style_class_name('gd-popup-menu');
            Main.uiGroup.add_child(menu.actor);
            menu.actor.hide();
            const openId = menu.connect('open-state-changed', (_m, isOpen) => {
                if (this._destroyed)
                    return;
                this._menuOpenCount = Math.max(0, this._menuOpenCount + (isOpen ? 1 : -1));
                if (!isOpen)
                    this._updateVisibility();
            });
            this._menuSignals.set(menu, openId);
            this._menuManager.addMenu(menu);
            this._mountMenus.push(menu);

            const openItem = new PopupMenu.PopupMenuItem('Open');
            openItem.connect('activate', () => this._mountMonitor?.open(mount));
            menu.addMenuItem(openItem);

            const ejectLabel = mount.can_eject?.() ? 'Eject' : 'Unmount';
            const ejectItem = new PopupMenu.PopupMenuItem(ejectLabel);
            ejectItem.connect('activate', () => this._mountMonitor?.ejectOrUnmount(mount));
            menu.addMenuItem(ejectItem);

            this._mountSignals.push(
                [btn, btn.connect('clicked', (_b, btnNum) => {
                    if (btnNum === Clutter.BUTTON_PRIMARY || btnNum === undefined)
                        this._mountMonitor?.open(mount);
                })],
                [btn, btn.connect('button-press-event', (_b, event) => {
                    if (event.get_button() === Clutter.BUTTON_SECONDARY) {
                        this._hideTooltip();
                        menu.toggle();
                        return Clutter.EVENT_STOP;
                    }
                    return Clutter.EVENT_PROPAGATE;
                })],
                [btn, btn.connect('notify::hover', () => {
                    const hovered = btn.hover && !menu.isOpen;
                    this._animateHover(btn, hovered);
                    if (hovered)
                        this._showTooltip(btn, label);
                    else
                        this._hideTooltip();
                })]
            );
        }
        this._scheduleLayoutUpdate();
    }

    _addTrashButton() {
        const m = this._getLayoutMetrics();
        const iconSize = Math.min(m.slotSize, Math.max(18, Math.round(this._effectiveIconSize)));

        this._trashWrapper = this._createItemContainer();

        this._trashButton = new St.Button({
            style_class: 'gd-app-button gd-utility-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            accessible_name: 'Trash',
            accessible_role: Atk.Role.PUSH_BUTTON,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._configureHoverPivot(this._trashButton);

        if (this._useSystemIcons) {
            this._trashIcon = new St.Icon({
                icon_name: 'user-trash',
                icon_size: iconSize,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
        } else {
            this._trashIcon = new St.DrawingArea({
                width: iconSize,
                height: iconSize,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
            this._trashIconRepaintId = this._trashIcon.connect('repaint', area => {
                const cr = area.get_context();
                const [w, h] = area.get_surface_size();
                drawTrashIcon(cr, w, h, {
                    isEmpty: this._trashMonitor ? this._trashMonitor.isEmpty : true,
                    isLight: this._isLightStyle(),
                });
                cr.$dispose();
            });
        }
        const trashWrap = new St.Widget({
            layout_manager: new Clutter.BinLayout(),
            x_expand: true,
            y_expand: true,
        });
        this._trashReflection = this._createShelfReflection(this._trashIcon, iconSize);
        if (this._trashReflection)
            trashWrap.add_child(this._trashReflection);
        trashWrap.add_child(this._trashIcon);
        this._trashButton.set_child(trashWrap);
        this._trashSpacer = this._createDotLaneBox();
        this._packItem(this._trashWrapper, this._trashButton, this._trashSpacer);
        this._footerBox.add_child(this._trashWrapper);

        this._trashMonitor = new TrashMonitor(() => {
            if (!this._trashIcon || this._destroyed)
                return;
            if (this._useSystemIcons)
                this._trashIcon.icon_name = this._trashMonitor.iconName;
            else
                this._trashIcon.queue_repaint();
        });
        if (this._useSystemIcons && this._trashIcon)
            this._trashIcon.icon_name = this._trashMonitor.iconName;

        const menu = new PopupMenu.PopupMenu(this._trashButton, 0.5, this._getMenuSide());
        menu.actor.add_style_class_name('gd-popup-menu');
        Main.uiGroup.add_child(menu.actor);
        menu.actor.hide();
        const openStateId = menu.connect('open-state-changed', (_m, isOpen) => {
            if (this._destroyed)
                return;
            this._menuOpenCount += isOpen ? 1 : -1;
            this._menuOpenCount = Math.max(0, this._menuOpenCount);
            if (!isOpen)
                this._updateVisibility();
        });
        this._menuSignals.set(menu, openStateId);
        this._menuManager.addMenu(menu);
        this._trashMenu = menu;

        const openItem = new PopupMenu.PopupMenuItem('Open Trash');
        openItem.connect('activate', () => this._trashMonitor?.open());
        menu.addMenuItem(openItem);

        const emptyItem = new PopupMenu.PopupMenuItem('Empty Trash');
        emptyItem.connect('activate', () => this._trashMonitor?.empty());
        menu.addMenuItem(emptyItem);

        this._trashSignals.push(
            [this._trashButton, this._trashButton.connect('clicked', (_btn, btnNum) => {
                if (btnNum === Clutter.BUTTON_PRIMARY || btnNum === undefined)
                    this._trashMonitor?.open();
            })],
            [this._trashButton, this._trashButton.connect('button-press-event', (_btn, event) => {
                if (event.get_button() === Clutter.BUTTON_SECONDARY) {
                    this._hideTooltip();
                    this._animateHover(this._trashButton, false);
                    emptyItem.setSensitive(!this._trashMonitor?.isEmpty);
                    menu.toggle();
                    return Clutter.EVENT_STOP;
                }
                return Clutter.EVENT_PROPAGATE;
            })],
            [this._trashButton, this._trashButton.connect('notify::hover', () => {
                const hovered = this._trashButton.hover && !menu.isOpen;
                this._animateHover(this._trashButton, hovered);
                if (hovered)
                    this._showTooltip(this._trashButton, 'Trash');
                else
                    this._hideTooltip();
            })]
        );
    }

    _addShowAppsButton() {
        const m = this._getLayoutMetrics();
        const tileSize = Math.min(m.slotSize, Math.max(20, Math.round(this._effectiveIconSize)));

        this._appsWrapper = this._createItemContainer();

        this._appsButton = new St.Button({
            style_class: 'gd-app-button gd-show-apps-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            accessible_name: 'Show Applications',
            accessible_role: Atk.Role.PUSH_BUTTON,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._configureHoverPivot(this._appsButton);

        if (this._useSystemIcons) {
            this._appsIcon = new St.Icon({
                icon_name: 'view-app-grid-symbolic',
                icon_size: Math.round(tileSize * 0.72),
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
        } else {
            this._appsIcon = new St.DrawingArea({
                width: tileSize,
                height: tileSize,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
            this._appsIconRepaintId = this._appsIcon.connect('repaint', area => {
                const cr = area.get_context();
                const [w, h] = area.get_surface_size();
                const active = Main.overview.visible && Boolean(Main.overview.dash?.showAppsButton?.checked);
                drawAppGridIcon(cr, w, h, {
                    isLight: this._isLightStyle(),
                    active,
                    accentRgb: this._getAccentRgb(),
                });
                cr.$dispose();
            });
        }
        this._appsTile = null;
        const appsWrap = new St.Widget({
            layout_manager: new Clutter.BinLayout(),
            x_expand: true,
            y_expand: true,
        });
        this._appsReflection = this._createShelfReflection(this._appsIcon, tileSize);
        if (this._appsReflection)
            appsWrap.add_child(this._appsReflection);
        appsWrap.add_child(this._appsIcon);
        this._appsButton.set_child(appsWrap);
        this._appsButton._delegate = {
            handleDragOver: source => {
                const app = this._getAppFromDragSource(source);
                if (!this._canModifyFavorites(app) || !AppFavorites.getAppFavorites().isFavorite(app.get_id()))
                    return DND.DragMotionResult.NO_DROP;
                this._setDropHighlight(this._appsButton);
                this._showTooltip(this._appsButton, 'Unpin');
                return DND.DragMotionResult.MOVE_DROP;
            },
            acceptDrop: source => {
                this._setDropHighlight(null);
                this._hideTooltip();
                const app = this._getAppFromDragSource(source);
                if (!this._canModifyFavorites(app))
                    return false;
                const appId = app.get_id();
                const favs = AppFavorites.getAppFavorites();
                if (!favs.isFavorite(appId))
                    return false;
                favs.removeFavorite(appId);
                return true;
            },
        };
        this._appsSpacer = this._createDotLaneBox();
        this._packItem(this._appsWrapper, this._appsButton, this._appsSpacer);
        this._footerBox.add_child(this._appsWrapper);
        this._syncShowAppsState();

        const appsMenu = new PopupMenu.PopupMenu(this._appsButton, 0.5, this._getMenuSide());
        appsMenu.actor.add_style_class_name('gd-popup-menu');
        Main.uiGroup.add_child(appsMenu.actor);
        appsMenu.actor.hide();
        const appsMenuOpenId = appsMenu.connect('open-state-changed', (_m, isOpen) => {
            if (this._destroyed)
                return;
            this._menuOpenCount = Math.max(0, this._menuOpenCount + (isOpen ? 1 : -1));
            if (!isOpen)
                this._updateVisibility();
        });
        this._menuSignals.set(appsMenu, appsMenuOpenId);
        this._menuManager.addMenu(appsMenu);
        this._appsMenu = appsMenu;

        const prefsItem = new PopupMenu.PopupMenuItem('Dock Settings');
        prefsItem.connect('activate', () => this._openPrefs());
        appsMenu.addMenuItem(prefsItem);

        this._appsBtnSignals.push(
            [this._appsButton, this._appsButton.connect('clicked', (_btn, btnNum) => {
                if (btnNum !== Clutter.BUTTON_PRIMARY && btnNum !== undefined)
                    return;
                this._hideTooltip();
                const showAppsBtn = Main.overview.dash?.showAppsButton;
                const appGridVisible = Main.overview.visible && showAppsBtn?.checked;

                if (appGridVisible) {
                    Main.overview.hide();
                } else if (typeof Main.overview.showApps === 'function') {
                    Main.overview.showApps();
                } else {
                    Main.overview.show();
                    if (showAppsBtn)
                        showAppsBtn.checked = true;
                }
            })],
            [this._appsButton, this._appsButton.connect('button-press-event', (_btn, event) => {
                if (event.get_button() === Clutter.BUTTON_SECONDARY) {
                    this._hideTooltip();
                    this._animateHover(this._appsButton, false);
                    appsMenu.toggle();
                    return Clutter.EVENT_STOP;
                }
                return Clutter.EVENT_PROPAGATE;
            })],
            [this._appsButton, this._appsButton.connect('notify::hover', () => {
                const hovered = this._appsButton.hover && !appsMenu.isOpen && !this._isDragging;
                this._animateHover(this._appsButton, hovered);
                if (hovered)
                    this._showTooltip(this._appsButton, 'Show Applications');
                else if (!this._isDragging)
                    this._hideTooltip();
            })]
        );
    }

    _getMenuSide() {
        if (this._position === 'left')
            return St.Side.LEFT;
        if (this._position === 'right')
            return St.Side.RIGHT;
        return St.Side.BOTTOM;
    }

    _showTooltip(anchor, text) {
        this._tooltip?.show(anchor, text);
    }

    _hideTooltip() {
        this._tooltip?.hide();
    }

    _cancelPreviewShow() {
        if (this._previewShowTimerId) {
            GLib.source_remove(this._previewShowTimerId);
            this._previewShowTimerId = 0;
        }
    }

    _cancelPreviewHide() {
        if (this._previewHideTimerId) {
            GLib.source_remove(this._previewHideTimerId);
            this._previewHideTimerId = 0;
        }
    }

    _closeHoverPreview() {
        this._cancelPreviewShow();
        this._cancelPreviewHide();
        this._previewHovered = false;
        this._previewAnchor = null;
        if (this._hoverPreviewMenu) {
            const m = this._hoverPreviewMenu;
            this._hoverPreviewMenu = null;
            m.close();
        }
    }

    _schedulePreviewHide() {
        this._cancelPreviewHide();
        if (this._destroyed || !this._hoverPreviewMenu)
            return;
        this._previewHideTimerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 220, () => {
            this._previewHideTimerId = 0;
            if (!this._destroyed && !this._previewHovered && !this._previewAnchor?.hover)
                this._closeHoverPreview();
            return GLib.SOURCE_REMOVE;
        });
    }

    _scheduleHoverPreview(button, app) {
        this._cancelPreviewShow();
        if (this._destroyed || this._activePreviewMenu || this._isDragging || this._isResizing || this._menuOpenCount > 0)
            return;
        if (this._previewAnchor === button && this._hoverPreviewMenu)
            return;
        this._previewShowTimerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 280, () => {
            this._previewShowTimerId = 0;
            if (this._destroyed || !button?.hover || this._isDragging || this._isResizing ||
                this._menuOpenCount > 0 || this._activePreviewMenu)
                return GLib.SOURCE_REMOVE;
            const wins = this._getAppWindows(app);
            if (wins.length === 0)
                return GLib.SOURCE_REMOVE;
            this._closeHoverPreview();
            this._hideTooltip();
            this._previewAnchor = button;
            this._hoverPreviewMenu = showWindowPreviewMenu({
                sourceActor: button,
                side: this._getMenuSide(),
                windows: wins,
                hoverMode: true,
                onHoverChange: hovered => {
                    this._previewHovered = hovered;
                    if (hovered) {
                        this._cancelPreviewHide();
                        this._cancelHideDelay();
                    } else {
                        this._schedulePreviewHide();
                        if (!this._pointerInside)
                            this._scheduleHide();
                    }
                },
                onClosed: () => {
                    this._hoverPreviewMenu = null;
                    this._previewHovered = false;
                    this._previewAnchor = null;
                },
            });
            return GLib.SOURCE_REMOVE;
        });
    }

    _disconnectPairs(pairs) {
        for (const [obj, id] of pairs) {
            try {
                obj.disconnect(id);
            } catch {
                // Object already disposed
            }
        }
        pairs.length = 0;
    }

    destroy() {
        this._destroyed = true;
        this._cancelHideDelay();
        this._closeHoverPreview();

        if (this._layoutIdleId) {
            GLib.source_remove(this._layoutIdleId);
            this._layoutIdleId = 0;
        }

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

        if (this._badgeMonitor) {
            this._badgeMonitor.destroy();
            this._badgeMonitor = null;
        }

        if (this._appsBox)
            this._appsBox._delegate = null;

        if (this._appsButton)
            this._appsButton._delegate = null;

        this._stopResizeDrag(false);
        this._disconnectPairs(this._resizeSignals);
        this._resizeHandle = null;
        this._resizeGrip = null;

        this._disconnectPairs(this._trashSignals);
        this._disconnectPairs(this._appsBtnSignals);
        this._disconnectPairs(this._edgeTriggerSignals);

        if (this._activePreviewMenu) {
            this._activePreviewMenu.close();
            this._activePreviewMenu = null;
        }
        flushPendingPreviewDestroys();

        if (this._mountMonitor) {
            this._mountMonitor.destroy();
            this._mountMonitor = null;
        }
        this._clearMountButtons();

        if (this._appsMenu) {
            this._disconnectMenu(this._appsMenu);
            this._menuManager.removeMenu(this._appsMenu);
            this._appsMenu.destroy();
            this._appsMenu = null;
        }

        if (this._trashMenu) {
            this._disconnectMenu(this._trashMenu);
            this._menuManager.removeMenu(this._trashMenu);
            this._trashMenu.destroy();
            this._trashMenu = null;
        }

        this._disconnectPairs(this._globalSignals);
        this._clearAppButtons();

        if (this._tooltip) {
            this._tooltip.destroy();
            this._tooltip = null;
        }

        if (this._dropIndicator) {
            Main.layoutManager.uiGroup.remove_child(this._dropIndicator);
            this._dropIndicator.destroy();
            this._dropIndicator = null;
        }
        this._draggedItem = null;

        if (this._interfaceSettings) {
            if (this._interfaceAccentId) {
                this._interfaceSettings.disconnect(this._interfaceAccentId);
                this._interfaceAccentId = 0;
            }
            if (this._interfaceAnimId) {
                this._interfaceSettings.disconnect(this._interfaceAnimId);
                this._interfaceAnimId = 0;
            }
            this._interfaceSettings = null;
        }

        if (this._a11ySettings) {
            if (this._a11yHcId) {
                this._a11ySettings.disconnect(this._a11yHcId);
                this._a11yHcId = 0;
            }
            this._a11ySettings = null;
        }

        if (this._powerProfileMonitor) {
            if (this._powerProfileId) {
                this._powerProfileMonitor.disconnect(this._powerProfileId);
                this._powerProfileId = 0;
            }
            this._powerProfileMonitor = null;
        }

        if (this._edgeTrigger) {
            Main.layoutManager.removeChrome(this._edgeTrigger);
            this._edgeTrigger.destroy();
            this._edgeTrigger = null;
        }

        if (this._shelfCanvas && this._shelfRepaintId) {
            this._shelfCanvas.disconnect(this._shelfRepaintId);
            this._shelfRepaintId = 0;
        }
        this._shelfCanvas = null;

        if (this._trashIcon && this._trashIconRepaintId) {
            this._trashIcon.disconnect(this._trashIconRepaintId);
            this._trashIconRepaintId = 0;
        }
        this._trashIcon = null;
        this._trashReflection = null;

        if (this._appsIcon && this._appsIconRepaintId) {
            this._appsIcon.disconnect(this._appsIconRepaintId);
            this._appsIconRepaintId = 0;
        }
        this._appsIcon = null;
        this._appsReflection = null;

        this._stopWaveTicker();
        this._waveState.clear();
        this._restCenters = null;

        if (this._surfaceCanvas && this._surfaceRepaintId) {
            this._surfaceCanvas.disconnect(this._surfaceRepaintId);
            this._surfaceRepaintId = 0;
        }
        this._surfaceCanvas = null;

        if (this._blurLayer && this._blurEffect) {
            this._blurLayer.remove_effect(this._blurEffect);
            this._blurEffect = null;
        }
        this._blurLayer = null;

        if (this._actor) {
            this._disconnectPairs(this._actorSignals);
            this._actor.remove_all_transitions();
            this._actor.hide();
            Main.layoutManager.removeChrome(this._actor);
            this._actor.destroy();
            this._actor = null;
        }

        this._menuManager = null;
    }
}
