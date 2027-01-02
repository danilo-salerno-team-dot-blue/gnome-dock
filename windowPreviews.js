// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const THUMB_W = 168;
const THUMB_H = 104;

/**
 * Lightweight Adwaita-style popup menu displaying live Clutter.Clone
 * thumbnails for an app with multiple open windows.
 */
export function showWindowPreviewMenu({sourceActor, side, windows, onClosed, menuManager}) {
    const menu = new PopupMenu.PopupMenu(sourceActor, 0.5, side);
    menu.actor.add_style_class_name('gd-popup-menu');
    menu.actor.add_style_class_name('gd-preview-menu');

    const row = new St.BoxLayout({
        style_class: 'gd-preview-row',
        vertical: false,
    });

    for (const win of windows) {
        const card = new St.BoxLayout({
            style_class: 'gd-preview-card',
            vertical: true,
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
        if (winActor) {
            const [aw, ah] = winActor.get_size();
            const scale = (aw > 0 && ah > 0)
                ? Math.min(THUMB_W / aw, THUMB_H / ah)
                : 1;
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
            vertical: false,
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
    menuManager.addMenu(menu);

    menu.connect('open-state-changed', (_m, isOpen) => {
        if (!isOpen) {
            onClosed?.();
            menuManager.removeMenu(menu);
            Main.uiGroup.remove_child(menu.actor);
            menu.destroy();
        }
    });

    menu.open(true);
    return menu;
}
