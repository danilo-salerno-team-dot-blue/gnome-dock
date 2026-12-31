import Gio from 'gi://Gio';

const UNITY_IFACE = 'com.canonical.Unity.LauncherEntry';
const APP_URI_PREFIX = 'application://';

/**
 * Listens for com.canonical.Unity.LauncherEntry D-Bus Update signals and tracks
 * unread badge counts and urgent flags keyed by desktop app ID.
 */
export class BadgeMonitor {
    constructor(onChanged) {
        this._onChanged = onChanged;
        this._states = new Map();
        this._destroyed = false;
        this._subId = 0;

        try {
            this._subId = Gio.DBus.session.signal_subscribe(
                null,
                UNITY_IFACE,
                'Update',
                null,
                null,
                Gio.DBusSignalFlags.NONE,
                (_conn, _sender, _path, _iface, _signal, params) => {
                    this._onUpdate(params);
                }
            );
        } catch {
            // Session D-Bus may be unavailable in restricted test sessions
        }
    }

    getState(appId) {
        return this._states.get(appId) ?? null;
    }

    _onUpdate(params) {
        if (this._destroyed || !params)
            return;

        let appUri;
        let props;
        try {
            [appUri, props] = params.recursiveUnpack();
        } catch {
            return;
        }

        if (typeof appUri !== 'string' || !appUri.startsWith(APP_URI_PREFIX) || !props || typeof props !== 'object')
            return;

        const appId = appUri.slice(APP_URI_PREFIX.length);
        if (!appId)
            return;

        const prev = this._states.get(appId) ?? {count: 0, visible: false, urgent: false};
        const next = {
            count: typeof props.count === 'number' ? Math.max(0, Math.floor(props.count)) : prev.count,
            visible: typeof props['count-visible'] === 'boolean' ? props['count-visible'] : prev.visible,
            urgent: typeof props.urgent === 'boolean' ? props.urgent : prev.urgent,
        };

        if (next.count === prev.count && next.visible === prev.visible && next.urgent === prev.urgent)
            return;

        if (!next.visible && !next.urgent && next.count === 0)
            this._states.delete(appId);
        else
            this._states.set(appId, next);

        this._onChanged(appId, next);
    }

    destroy() {
        this._destroyed = true;
        if (this._subId) {
            try {
                Gio.DBus.session.signal_unsubscribe(this._subId);
            } catch {
                // Connection may already be closed during shell shutdown
            }
            this._subId = 0;
        }
        this._states.clear();
    }
}
