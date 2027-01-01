// Copyright (C) 2026-2027 Danilo Salerno
// SPDX-License-Identifier: GPL-3.0-or-later


import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

const OVERLAP_DEBOUNCE_MS = 120;

const IGNORED_WINDOW_TYPES = new Set([
    Meta.WindowType.DESKTOP,
    Meta.WindowType.DOCK,
    Meta.WindowType.SPLASHSCREEN,
]);

/**
 * Monitors windows on a specific monitor and reports whether any visible
 * normal window overlaps the dock's resting rectangle.
 */
export class Intellihide {
    constructor(monitorIndex, getDockRect, onOverlapChanged) {
        this._monitorIndex = monitorIndex;
        this._getDockRect = getDockRect;
        this._onOverlapChanged = onOverlapChanged;
        this._overlapped = false;
        this._destroyed = false;
        this._debounceId = 0;

        this._displaySignals = [];
        this._wmSignals = [];
        this._windowSignals = new Map();

        this._connectSignals();
        this._trackExistingWindows();
        this._scheduleCheck();
    }

    get overlapped() {
        return this._overlapped;
    }

    _connectSignals() {
        const display = global.display;
        const wm = global.window_manager;
        const wsManager = global.workspace_manager;

        this._displaySignals.push(
            [display, display.connect('window-created', (_d, win) => {
                this._trackWindow(win);
                this._scheduleCheck();
            })],
            [display, display.connect('notify::focus-window', () => this._scheduleCheck())],
            [display, display.connect('window-entered-monitor', () => this._scheduleCheck())],
            [display, display.connect('window-left-monitor', () => this._scheduleCheck())],
            [wsManager, wsManager.connect('active-workspace-changed', () => this._scheduleCheck())]
        );

        this._wmSignals.push(
            [wm, wm.connect('size-changed', () => this._scheduleCheck())],
            [wm, wm.connect('minimize', () => this._scheduleCheck())],
            [wm, wm.connect('unminimize', () => this._scheduleCheck())],
            [wm, wm.connect('destroy', (_wm, actor) => {
                const win = actor?.get_meta_window?.();
                if (win)
                    this._untrackWindow(win);
                this._scheduleCheck();
            })]
        );
    }

    _trackExistingWindows() {
        for (const actor of global.get_window_actors()) {
            const win = actor.get_meta_window();
            if (win)
                this._trackWindow(win);
        }
    }

    _trackWindow(win) {
        if (!win || this._windowSignals.has(win))
            return;

        const ids = [
            win.connect('position-changed', () => this._scheduleCheck()),
            win.connect('size-changed', () => this._scheduleCheck()),
            win.connect('notify::minimized', () => this._scheduleCheck()),
            win.connect('notify::fullscreen', () => this._scheduleCheck()),
            win.connect('unmanaged', () => {
                this._untrackWindow(win);
                this._scheduleCheck();
            }),
        ];
        this._windowSignals.set(win, ids);
    }

    _untrackWindow(win) {
        const ids = this._windowSignals.get(win);
        if (!ids)
            return;

        for (const id of ids) {
            try {
                win.disconnect(id);
            } catch {
                // Window may already be finalized
            }
        }
        this._windowSignals.delete(win);
    }

    _scheduleCheck() {
        if (this._destroyed || this._debounceId)
            return;

        this._debounceId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            OVERLAP_DEBOUNCE_MS,
            () => {
                this._debounceId = 0;
                if (!this._destroyed)
                    this._updateOverlap();
                return GLib.SOURCE_REMOVE;
            }
        );
    }

    forceCheck() {
        if (this._destroyed)
            return;

        if (this._debounceId) {
            GLib.source_remove(this._debounceId);
            this._debounceId = 0;
        }
        this._updateOverlap();
    }

    _updateOverlap() {
        if (this._destroyed)
            return;

        const dockRect = this._getDockRect();
        if (!dockRect)
            return;

        const activeWorkspace = global.workspace_manager.get_active_workspace();
        const windows = global.display.get_tab_list(Meta.TabList.NORMAL, activeWorkspace);

        let overlapped = false;
        for (const win of windows) {
            if (!win || win.minimized || win.is_skip_taskbar() || !win.showing_on_its_workspace())
                continue;

            if (IGNORED_WINDOW_TYPES.has(win.get_window_type()))
                continue;

            if (win.get_monitor() !== this._monitorIndex)
                continue;

            if (win.is_fullscreen()) {
                overlapped = true;
                break;
            }

            const rect = win.get_frame_rect();
            if (this._rectsOverlap(rect, dockRect)) {
                overlapped = true;
                break;
            }
        }

        if (overlapped !== this._overlapped) {
            this._overlapped = overlapped;
            this._onOverlapChanged(overlapped);
        }
    }

    _rectsOverlap(a, b) {
        return a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
    }

    destroy() {
        this._destroyed = true;
        if (this._debounceId) {
            GLib.source_remove(this._debounceId);
            this._debounceId = 0;
        }

        for (const [obj, id] of this._displaySignals)
            obj.disconnect(id);
        this._displaySignals = [];

        for (const [obj, id] of this._wmSignals)
            obj.disconnect(id);
        this._wmSignals = [];

        for (const [win, ids] of this._windowSignals) {
            for (const id of ids) {
                try {
                    win.disconnect(id);
                } catch {
                    // Window may already be finalized
                }
            }
        }
        this._windowSignals.clear();
    }
}
