import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as AppFavorites from 'resource:///org/gnome/shell/ui/appFavorites.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {Intellihide} from './intellihide.js';
import {TrashMonitor} from './trash.js';

const ANIMATION_TIME_MS = 180;
const HOVER_ANIMATION_MS = 135;
const EDGE_TRIGGER_SIZE = 4;
const MAX_INDICATOR_DOTS = 4;
const MIN_ICON_SIZE = 22;
const TOOLTIP_OFFSET = 10;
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
    frosted: 'gd-style-frosted',
};

const HOVER_PROFILES = {
    classic: {scale: 1.16, lift: 5},
    'shelf-3d': {scale: 1.24, lift: 7},
    'shelf-3d-dark': {scale: 1.24, lift: 7},
    frosted: {scale: 1.16, lift: 5},
};

/**
 * A single GNOME Dock instance bound to one monitor.
 * Replaces GNOME's built-in Overview dash seamlessly across desktop and Overview.
 */
export class GnomeDock {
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
        this._clickAction = settings.get_string('click-action');
        this._showTrash = settings.get_boolean('show-trash');
        this._showAppsButton = settings.get_boolean('show-apps-button');
        this._accentStyle = settings.get_string('accent-style');

        this._isVertical = this._position === 'left' || this._position === 'right';
        this._isShelf3D = this._dockStyle === 'shelf-3d' || this._dockStyle === 'shelf-3d-dark';
        this._isShelfDark = this._dockStyle === 'shelf-3d-dark';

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
        this._trashWrapper = null;
        this._trashSpacer = null;
        this._trashMenu = null;
        this._appsButton = null;
        this._appsIcon = null;
        this._appsWrapper = null;
        this._appsSpacer = null;
        this._separator = null;
        this._shelfCanvas = null;
        this._intellihide = null;
        this._edgeTrigger = null;

        this._buildUI();
        this._connectSignals();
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

    getReservedOverviewHeight() {
        const scale = this._getScaleFactor();
        return Math.round((this._getLayoutMetrics().thickness + this._getBottomMargin() + 6) * scale);
    }

    _getLayoutMetrics(iconSize = this._effectiveIconSize) {
        const compact = iconSize < 36;
        const is3D = this._isShelf3D;

        // Tight macOS X Leopard icon rhythm: small button padding + crisp gap
        const btnPad = compact ? 2 : 3;
        const spacing = compact ? 2 : 2;
        const slotSize = iconSize + btnPad * 2;

        // Dedicated indicator lane outside the button (prevents overlap at any icon size)
        // On 3D shelves, give extra glass deck depth in front of the icons (true Leopard Z-depth)
        const dotLane = is3D ? (compact ? 12 : 16) : (compact ? 7 : 8);

        let borderStart = 0;
        let borderEnd = 0;
        let padMain = 0;
        let padCrossStart = 0;
        let padCrossEnd = 0;
        let borderRadius = 0;

        if (is3D) {
            // Keep outer icons cleanly inside the Leopard trapezoid top inset (~32px max)
            padMain = this._extendPanel ? 16 : (compact ? 24 : 34);
            padCrossStart = compact ? 8 : 10;
            // Anchor the front lip cleanly above the bottom monitor edge
            padCrossEnd = compact ? 4 : 5;
        } else if (this._dockStyle === 'frosted') {
            borderStart = 1;
            borderEnd = this._extendPanel ? 0 : 1;
            padCrossStart = compact ? 5 : 6;
            padCrossEnd = compact ? 3 : 5;
            const rawThickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;
            borderRadius = this._extendPanel ? 0 : Math.max(10, Math.min(22, Math.round(rawThickness * 0.28)));
            padMain = this._extendPanel ? 10 : Math.max(compact ? 8 : 10, Math.round(borderRadius * 0.55));
        } else {
            // Adwaita Dark ('classic') — clean modern GNOME 51 pill dock
            borderStart = 1;
            borderEnd = this._extendPanel ? 0 : 1;
            padCrossStart = compact ? 5 : 6;
            padCrossEnd = compact ? 3 : 5;
            const rawThickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;
            borderRadius = this._extendPanel ? 0 : Math.max(12, Math.min(24, Math.round(rawThickness * 0.30)));
            padMain = this._extendPanel ? 10 : Math.max(compact ? 9 : 11, Math.round(borderRadius * 0.55));
        }

        const thickness = borderStart + borderEnd + padCrossStart + slotSize + dotLane + padCrossEnd;

        // Separator spans ~78% of the icon size, aligned with the icon slot (excluding dot lane)
        const sepLength = Math.max(18, Math.round(iconSize * 0.78));
        const sepMargin = compact ? 5 : 7;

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

    _getBottomMargin() {
        if (this._extendPanel || this._isShelf3D)
            return 0;
        if (this._dockStyle === 'frosted')
            return 6;
        return 8;
    }

    _computeEffectiveIconSize(appCount) {
        const footerCount = (this._showTrash ? 1 : 0) + (this._showAppsButton ? 1 : 0);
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
        const groupGaps = Math.max(0, appCount - 1) + Math.max(0, footerCount - 1);

        // Compute exact extent from _getLayoutMetrics() so JS never underestimates
        // padding/borders/spacing when crossing the compact threshold (36px).
        for (let size = this._preferredIconSize; size >= MIN_ICON_SIZE; size--) {
            const metrics = this._getLayoutMetrics(size);
            const sepSpace = hasSeparator ? (1 + metrics.sepMargin * 2) : 0;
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
            name: 'gnome-dock',
            style_class: `gd-dock gd-pos-${this._position} ${modeClass} ${styleClass} ${accentClass}`,
            layout_manager: new Clutter.BinLayout(),
            reactive: false,
            opacity: 0,
            track_hover: true,
            x_expand: false,
            y_expand: false,
        });

        // Behind-the-icons Cairo canvas for true 3D perspective glass shelf mode
        if (this._isShelf3D) {
            this._shelfCanvas = new St.DrawingArea({
                style_class: 'gd-shelf-canvas',
                x_expand: true,
                y_expand: true,
            });
            this._shelfRepaintId = this._shelfCanvas.connect('repaint', area => this._drawShelf3D(area));
            this._actor.add_child(this._shelfCanvas);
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
            x_align: this._isVertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START,
            y_align: this._isVertical ? Clutter.ActorAlign.START : Clutter.ActorAlign.END,
        });
        this._contentBox.add_child(this._appsBox);

        // Optional trailing section (Separator + Trash + Show Applications button)
        if (this._showTrash || this._showAppsButton) {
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

            if (this._showTrash)
                this._addTrashButton();

            if (this._showAppsButton)
                this._addShowAppsButton();

            this._contentBox.add_child(this._footerBox);
        }

        this._applySurfaceStyle();

        this._tooltip = new St.Label({
            style_class: 'gd-tooltip',
            visible: false,
        });
        Main.layoutManager.uiGroup.add_child(this._tooltip);

        // Keep dock mounted above both desktop and Overview; hides on fullscreen
        Main.layoutManager.addChrome(this._actor, {
            affectsStruts: this._dockFixed,
            trackFullscreen: true,
        });

        this._actorSignals.push(
            [this._actor, this._actor.connect('notify::hover', () => {
                this._pointerInside = this._actor.hover;
                if (!this._dockFixed)
                    this._updateVisibility();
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
        this._hoverAnimation = this._settings.get_boolean('hover-animation');
        this._clickAction = this._settings.get_string('click-action');

        const newAccent = this._settings.get_string('accent-style');
        if (newAccent !== this._accentStyle) {
            const oldClass = ACCENT_CLASSES[this._accentStyle];
            if (oldClass)
                this._actor.remove_style_class_name(oldClass);
            this._accentStyle = newAccent;
            const newClass = ACCENT_CLASSES[this._accentStyle] ?? ACCENT_CLASSES.system;
            this._actor.add_style_class_name(newClass);
        }

        this._applySurfaceStyle();
        this._shelfCanvas?.queue_repaint();
    }

    _applySurfaceStyle() {
        if (!this._actor || !this._contentBox)
            return;

        const alpha = Math.max(0.1, Math.min(1, this._opacity / 100));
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

        if (this._isShelf3D) {
            this._actor.set_style(`background-color: transparent; ${sizeRule}`);
            return;
        }

        if (this._dockStyle === 'frosted') {
            const topAlpha = (alpha * 0.62).toFixed(2);
            const botAlpha = (alpha * 0.76).toFixed(2);
            this._actor.set_style(
                `background-gradient-direction: vertical; ` +
                `background-gradient-start: rgba(58, 58, 64, ${topAlpha}); ` +
                `background-gradient-end: rgba(36, 36, 42, ${botAlpha}); ` +
                `${radiusRule} ${sizeRule}`
            );
            return;
        }

        // Adwaita Dark ('classic') — matches GNOME 51 #dash neutral charcoal (#38383b)
        const bgAlpha = alpha.toFixed(2);
        this._actor.set_style(
            `background-color: rgba(56, 56, 59, ${bgAlpha}); ${radiusRule} ${sizeRule}`
        );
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

        const alpha = Math.max(0.15, Math.min(1, this._opacity / 100));
        const scale = this._getScaleFactor();

        if (this._position === 'bottom')
            this._drawBottomShelf3D(cr, w, h, alpha, scale);
        else if (this._position === 'left')
            this._drawSideShelf3D(cr, w, h, alpha, scale, true);
        else
            this._drawSideShelf3D(cr, w, h, alpha, scale, false);

        cr.$dispose();
    }

    _getActorCenterRelativeToDock(actor) {
        if (!actor || !this._actor || !actor.visible)
            return null;

        let x = 0;
        let y = 0;
        let node = actor;
        while (node && node !== this._actor) {
            const box = node.get_allocation_box();
            x += box.x1;
            y += box.y1;
            node = node.get_parent();
        }
        if (node !== this._actor)
            return null;

        const box = actor.get_allocation_box();
        const w = box.x2 - box.x1;
        const h = box.y2 - box.y1;
        if (w <= 0 || h <= 0)
            return null;

        return {cx: x + w / 2, cy: y + h / 2, w, h};
    }

    _drawRoundedBottomRect(cr, x, y, w, h, r) {
        const crR = Math.min(r, w / 2, h / 2);
        cr.newPath();
        cr.moveTo(x, y);
        cr.lineTo(x + w, y);
        cr.lineTo(x + w, y + h - crR);
        cr.arc(x + w - crR, y + h - crR, crR, 0, Math.PI / 2);
        cr.lineTo(x + crR, y + h);
        cr.arc(x + crR, y + h - crR, crR, Math.PI / 2, Math.PI);
        cr.closePath();
    }

    _drawBottomShelf3D(cr, w, h, alpha, scale) {
        const shadowH = Math.max(3, Math.round(4 * scale));
        const lipH = Math.max(Math.round(8 * scale), Math.min(Math.round(13 * scale), Math.round(h * 0.16)));
        const bottomY = h - shadowH;
        const frontY = bottomY - lipH;
        // Sit the glass deck deeper behind the icons (authentic Leopard Z-depth)
        const shelfTop = Math.round(h * 0.36);
        const inset = this._extendPanel ? 0 : Math.min(Math.round(32 * scale), Math.round(w * 0.06));
        const cornerR = this._extendPanel ? 0 : Math.max(1.5, Math.round(2.5 * scale));

        // Grounding drop shadow beneath the sculpted front lip
        const shadowGrad = new Cairo.LinearGradient(0, bottomY, 0, h);
        shadowGrad.addColorStopRGBA(0, 0, 0, 0, (this._isShelfDark ? 0.66 : 0.46) * alpha);
        shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, (this._isShelfDark ? 0.28 : 0.18) * alpha);
        shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
        cr.setSource(shadowGrad);
        cr.rectangle(0, bottomY, w, shadowH);
        cr.fill();

        // Main Mac OS X Leopard perspective glass deck (trapezoid)
        cr.save();
        cr.newPath();
        cr.moveTo(inset, shelfTop);
        cr.lineTo(w - inset, shelfTop);
        cr.lineTo(w - 1, frontY);
        cr.lineTo(1, frontY);
        cr.closePath();
        cr.clipPreserve();

        const glassGrad = new Cairo.LinearGradient(0, shelfTop, 0, frontY);
        if (this._isShelfDark) {
            // Slightly lifted Adwaita charcoal-slate mid-tone so contact shadows read clearly
            glassGrad.addColorStopRGBA(0.00, 0.30, 0.33, 0.39, 0.74 * alpha);
            glassGrad.addColorStopRGBA(0.28, 0.22, 0.25, 0.30, 0.80 * alpha);
            glassGrad.addColorStopRGBA(0.60, 0.16, 0.19, 0.24, 0.85 * alpha);
            glassGrad.addColorStopRGBA(0.88, 0.24, 0.28, 0.35, 0.88 * alpha);
            glassGrad.addColorStopRGBA(1.00, 0.35, 0.40, 0.49, 0.90 * alpha);
        } else {
            // Brushed frosted silver-gray Leopard glass deck tuned for Adwaita
            glassGrad.addColorStopRGBA(0.00, 0.95, 0.96, 0.99, 0.62 * alpha);
            glassGrad.addColorStopRGBA(0.28, 0.78, 0.81, 0.86, 0.56 * alpha);
            glassGrad.addColorStopRGBA(0.60, 0.67, 0.71, 0.77, 0.62 * alpha);
            glassGrad.addColorStopRGBA(0.88, 0.86, 0.89, 0.93, 0.72 * alpha);
            glassGrad.addColorStopRGBA(1.00, 0.97, 0.98, 1.00, 0.80 * alpha);
        }
        cr.setSource(glassGrad);
        cr.fill();

        const deckH = frontY - shelfTop;

        // Soft upper horizon reflection band across the glass deck
        const horizonGrad = new Cairo.LinearGradient(0, shelfTop, 0, shelfTop + deckH * 0.56);
        if (this._isShelfDark) {
            horizonGrad.addColorStopRGBA(0.0, 0.76, 0.83, 0.96, 0.15 * alpha);
            horizonGrad.addColorStopRGBA(0.5, 0.76, 0.83, 0.96, 0.05 * alpha);
            horizonGrad.addColorStopRGBA(1.0, 0.76, 0.83, 0.96, 0.0);
        } else {
            horizonGrad.addColorStopRGBA(0.0, 1.0, 1.0, 1.0, 0.34 * alpha);
            horizonGrad.addColorStopRGBA(0.5, 1.0, 1.0, 1.0, 0.12 * alpha);
            horizonGrad.addColorStopRGBA(1.0, 1.0, 1.0, 1.0, 0.0);
        }
        cr.setSource(horizonGrad);
        cr.rectangle(0, shelfTop, w, deckH * 0.56);
        cr.fill();

        // Symmetrical center-lit glass sheen fading gently toward both edges
        const sheenGrad = new Cairo.LinearGradient(0, 0, w, 0);
        const sheenPeak = this._isShelfDark ? 0.08 : 0.16;
        sheenGrad.addColorStopRGBA(0.00, 0.94, 0.96, 1.0, 0.0);
        sheenGrad.addColorStopRGBA(0.28, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(0.50, 0.94, 0.96, 1.0, sheenPeak * alpha);
        sheenGrad.addColorStopRGBA(0.72, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(1.00, 0.94, 0.96, 1.0, 0.0);
        cr.setSource(sheenGrad);
        cr.rectangle(0, shelfTop, w, deckH);
        cr.fill();

        // Grounded elliptical contact shadows beneath each icon on the glass plane
        const shadowActors = [];
        for (const item of this._appButtons.values())
            shadowActors.push(item);
        const extraButtons = [];
        if (this._trashButton)
            extraButtons.push(this._trashButton);
        if (this._appsButton)
            extraButtons.push(this._appsButton);

        const contactY = shelfTop + deckH * 0.72;
        const contactStrength = (this._isShelfDark ? 0.52 : 0.30) * alpha;

        const drawContactShadow = actor => {
            const info = this._getActorCenterRelativeToDock(actor);
            if (!info)
                return null;
            const rx = Math.max(9 * scale, info.w * 0.44);
            const ry = Math.max(3.5 * scale, deckH * 0.20);
            cr.save();
            cr.translate(info.cx, contactY);
            cr.scale(rx, ry);
            const rg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
            rg.addColorStopRGBA(0, 0, 0, 0, contactStrength);
            rg.addColorStopRGBA(0.55, 0, 0, 0, contactStrength * 0.48);
            rg.addColorStopRGBA(1, 0, 0, 0, 0);
            cr.setSource(rg);
            cr.arc(0, 0, 1.0, 0, Math.PI * 2);
            cr.fill();
            cr.restore();
            return info;
        };

        for (const item of shadowActors) {
            const info = drawContactShadow(item.button);
            // Subtle LED reflection flare on the front glass deck above running orbs
            if (info && item.dotsBox && item.dotsBox.get_n_children() > 0) {
                const isFocused = item.button.has_style_class_name('gd-focused');
                const fx = Math.max(8 * scale, info.w * (isFocused ? 0.32 : 0.24));
                const fy = Math.max(2.5 * scale, deckH * 0.16);
                const flareAlpha = (isFocused ? 0.34 : 0.20) * alpha;
                const flareColor = this._isShelfDark ? [0.76, 0.88, 1.0] : [1.0, 1.0, 1.0];
                cr.save();
                cr.translate(info.cx, frontY - fy * 0.35);
                cr.scale(fx, fy);
                const fg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
                fg.addColorStopRGBA(0, flareColor[0], flareColor[1], flareColor[2], flareAlpha);
                fg.addColorStopRGBA(1, flareColor[0], flareColor[1], flareColor[2], 0);
                cr.setSource(fg);
                cr.arc(0, 0, 1.0, 0, Math.PI * 2);
                cr.fill();
                cr.restore();
            }
        }
        for (const actor of extraButtons)
            drawContactShadow(actor);

        // Signature Leopard perspective dashed separator on bottom 3D shelf
        if (this._separator && this._separator.visible) {
            const sepInfo = this._getActorCenterRelativeToDock(this._separator);
            if (sepInfo) {
                const rungs = 5;
                for (let i = 0; i < rungs; i++) {
                    const t = (i + 0.45) / rungs;
                    const tp = Math.pow(t, 1.15);
                    const ry = shelfTop + deckH * (0.10 + tp * 0.80);
                    const rw = (4.5 + tp * 7.0) * scale;
                    const rh = Math.max(1.2 * scale, (1.4 + tp * 1.4) * scale);
                    const rungAlpha = (0.34 + tp * 0.36) * alpha;

                    if (this._isShelfDark)
                        cr.setSourceRGBA(0.84, 0.90, 0.98, rungAlpha);
                    else
                        cr.setSourceRGBA(1.0, 1.0, 1.0, Math.min(0.88, rungAlpha * 1.25));

                    cr.rectangle(sepInfo.cx - rw / 2, ry - rh / 2, rw, rh);
                    cr.fill();
                }
            }
        }

        cr.restore();

        // Subtle 1px dark outer cut-glass edge for crisp separation on bright & dark wallpapers
        cr.setLineWidth(Math.max(1, scale));
        cr.newPath();
        cr.moveTo(inset - 0.5, shelfTop);
        cr.lineTo(w - inset + 0.5, shelfTop);
        cr.lineTo(w - 0.5, frontY);
        cr.lineTo(0.5, frontY);
        cr.closePath();
        if (this._isShelfDark)
            cr.setSourceRGBA(0.0, 0.0, 0.0, 0.46 * alpha);
        else
            cr.setSourceRGBA(0.18, 0.22, 0.28, 0.34 * alpha);
        cr.stroke();

        // Bright inner bevel highlight on rear & angled sides
        cr.setLineWidth(Math.max(1, scale));
        cr.newPath();
        cr.moveTo(inset + 0.5, shelfTop + 1);
        cr.lineTo(w - inset - 0.5, shelfTop + 1);
        cr.lineTo(w - 1.5, frontY - 0.5);
        cr.lineTo(1.5, frontY - 0.5);
        cr.closePath();
        if (this._isShelfDark)
            cr.setSourceRGBA(0.80, 0.88, 0.98, 0.30 * alpha);
        else
            cr.setSourceRGBA(1.0, 1.0, 1.0, 0.64 * alpha);
        cr.stroke();

        // Sculpted chamfered front glass lip / thickness edge
        const lipGrad = new Cairo.LinearGradient(0, frontY, 0, bottomY);
        if (this._isShelfDark) {
            lipGrad.addColorStopRGBA(0.00, 0.40, 0.45, 0.54, 0.82 * alpha);
            lipGrad.addColorStopRGBA(0.24, 0.18, 0.20, 0.25, 0.90 * alpha);
            lipGrad.addColorStopRGBA(0.78, 0.08, 0.09, 0.12, 0.95 * alpha);
            lipGrad.addColorStopRGBA(1.00, 0.03, 0.04, 0.06, 0.98 * alpha);
        } else {
            lipGrad.addColorStopRGBA(0.00, 0.99, 0.99, 1.00, 0.86 * alpha);
            lipGrad.addColorStopRGBA(0.26, 0.72, 0.76, 0.81, 0.78 * alpha);
            lipGrad.addColorStopRGBA(0.78, 0.40, 0.43, 0.49, 0.80 * alpha);
            lipGrad.addColorStopRGBA(1.00, 0.24, 0.27, 0.32, 0.84 * alpha);
        }

        this._drawRoundedBottomRect(cr, 1, frontY, w - 2, bottomY - frontY, cornerR);
        cr.setSource(lipGrad);
        cr.fill();

        // Bright specular crease line along the top of the front lip
        cr.setLineWidth(Math.max(1, scale * 0.9));
        if (this._isShelfDark)
            cr.setSourceRGBA(0.80, 0.88, 1.0, 0.44 * alpha);
        else
            cr.setSourceRGBA(1.0, 1.0, 1.0, 0.78 * alpha);
        cr.moveTo(1, frontY + 0.5);
        cr.lineTo(w - 1, frontY + 0.5);
        cr.stroke();

        // Subtle lower refraction edge line
        cr.setLineWidth(Math.max(1, scale * 0.7));
        if (this._isShelfDark)
            cr.setSourceRGBA(0.0, 0.0, 0.0, 0.48 * alpha);
        else
            cr.setSourceRGBA(0.18, 0.21, 0.26, 0.32 * alpha);
        cr.moveTo(1 + cornerR, bottomY - 0.5);
        cr.lineTo(w - 1 - cornerR, bottomY - 0.5);
        cr.stroke();
    }

    _drawSideShelf3D(cr, w, h, alpha, scale, isLeft) {
        const shadowW = Math.max(3, Math.round(4 * scale));
        const lipW = Math.max(Math.round(8 * scale), Math.min(Math.round(13 * scale), Math.round(w * 0.16)));
        const inset = this._extendPanel ? 0 : Math.min(Math.round(30 * scale), Math.round(h * 0.06));

        const outerX = isLeft ? shadowW : w - shadowW;
        const innerFrontX = isLeft ? outerX + lipW : outerX - lipW;
        const backX = isLeft ? Math.round(w * 0.60) : Math.round(w * 0.40);

        // Contact shadow along the screen edge
        const shadowGrad = isLeft
            ? new Cairo.LinearGradient(outerX, 0, 0, 0)
            : new Cairo.LinearGradient(outerX, 0, w, 0);
        shadowGrad.addColorStopRGBA(0, 0, 0, 0, (this._isShelfDark ? 0.66 : 0.46) * alpha);
        shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, (this._isShelfDark ? 0.28 : 0.18) * alpha);
        shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
        cr.setSource(shadowGrad);
        cr.rectangle(isLeft ? 0 : outerX, 0, shadowW, h);
        cr.fill();

        cr.newPath();
        cr.moveTo(backX, inset);
        cr.lineTo(backX, h - inset);
        cr.lineTo(innerFrontX, h - 1);
        cr.lineTo(innerFrontX, 1);
        cr.closePath();

        const glassGrad = new Cairo.LinearGradient(backX, 0, innerFrontX, 0);
        if (this._isShelfDark) {
            glassGrad.addColorStopRGBA(0.00, 0.30, 0.33, 0.39, 0.74 * alpha);
            glassGrad.addColorStopRGBA(0.45, 0.16, 0.19, 0.24, 0.84 * alpha);
            glassGrad.addColorStopRGBA(1.00, 0.34, 0.39, 0.48, 0.90 * alpha);
        } else {
            glassGrad.addColorStopRGBA(0.00, 0.95, 0.96, 0.99, 0.62 * alpha);
            glassGrad.addColorStopRGBA(0.45, 0.70, 0.74, 0.80, 0.60 * alpha);
            glassGrad.addColorStopRGBA(1.00, 0.97, 0.98, 1.00, 0.80 * alpha);
        }
        cr.setSource(glassGrad);
        cr.fillPreserve();

        // Symmetrical center-lit glass sheen fading toward top and bottom edges
        const sheenGrad = new Cairo.LinearGradient(0, 0, 0, h);
        const sheenPeak = this._isShelfDark ? 0.08 : 0.16;
        sheenGrad.addColorStopRGBA(0.00, 0.94, 0.96, 1.0, 0.0);
        sheenGrad.addColorStopRGBA(0.28, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(0.50, 0.94, 0.96, 1.0, sheenPeak * alpha);
        sheenGrad.addColorStopRGBA(0.72, 0.94, 0.96, 1.0, sheenPeak * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(1.00, 0.94, 0.96, 1.0, 0.0);
        cr.setSource(sheenGrad);
        cr.fillPreserve();

        // Outer dark cut-glass rim + inner bright bevel highlight
        cr.setLineWidth(Math.max(1, scale));
        if (this._isShelfDark)
            cr.setSourceRGBA(0.0, 0.0, 0.0, 0.44 * alpha);
        else
            cr.setSourceRGBA(0.18, 0.22, 0.28, 0.34 * alpha);
        cr.stroke();

        const rimOffset = isLeft ? -1 : 1;
        cr.newPath();
        cr.moveTo(backX + rimOffset, inset + 0.5);
        cr.lineTo(backX + rimOffset, h - inset - 0.5);
        cr.lineTo(innerFrontX - rimOffset, h - 1.5);
        cr.lineTo(innerFrontX - rimOffset, 1.5);
        cr.closePath();
        if (this._isShelfDark)
            cr.setSourceRGBA(0.80, 0.88, 0.98, 0.30 * alpha);
        else
            cr.setSourceRGBA(1.0, 1.0, 1.0, 0.64 * alpha);
        cr.stroke();

        const lipX0 = isLeft ? outerX : innerFrontX;
        const lipGrad = new Cairo.LinearGradient(lipX0, 0, lipX0 + lipW, 0);
        if (this._isShelfDark) {
            if (isLeft) {
                lipGrad.addColorStopRGBA(0.0, 0.03, 0.04, 0.06, 0.98 * alpha);
                lipGrad.addColorStopRGBA(0.72, 0.18, 0.20, 0.25, 0.90 * alpha);
                lipGrad.addColorStopRGBA(1.0, 0.40, 0.45, 0.54, 0.82 * alpha);
            } else {
                lipGrad.addColorStopRGBA(0.0, 0.40, 0.45, 0.54, 0.82 * alpha);
                lipGrad.addColorStopRGBA(0.28, 0.18, 0.20, 0.25, 0.90 * alpha);
                lipGrad.addColorStopRGBA(1.0, 0.03, 0.04, 0.06, 0.98 * alpha);
            }
        } else if (isLeft) {
            lipGrad.addColorStopRGBA(0.0, 0.24, 0.27, 0.32, 0.84 * alpha);
            lipGrad.addColorStopRGBA(0.72, 0.72, 0.76, 0.81, 0.78 * alpha);
            lipGrad.addColorStopRGBA(1.0, 0.99, 0.99, 1.00, 0.86 * alpha);
        } else {
            lipGrad.addColorStopRGBA(0.0, 0.99, 0.99, 1.00, 0.86 * alpha);
            lipGrad.addColorStopRGBA(0.28, 0.72, 0.76, 0.81, 0.78 * alpha);
            lipGrad.addColorStopRGBA(1.0, 0.24, 0.27, 0.32, 0.84 * alpha);
        }

        cr.setSource(lipGrad);
        cr.rectangle(lipX0, 1, lipW, h - 2);
        cr.fill();

        // Specular crease along the inner edge of the front lip
        cr.setLineWidth(Math.max(1, scale * 0.9));
        if (this._isShelfDark)
            cr.setSourceRGBA(0.80, 0.88, 1.0, 0.44 * alpha);
        else
            cr.setSourceRGBA(1.0, 1.0, 1.0, 0.78 * alpha);
        const creaseX = isLeft ? innerFrontX - 0.5 : innerFrontX + 0.5;
        cr.moveTo(creaseX, 1);
        cr.lineTo(creaseX, h - 1);
        cr.stroke();
    }

    _createEdgeTrigger() {
        this._edgeTrigger = new St.Widget({
            name: 'gnome-dock-trigger',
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
        this._shelfCanvas?.queue_repaint();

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
            [Main.overview, Main.overview.connect('showing', () => this._onOverviewShowing())],
            [Main.overview, Main.overview.connect('hidden', () => this._onOverviewHidden())]
        );

        if (Main.panel) {
            this._globalSignals.push(
                [Main.panel, Main.panel.connect('notify::height', () => this._scheduleLayoutUpdate())]
            );
        }
    }

    _onOverviewShowing() {
        if (this._destroyed)
            return;

        // Always reveal our dock during Overview since we replace the native dash
        this._hideTooltip();
        this._showDock();
    }

    _onOverviewHidden() {
        if (this._destroyed)
            return;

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
        if (this._destroyed)
            return;

        this._cancelHideDelay();
        this._hideDelayId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 260, () => {
            this._hideDelayId = 0;
            if (!this._destroyed && !this._pointerInside && !this._edgeHovered &&
                this._menuOpenCount === 0 && !this._dockFixed &&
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
        this._appButtons.clear();
    }

    _syncFooterIconSizes() {
        const m = this._getLayoutMetrics();
        const btnStyle = `padding: ${m.btnPad}px; width: ${m.slotSize}px; height: ${m.slotSize}px; border-radius: ${m.btnRadius}px;`;
        const laneStyle = this._isVertical
            ? `width: ${m.dotLane}px; min-width: ${m.dotLane}px;`
            : `height: ${m.dotLane}px; min-height: ${m.dotLane}px;`;

        if (this._trashIcon && this._trashButton) {
            const size = Math.max(18, Math.round(this._effectiveIconSize * 0.90));
            this._trashIcon.set_icon_size(size);
            this._trashButton.set_style(btnStyle);
            this._trashSpacer?.set_style(laneStyle);
        }

        if (this._appsIcon && this._appsButton) {
            const size = Math.max(16, Math.round(this._effectiveIconSize * 0.64));
            this._appsIcon.set_icon_size(size);
            this._appsButton.set_style(btnStyle);
            this._appsSpacer?.set_style(laneStyle);
        }

        if (this._separator) {
            if (this._position === 'left') {
                this._separator.set_style(
                    `width: ${m.sepLength}px; height: 1px; margin: ${m.sepMargin}px 0 ${m.sepMargin}px ${m.dotLane}px;`
                );
            } else if (this._position === 'right') {
                this._separator.set_style(
                    `width: ${m.sepLength}px; height: 1px; margin: ${m.sepMargin}px ${m.dotLane}px ${m.sepMargin}px 0;`
                );
            } else {
                const vOffset = Math.round((m.slotSize - m.sepLength) / 2);
                this._separator.set_style(
                    `width: 1px; height: ${m.sepLength}px; margin: 0 ${m.sepMargin}px ${m.dotLane + vOffset}px ${m.sepMargin}px;`
                );
            }
        }
    }

    _rebuildApps() {
        if (this._destroyed)
            return;

        const favorites = AppFavorites.getAppFavorites().getFavorites();
        const favoriteIds = new Set(favorites.map(app => app.get_id()));
        const running = Shell.AppSystem.get_default().get_running();

        const orderedApps = [...favorites];
        for (const app of running) {
            if (!favoriteIds.has(app.get_id()))
                orderedApps.push(app);
        }

        // Skip full teardown when the app list is unchanged (avoids flicker and
        // preserves open right-click menus during app-state-changed events).
        const currentIds = Array.from(this._appButtons.keys());
        const sameOrder = currentIds.length === orderedApps.length &&
            orderedApps.every((app, idx) => app.get_id() === currentIds[idx]);
        if (sameOrder && currentIds.length > 0) {
            this._updateAppStates();
            return;
        }

        this._hideTooltip();
        this._clearAppButtons();

        this._effectiveIconSize = this._computeEffectiveIconSize(orderedApps.length);
        const {spacing} = this._getLayoutMetrics();

        this._appsBox.set_style(`spacing: ${spacing}px;`);
        this._footerBox?.set_style(`spacing: ${spacing}px;`);
        this._applySurfaceStyle();
        this._syncFooterIconSizes();

        for (const app of orderedApps) {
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

    _easeButton(btn, scale, tx, ty) {
        btn.remove_all_transitions();
        btn.ease({
            scale_x: scale,
            scale_y: scale,
            translation_x: tx,
            translation_y: ty,
            duration: HOVER_ANIMATION_MS,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }

    _animateHover(actor, hovered) {
        if (!this._hoverAnimation || !actor || this._destroyed)
            return;

        const buttons = this._getOrderedHoverButtons();
        const profile = HOVER_PROFILES[this._dockStyle] ?? HOVER_PROFILES.classic;
        const maxDelta = profile.scale - 1.0;
        const falloff = [1.0, 0.50, 0.18];

        let centerIdx = -1;
        if (hovered) {
            centerIdx = buttons.indexOf(actor);
        } else {
            // Keep wave active if pointer already moved onto another dock button
            centerIdx = buttons.findIndex(b => b !== actor && b.hover);
        }

        for (let i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            const dist = centerIdx >= 0 ? Math.abs(i - centerIdx) : -1;
            const factor = dist >= 0 && dist < falloff.length ? falloff[dist] : 0;

            const scale = 1.0 + maxDelta * factor;
            const lift = profile.lift * factor;
            let tx = 0;
            let ty = 0;
            if (lift > 0) {
                if (this._position === 'bottom')
                    ty = -lift;
                else if (this._position === 'left')
                    tx = lift;
                else
                    tx = -lift;
            }

            this._easeButton(btn, scale, tx, ty);
        }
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
            // Seat glowing orbs cleanly on the center of the front bevel lip face
            const lipPad = m.compact ? 1 : 2;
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

    _createAppButton(app) {
        const m = this._getLayoutMetrics();
        const container = this._createItemContainer();

        const button = new St.Button({
            style_class: 'gd-app-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        button.set_style(
            `padding: ${m.btnPad}px; width: ${m.slotSize}px; height: ${m.slotSize}px; border-radius: ${m.btnRadius}px;`
        );
        this._configureHoverPivot(button);

        // Let GNOME Shell handle scale_factor natively instead of forcing unscaled set_size()
        const iconActor = app.create_icon_texture(this._effectiveIconSize);
        button.set_child(iconActor);

        const dotsBox = this._createDotLaneBox();
        this._packItem(container, button, dotsBox);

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
                    this._animateHover(button, false);
                    this._refreshAppMenu(menu, app);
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
                const hovered = button.hover && !menu.isOpen;
                this._animateHover(button, hovered);
                if (hovered)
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
            if (Main.overview.visible)
                Main.overview.hide();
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

        if (Main.overview.visible)
            Main.overview.hide();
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
        if (Main.overview.visible)
            Main.overview.hide();
        Main.activateWindow(windows[nextIdx]);
        return Clutter.EVENT_STOP;
    }

    _createAppMenu(sourceActor, app) {
        const side = this._getMenuSide();
        const menu = new PopupMenu.PopupMenu(sourceActor, 0.5, side);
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
        newWinItem.connect('activate', () => {
            if (Main.overview.visible)
                Main.overview.hide();
            app.open_new_window(-1);
        });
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

            for (let i = 0; i < count; i++) {
                const dot = new St.Widget({
                    style_class: isFocused ? 'gd-dot gd-dot-focused' : 'gd-dot',
                    x_align: dotXAlign,
                    y_align: dotYAlign,
                });
                item.dotsBox.add_child(dot);
            }
        }

        // Refresh 3D glass deck LED reflection flares whenever running/focus states change
        this._shelfCanvas?.queue_repaint();
    }

    _addTrashButton() {
        const iconSize = Math.max(18, Math.round(this._effectiveIconSize * 0.90));

        this._trashWrapper = this._createItemContainer();

        this._trashButton = new St.Button({
            style_class: 'gd-app-button gd-utility-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._configureHoverPivot(this._trashButton);

        this._trashIcon = new St.Icon({
            icon_name: 'user-trash',
            icon_size: iconSize,
        });
        this._trashButton.set_child(this._trashIcon);
        this._trashSpacer = this._createDotLaneBox();
        this._packItem(this._trashWrapper, this._trashButton, this._trashSpacer);
        this._footerBox.add_child(this._trashWrapper);

        this._trashMonitor = new TrashMonitor(() => {
            if (this._trashIcon && !this._destroyed)
                this._trashIcon.icon_name = this._trashMonitor.iconName;
        });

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
        const iconSize = Math.max(16, Math.round(this._effectiveIconSize * 0.64));

        this._appsWrapper = this._createItemContainer();

        this._appsButton = new St.Button({
            style_class: 'gd-app-button gd-show-apps-button',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._configureHoverPivot(this._appsButton);

        this._appsIcon = new St.Icon({
            icon_name: 'view-app-grid-symbolic',
            icon_size: iconSize,
        });
        this._appsButton.set_child(this._appsIcon);
        this._appsSpacer = this._createDotLaneBox();
        this._packItem(this._appsWrapper, this._appsButton, this._appsSpacer);
        this._footerBox.add_child(this._appsWrapper);

        this._appsBtnSignals.push(
            [this._appsButton, this._appsButton.connect('clicked', () => {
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
            [this._appsButton, this._appsButton.connect('notify::hover', () => {
                const hovered = this._appsButton.hover;
                this._animateHover(this._appsButton, hovered);
                if (hovered)
                    this._showTooltip(this._appsButton, 'Show Applications');
                else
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
        if (!text || this._dockHidden || this._destroyed)
            return;

        this._tooltip.set_text(text);
        this._tooltip.show();

        const [ax, ay] = anchor.get_transformed_position();
        const [aw, ah] = anchor.get_transformed_size();
        const [, tw] = this._tooltip.get_preferred_width(-1);
        const [, th] = this._tooltip.get_preferred_height(-1);
        const scale = this._getScaleFactor();
        const offset = Math.round(TOOLTIP_OFFSET * scale);
        const pad = Math.round(6 * scale);
        const m = this._monitor;

        let x = ax;
        let y = ay;

        if (this._position === 'left') {
            x = ax + aw + offset;
            y = ay + (ah - th) / 2;
        } else if (this._position === 'right') {
            x = ax - tw - offset;
            y = ay + (ah - th) / 2;
        } else {
            x = ax + (aw - tw) / 2;
            y = ay - th - offset;
        }

        // Clamp inside the monitor so edge icons never clip tooltips off-screen
        x = Math.max(m.x + pad, Math.min(x, m.x + m.width - tw - pad));
        y = Math.max(m.y + pad, Math.min(y, m.y + m.height - th - pad));

        this._tooltip.set_position(Math.round(x), Math.round(y));
    }

    _hideTooltip() {
        this._tooltip?.hide();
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

        this._disconnectPairs(this._trashSignals);
        this._disconnectPairs(this._appsBtnSignals);
        this._disconnectPairs(this._edgeTriggerSignals);

        if (this._trashMenu) {
            this._disconnectMenu(this._trashMenu);
            this._menuManager.removeMenu(this._trashMenu);
            this._trashMenu.destroy();
            this._trashMenu = null;
        }

        this._disconnectPairs(this._globalSignals);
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

        if (this._shelfCanvas && this._shelfRepaintId) {
            this._shelfCanvas.disconnect(this._shelfRepaintId);
            this._shelfRepaintId = 0;
        }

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
