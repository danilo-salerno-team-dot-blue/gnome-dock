import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {UbuntuDock} from './dock.js';

const REBUILD_KEYS = [
    'dock-position',
    'dock-style',
    'extend-panel',
    'dock-fixed',
    'hover-animation',
    'icon-size',
    'background-opacity',
    'click-action',
    'show-trash',
    'show-apps-button',
    'accent-style',
    'monitor-mode',
];

export default class FedoraUbuntuDockExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._docks = [];
        this._settingsSignalIds = [];

        this._monitorsChangedId = Main.layoutManager.connect(
            'monitors-changed',
            () => this._rebuildDocks()
        );

        for (const key of REBUILD_KEYS) {
            const id = this._settings.connect(
                `changed::${key}`,
                () => this._rebuildDocks()
            );
            this._settingsSignalIds.push(id);
        }

        this._rebuildDocks();
    }

    _getTargetMonitors() {
        const mode = this._settings.get_string('monitor-mode');
        if (mode === 'all')
            return Main.layoutManager.monitors;

        const primary = Main.layoutManager.primaryMonitor;
        return primary ? [primary] : [];
    }

    _destroyDocks() {
        for (const dock of this._docks)
            dock.destroy();
        this._docks = [];
    }

    _rebuildDocks() {
        this._destroyDocks();

        for (const monitor of this._getTargetMonitors()) {
            const dock = new UbuntuDock(
                monitor,
                this._settings,
                () => this.openPreferences()
            );
            this._docks.push(dock);
        }
    }

    disable() {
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
        this._settings = null;
    }
}
