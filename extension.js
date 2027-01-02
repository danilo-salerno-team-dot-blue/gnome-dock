// SPDX-License-Identifier: GPL-3.0-or-later

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {ShelfDock} from './dock.js';

const REBUILD_DEBOUNCE_MS = 80;

const THEME_PAIRS = [
    ['shelf-3d-dark', 'shelf-3d'],
    ['shelf-wood-dark', 'shelf-wood'],
    ['shelf-metal-dark', 'shelf-metal-light'],
    ['shelf-matte-dark', 'shelf-matte-light'],
    ['classic', 'classic-light'],
    ['frosted', 'frosted-light'],
    ['liquid-dark', 'liquid-light'],
    ['neutral-dark', 'neutral-light'],
    ['slate-dark', 'slate-light'],
    ['sharp-dark', 'sharp-light'],
    ['acrylic-dark', 'acrylic-light'],
    ['minimal-dark', 'minimal-light'],
];

const DARK_TO_LIGHT = new Map(THEME_PAIRS.map(([d, l]) => [d, l]));
const LIGHT_TO_DARK = new Map(THEME_PAIRS.map(([d, l]) => [l, d]));

const LIVE_KEYS = [
    'background-opacity',
    'background-blur',
    'blur-radius',
    'edge-margin',
    'accent-style',
    'hover-animation',
    'click-action',
    'shelf-icon-effect',
    'shelf-reflection-opacity',
    'isolate-workspaces',
    'scroll-workspace',
];

const REBUILD_KEYS = [
    'dock-position',
    'dock-style',
    'extend-panel',
    'dock-fixed',
    'icon-size',
    'show-trash',
    'show-apps-button',
    'use-system-icons',
    'show-mounts',
    'monitor-mode',
];

export default class ShelfDockExtension extends Extension {
    enable() {
        const isFirstEnable = !this._hasEnabledOnce;
        this._hasEnabledOnce = true;

        this._settings = this.getSettings();
        this._docks = [];
        this._settingsSignalIds = [];
        this._oldDash = null;
        this._oldDashSignals = [];
        this._suppressingDash = false;
        this._rebuildTimeoutId = 0;
        this._startupCompleteId = 0;
        this._startupHideIdleId = 0;
        this._savedHasOverview = null;

        this._suppressStartupOverview(isFirstEnable);
        this._interfaceSettings = null;
        this._colorSchemeId = 0;
        try {
            this._interfaceSettings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
            if (this._interfaceSettings.settings_schema?.has_key('color-scheme')) {
                this._colorSchemeId = this._interfaceSettings.connect(
                    'changed::color-scheme',
                    () => this._syncColorScheme()
                );
            }
        } catch {
            this._interfaceSettings = null;
        }
        this._settingsSignalIds.push(
            this._settings.connect('changed::follow-color-scheme', () => this._syncColorScheme())
        );
        this._syncColorScheme();

        this._monitorsChangedId = Main.layoutManager.connect(
            'monitors-changed',
            () => this._scheduleRebuildDocks()
        );

        for (const key of LIVE_KEYS) {
            const id = this._settings.connect(
                `changed::${key}`,
                () => {
                    for (const dock of this._docks)
                        dock.applyLiveSettings();
                    if (key === 'edge-margin')
                        this._applyOldDashSuppression();
                }
            );
            this._settingsSignalIds.push(id);
        }

        for (const key of REBUILD_KEYS) {
            const id = this._settings.connect(
                `changed::${key}`,
                () => this._scheduleRebuildDocks()
            );
            this._settingsSignalIds.push(id);
        }

        this._rebuildDocks();
    }

    _scheduleRebuildDocks() {
        if (this._rebuildTimeoutId)
            GLib.source_remove(this._rebuildTimeoutId);

        this._rebuildTimeoutId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            REBUILD_DEBOUNCE_MS,
            () => {
                this._rebuildTimeoutId = 0;
                if (this._settings)
                    this._rebuildDocks();
                return GLib.SOURCE_REMOVE;
            }
        );
    }

    _getTargetMonitors() {
        const mode = this._settings.get_string('monitor-mode');
        if (mode === 'all')
            return Main.layoutManager.monitors;

        const primary = Main.layoutManager.primaryMonitor;
        return primary ? [primary] : [];
    }

    _getOverviewDashReserveHeight() {
        if (this._settings.get_string('dock-position') !== 'bottom')
            return 1;

        const primaryIdx = Main.layoutManager.primaryIndex;
        const primary = this._docks.find(d => d.monitorIndex === primaryIdx) ?? this._docks[0];
        if (!primary)
            return 1;

        return primary.getReservedOverviewHeight();
    }

    _applyOldDashSuppression() {
        if (this._suppressingDash || !this._oldDash)
            return;

        this._suppressingDash = true;
        try {
            const dash = this._oldDash;
            const isBottom = this._settings?.get_string('dock-position') === 'bottom';
            const targetHeight = isBottom ? this._getOverviewDashReserveHeight() : 1;

            // Keep native dash children visible so GNOME Shell 50/51 keeps every
            // BaseIcon styled and valid; clip painting & picking to 0x0 instead.
            dash.set_clip(0, 0, 0, 0);
            dash.reactive = false;
            dash.can_focus = false;
            dash.set_opacity(0);

            if (isBottom) {
                // Reserve matching space in Overview so window previews and the
                // App Grid stay cleanly above our dock.
                if (!dash.visible)
                    dash.show();
            } else if (dash.visible) {
                dash.hide();
            }

            if (dash.height !== targetHeight) {
                dash.set_height(targetHeight);
                dash.queue_relayout();
            }
        } finally {
            this._suppressingDash = false;
        }
    }

    _suppressOriginalDash() {
        if (Main.overview.isDummy || !Main.overview.dash)
            return;

        if (!this._oldDash) {
            this._oldDash = Main.overview.dash;
            this._oldDashSignals.push(
                [this._oldDash, this._oldDash.connect('notify::visible', () => this._applyOldDashSuppression())],
                [this._oldDash, this._oldDash.connect('notify::opacity', () => this._applyOldDashSuppression())],
                [this._oldDash, this._oldDash.connect('notify::height', () => this._applyOldDashSuppression())]
            );
        }

        this._applyOldDashSuppression();
    }

    _restoreOriginalDash() {
        if (!this._oldDash)
            return;

        for (const [obj, id] of this._oldDashSignals) {
            try {
                obj.disconnect(id);
            } catch {
                // Dash may already be disposed during shell shutdown
            }
        }
        this._oldDashSignals = [];

        try {
            const dash = this._oldDash;
            dash.remove_clip();
            dash.reactive = true;
            dash.can_focus = true;
            dash.set_opacity(255);
            dash.set_height(-1);
            dash.show();
            dash._adjustIconSize?.();
            dash._queueRedisplay?.();
            dash.queue_relayout();
            dash.get_parent()?.queue_relayout();
        } catch {
            // Dash may already be disposed during shell shutdown
        }

        this._oldDash = null;
    }

    _destroyDocks() {
        for (const dock of this._docks)
            dock.destroy();
        this._docks = [];
    }

    _rebuildDocks() {
        this._destroyDocks();

        for (const monitor of this._getTargetMonitors()) {
            const dock = new ShelfDock(
                monitor,
                this._settings,
                () => this.openPreferences()
            );
            this._docks.push(dock);
        }

        this._suppressOriginalDash();
    }

    _suppressStartupOverview(isFirstEnable) {
        if (!this._settings.get_boolean('skip-startup-overview'))
            return;

        if (Main.layoutManager._startingUp) {
            this._savedHasOverview = Main.sessionMode.hasOverview;
            Main.sessionMode.hasOverview = false;

            if (Main.overview.visible)
                Main.overview.hide();

            this._startupCompleteId = Main.layoutManager.connect('startup-complete', () => {
                this._restoreStartupOverview();
                if (Main.overview.visible)
                    Main.overview.hide();
            });
            return;
        }

        // On GNOME Shell 50/51, extensions load sequentially at login and
        // earlier extensions can delay enable() until after startup-complete.
        if (isFirstEnable && Main.overview.visible) {
            Main.overview.hide();
            this._startupHideIdleId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
                this._startupHideIdleId = 0;
                if (this._settings && Main.overview.visible)
                    Main.overview.hide();
                return GLib.SOURCE_REMOVE;
            });
        }
    }

    _restoreStartupOverview() {
        if (this._startupHideIdleId) {
            GLib.source_remove(this._startupHideIdleId);
            this._startupHideIdleId = 0;
        }

        if (this._startupCompleteId) {
            Main.layoutManager.disconnect(this._startupCompleteId);
            this._startupCompleteId = 0;
        }

        if (this._savedHasOverview !== null) {
            Main.sessionMode.hasOverview = this._savedHasOverview;
            this._savedHasOverview = null;
        }
    }

    _syncColorScheme() {
        if (!this._settings || !this._interfaceSettings)
            return;
        if (!this._settings.get_boolean('follow-color-scheme'))
            return;
        if (!this._interfaceSettings.settings_schema?.has_key('color-scheme'))
            return;
        const scheme = this._interfaceSettings.get_string('color-scheme');
        const preferDark = scheme === 'prefer-dark';
        const cur = this._settings.get_string('dock-style');
        const target = preferDark ? LIGHT_TO_DARK.get(cur) : DARK_TO_LIGHT.get(cur);
        if (target && target !== cur)
            this._settings.set_string('dock-style', target);
    }

    disable() {
        if (this._interfaceSettings && this._colorSchemeId) {
            this._interfaceSettings.disconnect(this._colorSchemeId);
            this._colorSchemeId = 0;
        }
        this._interfaceSettings = null;
        this._restoreStartupOverview();

        if (this._rebuildTimeoutId) {
            GLib.source_remove(this._rebuildTimeoutId);
            this._rebuildTimeoutId = 0;
        }

        if (this._monitorsChangedId) {
            Main.layoutManager.disconnect(this._monitorsChangedId);
            this._monitorsChangedId = 0;
        }

        if (this._settings) {
            for (const id of this._settingsSignalIds)
                this._settings.disconnect(id);
            this._settingsSignalIds = [];
        }

        this._destroyDocks();
        this._restoreOriginalDash();
        this._settings = null;
    }
}
