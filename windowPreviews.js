// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const THUMB_W = 168;
const THUMB_H = 104;

const pendingDestroys = new Map();

/**
 * Cancel pending deferred preview destruction idle callbacks and destroy their menus immediately.
 */
export function flushPendingPreviewDestroys() {
    for (const [id, destroyMenu] of pendingDestroys) {
        try {
            GLib.source_remove(id);
        } catch {
            // Source may already be removed
        }
        destroyMenu();
    }
    pendingDestroys.clear();
}

/**
 * Lightweight Adwaita-style popup menu displaying live Clutter.Clone
 * thumbnails for an app's open windows (click mode or non-grabbing hover mode).
 */
export function showWindowPreviewMenu({
    sourceActor,
    side,
    windows,
    onClosed,
    menuManager,
    hoverMode = false,
    onHoverChange = null,
}) {
    const menu = new PopupMenu.PopupMenu(sourceActor, 0.5, side);
    menu.actor.add_style_class_name('gd-popup-menu');
    menu.actor.add_style_class_name('gd-preview-menu');

    let hoverSigId = 0;
    if (hoverMode) {
        menu.actor.reactive = true;
        menu.actor.track_hover = true;
        if (onHoverChange)
            hoverSigId = menu.actor.connect('notify::hover', () => onHoverChange(menu.actor.hover));
    }

    const row = new St.BoxLayout({
        style_class: 'gd-preview-row',
        orientation: Clutter.Orientation.HORIZONTAL,
    });

    for (const win of windows) {
        const card = new St.BoxLayout({
            style_class: 'gd-preview-card',
            orientation: Clutter.Orientation.VERTICAL,
            x_align: Clutter.ActorAlign.CENTER,
        });

        const thumbBtn = new St.Button({
            style_class: 'gd-preview-thumb-btn',
            reactive: true,
            can_focus: true,
            track_hover: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        const frame = new St.Widget({
            style_class: 'gd-preview-frame',
            layout_manager: new Clutter.BinLayout(),
            width: THUMB_W,
            height: THUMB_H,
            clip_to_allocation: true,
        });

        const winActor = win.get_compositor_private?.();
        const [aw, ah] = winActor ? winActor.get_size() : [0, 0];
        if (winActor && aw > 0 && ah > 0) {
            const scale = Math.min(THUMB_W / aw, THUMB_H / ah);
            const clone = new Clutter.Clone({
                source: winActor,
                width: Math.max(1, Math.round(aw * scale)),
                height: Math.max(1, Math.round(ah * scale)),
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
                reactive: false,
            });
            frame.add_child(clone);
        } else {
            frame.add_child(new St.Icon({
                icon_name: 'window-new-symbolic',
                icon_size: 32,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            }));
        }

        thumbBtn.set_child(frame);
        thumbBtn.connect('clicked', () => {
            menu.close();
            if (Main.overview.visible)
                Main.overview.hide();
            Main.activateWindow(win);
        });

        const header = new St.BoxLayout({
            style_class: 'gd-preview-header',
            orientation: Clutter.Orientation.HORIZONTAL,
            x_expand: true,
        });
        const title = new St.Label({
            style_class: 'gd-preview-title',
            text: win.get_title() || win.get_wm_class() || 'Window',
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        title.clutter_text.ellipsize = 3; // Pango.EllipsizeMode.END
        const closeBtn = new St.Button({
            style_class: 'gd-preview-close',
            reactive: true,
            can_focus: true,
            track_hover: true,
            child: new St.Icon({
                icon_name: 'window-close-symbolic',
                icon_size: 12,
            }),
        });
        closeBtn.connect('clicked', () => {
            try {
                win.delete(global.get_current_time());
            } catch {
                // Window may already be closing
            }
            menu.close();
        });

        header.add_child(title);
        header.add_child(closeBtn);
        card.add_child(thumbBtn);
        card.add_child(header);
        row.add_child(card);
    }

    const section = new PopupMenu.PopupBaseMenuItem({
        reactive: false,
        can_focus: false,
        style_class: 'gd-preview-menu-item',
    });
    section.add_child(row);
    menu.addMenuItem(section);

    Main.uiGroup.add_child(menu.actor);
    if (!hoverMode && menuManager)
        menuManager.addMenu(menu);

    let destroyed = false;
    menu.connect('open-state-changed', (_m, isOpen) => {
        if (!isOpen && !destroyed) {
            destroyed = true;
            if (hoverSigId) {
                try {
                    menu.actor.disconnect(hoverSigId);
                } catch {
                    // Actor may already be disposed
                }
                hoverSigId = 0;
            }
            onClosed?.();
            if (!hoverMode && menuManager)
                menuManager.removeMenu(menu);
            // Defer destruction until after PopupMenu/BoxPointer finish closing on-stage
            // to avoid st_widget_get_theme_node warnings on a detached actor.
            const destroyMenu = () => {
                try {
                    menu.destroy();
                } catch {
                    // Menu may already be destroyed on shell shutdown
                }
            };
            const destroyId = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
                pendingDestroys.delete(destroyId);
                destroyMenu();
                return GLib.SOURCE_REMOVE;
            });
            pendingDestroys.set(destroyId, destroyMenu);
        }
    });

    menu.open(true);
    return menu;
}
