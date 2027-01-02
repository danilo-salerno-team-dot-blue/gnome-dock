// SPDX-License-Identifier: GPL-3.0-or-later

import Gio from 'gi://Gio';

const UNITY_BUS_NAME = 'com.canonical.Unity';
const UNITY_IFACE = 'com.canonical.Unity.LauncherEntry';
const UNITY_QUERY_PATH = '/com/canonical/unity/launcherentry/1';
const APP_URI_PREFIX = 'application://';

const MAX_APP_ID_LEN = 256;
const MAX_UNITY_ENTRIES = 256;

const GENERIC_SEGMENTS = new Set(['desktop', 'app', 'client', 'gui', 'bin']);

let unityOwnerCount = 0;
let unityOwnerId = 0;

/**
 * Extracts a lowercase short key from a desktop ID for cross-packaging matching
 * (e.g. 'net.thunderbird.Thunderbird.desktop' -> 'thunderbird',
 *       'org.telegram.desktop.desktop' -> 'telegram').
 */
export function normalizeDesktopId(appId) {
    if (!appId)
        return '';
    const base = appId.replace(/\.desktop$/i, '');
    const parts = base.split('.').filter(Boolean);
    while (parts.length > 1 && GENERIC_SEGMENTS.has(parts[parts.length - 1].toLowerCase()))
        parts.pop();
    return (parts[parts.length - 1] || base).toLowerCase();
}

/**
 * Tracks unread badge counts & urgent flags from BOTH:
 *  1. com.canonical.Unity.LauncherEntry D-Bus Update signals (exact app-reported count)
 *  2. GNOME Shell Main.messageTray notification sources (fallback for native FDO/GTK apps)
 *
 * Ref-counts com.canonical.Unity ownership across multi-monitor dock instances.
 */
export class BadgeMonitor {
    constructor(onChanged, messageTray = null) {
        this._onChanged = onChanged;
        this._messageTray = messageTray;
        this._unityStates = new Map();
        this._trayStates = new Map();
        this._traySignals = [];
        this._sourceSignals = new Map();
        this._destroyed = false;
        this._subId = 0;
        this._ownsRef = false;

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
            this._acquireUnityName();
        } catch {
            // Session D-Bus may be unavailable in restricted test sessions
        }

        if (this._messageTray)
            this._bindMessageTray(this._messageTray);
    }

    _acquireUnityName() {
        this._ownsRef = true;
        unityOwnerCount++;
        if (unityOwnerCount === 1 && !unityOwnerId) {
            unityOwnerId = Gio.bus_own_name(
                Gio.BusType.SESSION,
                UNITY_BUS_NAME,
                Gio.BusNameOwnerFlags.NONE,
                null,
                () => this._broadcastQuery(),
                null
            );
        } else {
            this._broadcastQuery();
        }
    }

    _releaseUnityName() {
        if (!this._ownsRef)
            return;
        this._ownsRef = false;
        unityOwnerCount = Math.max(0, unityOwnerCount - 1);
        if (unityOwnerCount === 0 && unityOwnerId) {
            try {
                Gio.bus_unown_name(unityOwnerId);
            } catch {
                // Bus connection may already be closed during shell shutdown
            }
            unityOwnerId = 0;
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

    _bindMessageTray(tray) {
        try {
            for (const source of tray.getSources?.() ?? [])
                this._trackSource(source);
            if (typeof tray.connect === 'function') {
                this._traySignals.push(
                    [tray, tray.connect('source-added', (_t, source) => this._trackSource(source))],
                    [tray, tray.connect('source-removed', (_t, source) => this._untrackSource(source))]
                );
            }
        } catch {
            // Ignore tray wiring failures on unexpected shell builds
        }
    }

    _getSourceAppId(source) {
        const app = source?.app ?? source?._app;
        const appId = app?.get_id?.();
        if (typeof appId === 'string' && appId.length > 0)
            return appId;
        const policyId = source?.policy?.id;
        if (typeof policyId === 'string' && policyId.length > 0 && policyId !== 'generic')
            return policyId;
        const rawId = source?._appId ?? source?.appId;
        if (typeof rawId === 'string' && rawId.length > 0)
            return rawId;
        const title = source?.title;
        if (typeof title === 'string' && title.length > 0)
            return title;
        return null;
    }

    _trackSource(source) {
        if (!source || this._destroyed || this._sourceSignals.has(source))
            return;
        const appId = this._getSourceAppId(source);
        if (!appId)
            return;
        const ids = [];
        for (const sig of ['notify::count', 'notification-added', 'notification-removed']) {
            try {
                const id = source.connect?.(sig, () => this._syncTrayApp(appId, source));
                if (id)
                    ids.push(id);
            } catch {
                // Ignore signals not exposed by a particular source implementation
            }
        }
        this._sourceSignals.set(source, {appId, ids});
        this._syncTrayApp(appId, source);
    }

    _untrackSource(source) {
        const entry = this._sourceSignals.get(source);
        if (!entry)
            return;
        this._sourceSignals.delete(source);
        for (const id of entry.ids ?? []) {
            try {
                source.disconnect?.(id);
            } catch {
                // Source may already be disposed
            }
        }
        this._syncTrayCount(entry.appId);
    }

    _syncTrayApp(appId, _source) {
        this._syncTrayCount(appId);
    }

    _syncTrayCount(appId) {
        if (this._destroyed)
            return;
        const norm = normalizeDesktopId(appId);
        let total = 0;
        for (const [src, entry] of this._sourceSignals) {
            if (entry.appId !== appId && (!norm || normalizeDesktopId(entry.appId) !== norm))
                continue;
            const c = typeof src.count === 'number'
                ? src.count
                : Array.isArray(src.notifications)
                    ? src.notifications.length
                    : 0;
            total += Math.max(0, c);
        }
        if (total > 0)
            this._trayStates.set(appId, {count: total, visible: true, urgent: false, progress: 0, progressVisible: false});
        else
            this._trayStates.delete(appId);
        this._onChanged(appId, this.getState(appId));
    }

    _lookupMap(map, appId) {
        if (map.has(appId))
            return map.get(appId);
        const norm = normalizeDesktopId(appId);
        if (!norm)
            return null;
        for (const [key, state] of map) {
            if (normalizeDesktopId(key) === norm)
                return state;
        }
        return null;
    }

    getState(appId) {
        // Explicit Unity LauncherEntry count always takes precedence over tray fallback,
        // while preserving tray unread counts when Unity only reports progress/urgent.
        const unity = this._lookupMap(this._unityStates, appId);
        const tray = this._lookupMap(this._trayStates, appId);
        if (!unity)
            return tray;
        if (tray && !unity.visible && unity.count <= 0) {
            return {
                ...unity,
                count: tray.count,
                visible: tray.visible,
            };
        }
        return unity;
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
        if (!appId || appId.length > MAX_APP_ID_LEN || appId.includes('/') || appId.includes('\0'))
            return;
        if (!this._unityStates.has(appId) && this._unityStates.size >= MAX_UNITY_ENTRIES)
            return;

        const prev = this._unityStates.get(appId) ?? {
            count: 0,
            visible: false,
            urgent: false,
            progress: 0,
            progressVisible: false,
        };
        const rawCount = props.count;
        const parsedCount = (typeof rawCount === 'number' || typeof rawCount === 'bigint')
            ? Math.max(0, Math.floor(Number(rawCount)))
            : prev.count;
        const rawProgress = props.progress;
        const parsedProgress = typeof rawProgress === 'number' && Number.isFinite(rawProgress)
            ? Math.max(0, Math.min(1, rawProgress))
            : prev.progress;
        const next = {
            count: Number.isFinite(parsedCount) ? parsedCount : prev.count,
            visible: typeof props['count-visible'] === 'boolean' ? props['count-visible'] : prev.visible,
            urgent: typeof props.urgent === 'boolean' ? props.urgent : prev.urgent,
            progress: parsedProgress,
            progressVisible: typeof props['progress-visible'] === 'boolean'
                ? props['progress-visible']
                : prev.progressVisible,
        };

        if (next.count === prev.count && next.visible === prev.visible &&
            next.urgent === prev.urgent && next.progress === prev.progress &&
            next.progressVisible === prev.progressVisible)
            return;

        if (!next.visible && !next.urgent && next.count === 0 && !next.progressVisible)
            this._unityStates.delete(appId);
        else
            this._unityStates.set(appId, next);

        this._onChanged(appId, this.getState(appId));
    }

    destroy() {
        this._destroyed = true;
        this._releaseUnityName();
        if (this._subId) {
            try {
                Gio.DBus.session.signal_unsubscribe(this._subId);
            } catch {
                // Connection may already be closed during shell shutdown
            }
            this._subId = 0;
        }
        for (const [obj, id] of this._traySignals) {
            try {
                obj.disconnect?.(id);
            } catch {
                // Ignore disconnect errors on shutdown
            }
        }
        this._traySignals = [];
        for (const [src, entry] of this._sourceSignals) {
            for (const id of entry.ids ?? []) {
                try {
                    src.disconnect?.(id);
                } catch {
                    // Ignore disconnect errors on shutdown
                }
            }
        }
        this._sourceSignals.clear();
        this._unityStates.clear();
        this._trayStates.clear();
    }
}
