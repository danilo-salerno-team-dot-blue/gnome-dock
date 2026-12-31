import Gio from 'gi://Gio';

const UNITY_BUS_NAME = 'com.canonical.Unity';
const UNITY_IFACE = 'com.canonical.Unity.LauncherEntry';
const UNITY_QUERY_PATH = '/com/canonical/unity/launcherentry/1';
const APP_URI_PREFIX = 'application://';

/**
 * Extracts a lowercase short key from a desktop ID for cross-packaging matching
 * (e.g. 'net.thunderbird.Thunderbird.desktop' -> 'thunderbird').
 */
export function normalizeDesktopId(appId) {
    if (!appId)
        return '';
    const base = appId.replace(/\.desktop$/i, '');
    const parts = base.split('.');
    return (parts[parts.length - 1] || base).toLowerCase();
}

/**
 * Listens for com.canonical.Unity.LauncherEntry D-Bus Update signals and tracks
 * unread badge counts and urgent flags keyed by desktop app ID.
 * Claims com.canonical.Unity (non-replacing) so apps like Thunderbird and Slack
 * know a dock listener is active, and broadcasts Query once on startup.
 */
export class BadgeMonitor {
    constructor(onChanged) {
        this._onChanged = onChanged;
        this._states = new Map();
        this._destroyed = false;
        this._subId = 0;
        this._ownerId = 0;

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
            this._ownerId = Gio.bus_own_name(
                Gio.BusType.SESSION,
                UNITY_BUS_NAME,
                Gio.BusNameOwnerFlags.NONE,
                null,
                () => this._broadcastQuery(),
                null
            );
        } catch {
            // Session D-Bus may be unavailable in restricted test sessions
        }
    }

    _broadcastQuery() {
        if (this._destroyed)
            return;
        try {
            Gio.DBus.session.emit_signal(
                null,
                UNITY_QUERY_PATH,
                UNITY_IFACE,
                'Query',
                null
            );
        } catch {
            // Ignore Query broadcast failures in restricted sessions
        }
    }

    getState(appId) {
        if (this._states.has(appId))
            return this._states.get(appId);

        const norm = normalizeDesktopId(appId);
        if (!norm)
            return null;
        for (const [key, state] of this._states) {
            if (normalizeDesktopId(key) === norm)
                return state;
        }
        return null;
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
        if (this._ownerId) {
            try {
                Gio.bus_unown_name(this._ownerId);
            } catch {
                // Bus connection may already be closed during shell shutdown
            }
            this._ownerId = 0;
        }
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
