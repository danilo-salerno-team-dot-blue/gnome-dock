// Copyright (C) 2026-2027 Danilo Salerno
// SPDX-License-Identifier: GPL-3.0-or-later


import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

const TRASH_URI = 'trash:///';
const REFRESH_DEBOUNCE_MS = 250;

/**
 * Watches the user's Trash URI and reports whether it currently holds items.
 * Also provides safe open and empty helpers using Nautilus / GIO.
 */
export class TrashMonitor {
    constructor(onChanged) {
        this._onChanged = onChanged;
        this._isEmpty = true;
        this._destroyed = false;
        this._debounceId = 0;
        this._refreshSeq = 0;
        this._cancellable = new Gio.Cancellable();
        this._file = Gio.File.new_for_uri(TRASH_URI);
        this._monitor = null;
        this._monitorSignalId = 0;

        try {
            this._monitor = this._file.monitor_directory(Gio.FileMonitorFlags.NONE, null);
            this._monitorSignalId = this._monitor.connect('changed', () => {
                this._scheduleRefresh();
            });
        } catch {
            // Trash monitoring may be unavailable in restricted sessions
        }

        this.refresh();
    }

    get isEmpty() {
        return this._isEmpty;
    }

    get iconName() {
        return this._isEmpty ? 'user-trash' : 'user-trash-full';
    }

    _scheduleRefresh() {
        if (this._destroyed || this._debounceId)
            return;

        this._debounceId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            REFRESH_DEBOUNCE_MS,
            () => {
                this._debounceId = 0;
                this.refresh();
                return GLib.SOURCE_REMOVE;
            }
        );
    }

    refresh() {
        if (this._destroyed)
            return;

        const seq = ++this._refreshSeq;

        this._file.enumerate_children_async(
            Gio.FILE_ATTRIBUTE_STANDARD_NAME,
            Gio.FileQueryInfoFlags.NONE,
            GLib.PRIORITY_LOW,
            this._cancellable,
            (file, res) => {
                if (this._destroyed || seq !== this._refreshSeq)
                    return;

                let enumerator;
                try {
                    enumerator = file.enumerate_children_finish(res);
                } catch {
                    return;
                }

                enumerator.next_files_async(
                    1,
                    GLib.PRIORITY_LOW,
                    this._cancellable,
                    (enumObj, filesRes) => {
                        let isEmpty = this._isEmpty;
                        try {
                            const files = enumObj.next_files_finish(filesRes);
                            isEmpty = files.length === 0;
                        } catch {
                            // Leave previous state intact if enumeration fails
                        } finally {
                            enumObj.close_async(GLib.PRIORITY_LOW, null, (c, closeRes) => {
                                try {
                                    c.close_finish(closeRes);
                                } catch {
                                    // Ignore close failures during cancellation/shutdown
                                }
                            });
                        }

                        if (!this._destroyed && seq === this._refreshSeq && isEmpty !== this._isEmpty) {
                            this._isEmpty = isEmpty;
                            this._onChanged(this._isEmpty);
                        }
                    }
                );
            }
        );
    }

    open() {
        try {
            Gio.AppInfo.launch_default_for_uri(TRASH_URI, null);
        } catch {
            // Fallback silently if no handler is registered
        }
    }

    empty() {
        // Use Nautilus D-Bus confirmation dialog when available so emptying
        // the trash always prompts the user safely.
        Gio.DBus.session.call(
            'org.gnome.Nautilus',
            '/org/gnome/Nautilus/FileOperations2',
            'org.gnome.Nautilus.FileOperations2',
            'EmptyTrash',
            new GLib.Variant('(ba{sv})', [true, {}]),
            null,
            Gio.DBusCallFlags.NONE,
            -1,
            this._cancellable,
            (conn, res) => {
                if (this._destroyed)
                    return;

                try {
                    conn.call_finish(res);
                } catch (e) {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        this.open();
                }
            }
        );
    }

    destroy() {
        this._destroyed = true;
        this._cancellable?.cancel();

        if (this._debounceId) {
            GLib.source_remove(this._debounceId);
            this._debounceId = 0;
        }

        if (this._monitor) {
            if (this._monitorSignalId) {
                this._monitor.disconnect(this._monitorSignalId);
                this._monitorSignalId = 0;
            }
            this._monitor.cancel();
            this._monitor = null;
        }
    }
}
