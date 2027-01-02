// SPDX-License-Identifier: GPL-3.0-or-later

import Gio from 'gi://Gio';

/**
 * Watches mounted removable drives/volumes via Gio.VolumeMonitor without
 * blocking the main loop. Provides async open and eject/unmount helpers.
 */
export class MountMonitor {
    constructor(onChanged) {
        this._onChanged = onChanged;
        this._destroyed = false;
        this._monitor = Gio.VolumeMonitor.get();
        this._signals = [];

        for (const sig of ['mount-added', 'mount-removed', 'mount-changed']) {
            this._signals.push(
                this._monitor.connect(sig, () => {
                    if (!this._destroyed)
                        this._onChanged(this.getMounts());
                })
            );
        }
    }

    getMounts() {
        const mounts = this._monitor.get_mounts() ?? [];
        const result = [];
        for (const mount of mounts) {
            if (mount.is_shadowed?.())
                continue;
            const drive = mount.get_drive?.();
            const isRemovable = Boolean(
                drive?.is_removable?.() ||
                drive?.is_media_removable?.() ||
                mount.can_eject?.()
            );
            if (!isRemovable)
                continue;
            result.push(mount);
        }
        return result;
    }

    open(mount) {
        const root = mount.get_default_location?.() ?? mount.get_root?.();
        if (!root)
            return;
        try {
            Gio.AppInfo.launch_default_for_uri_async(root.get_uri(), null, null, null);
        } catch {
            // Ignore launch failures if file manager is unavailable
        }
    }

    ejectOrUnmount(mount) {
        const flags = Gio.MountUnmountFlags.NONE;
        if (mount.can_eject?.()) {
            mount.eject_with_operation(flags, null, null, (m, res) => {
                try {
                    m.eject_with_operation_finish(res);
                } catch {
                    // User cancelled or device busy
                }
            });
        } else if (mount.can_unmount?.()) {
            mount.unmount_with_operation(flags, null, null, (m, res) => {
                try {
                    m.unmount_with_operation_finish(res);
                } catch {
                    // User cancelled or device busy
                }
            });
        }
    }

    destroy() {
        this._destroyed = true;
        for (const id of this._signals) {
            try {
                this._monitor.disconnect(id);
            } catch {
                // Monitor already disposed
            }
        }
        this._signals.length = 0;
        this._monitor = null;
    }
}
