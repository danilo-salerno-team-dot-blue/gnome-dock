// SPDX-License-Identifier: GPL-3.0-or-later

import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const TOOLTIP_OFFSET = 10;

export class DockTooltip {
    constructor(getContext) {
        this._getContext = getContext;
        this._anchor = null;
        this._size = null;

        this._box = new St.BoxLayout({
            style_class: 'gd-tooltip-box',
            visible: false,
            reactive: false,
        });
        this._label = new St.Label({
            style_class: 'gd-tooltip',
            text: '',
        });
        this._box.add_child(this._label);
        Main.layoutManager.uiGroup.add_child(this._box);
    }

    get visible() {
        return Boolean(this._box?.visible);
    }

    get anchor() {
        return this._anchor;
    }

    get hasSize() {
        return Boolean(this._size);
    }

    show(anchor, text) {
        const ctx = this._getContext();
        if (!text || ctx.hidden || ctx.destroyed || !this._box)
            return;

        this._anchor = anchor;
        this._label.set_text(text);
        this._box.show();
        const [, tw] = this._box.get_preferred_width(-1);
        const [, th] = this._box.get_preferred_height(-1);
        this._size = {w: tw, h: th};
        this.position(anchor);
    }

    positionFromRest(entry, st) {
        const ctx = this._getContext();
        if (!this._box || !this._size || ctx.hidden || ctx.destroyed)
            return;

        const aw = entry.w * st.scale;
        const ah = entry.h * st.scale;
        let ax;
        let ay;
        if (ctx.position === 'left') {
            ax = entry.x + st.tx;
            ay = entry.y + (entry.h - ah) * 0.5 + st.ty;
        } else if (ctx.position === 'right') {
            ax = entry.x + entry.w - aw + st.tx;
            ay = entry.y + (entry.h - ah) * 0.5 + st.ty;
        } else {
            ax = entry.x + (entry.w - aw) * 0.5 + st.tx;
            ay = entry.y + entry.h - ah + st.ty;
        }
        this._placeAt(ax, ay, aw, ah, this._size.w, this._size.h, ctx);
    }

    position(anchor) {
        const ctx = this._getContext();
        if (!anchor || !this._box || ctx.hidden || ctx.destroyed)
            return;

        const [ax, ay] = anchor.get_transformed_position();
        const [aw, ah] = anchor.get_transformed_size();
        if (!this._size) {
            const [, tw] = this._box.get_preferred_width(-1);
            const [, th] = this._box.get_preferred_height(-1);
            this._size = {w: tw, h: th};
        }
        this._placeAt(ax, ay, aw, ah, this._size.w, this._size.h, ctx);
    }

    _placeAt(ax, ay, aw, ah, tw, th, ctx) {
        const scale = ctx.scale;
        const offset = Math.round(TOOLTIP_OFFSET * scale);
        const pad = Math.round(6 * scale);
        const m = ctx.monitor;

        let x = ax;
        let y = ay;

        if (ctx.position === 'left') {
            x = ax + aw + offset;
            y = ay + (ah - th) / 2;
        } else if (ctx.position === 'right') {
            x = ax - tw - offset;
            y = ay + (ah - th) / 2;
        } else {
            x = ax + (aw - tw) / 2;
            y = ay - th - offset;
        }

        // Clamp inside the monitor so edge icons never clip tooltips off-screen
        x = Math.max(m.x + pad, Math.min(x, m.x + m.width - tw - pad));
        y = Math.max(m.y + pad, Math.min(y, m.y + m.height - th - pad));

        this._box.set_position(Math.round(x), Math.round(y));
    }

    hide() {
        this._anchor = null;
        this._size = null;
        this._box?.hide();
    }

    setHighContrast(enabled) {
        if (!this._box)
            return;
        if (enabled)
            this._box.add_style_class_name('gd-high-contrast');
        else
            this._box.remove_style_class_name('gd-high-contrast');
    }

    destroy() {
        this._anchor = null;
        this._size = null;
        if (this._box) {
            Main.layoutManager.uiGroup.remove_child(this._box);
            this._box.destroy();
            this._box = null;
        }
        this._label = null;
    }
}
