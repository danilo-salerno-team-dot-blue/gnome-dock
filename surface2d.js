// SPDX-License-Identifier: GPL-3.0-or-later

import Cairo from 'cairo';

let cachedNoisePattern = null;

/**
 * Lazily build and cache a tiny deterministic monochrome frosted-glass grain tile
 * (zero allocations after first call, removes 8-bit gradient banding on HiDPI).
 */
export function getNoisePattern() {
    if (cachedNoisePattern)
        return cachedNoisePattern;
    const sz = 96;
    const buf = new Uint8Array(sz * sz * 4);
    let seed = 0x51f15e;
    for (let i = 0; i < sz * sz; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 0xff;
        const lum = v > 128 ? 255 : 0;
        const a = Math.round(Math.abs(v - 128) * 0.14); // ultra-subtle matte grain
        const o = i * 4;
        buf[o] = lum;
        buf[o + 1] = lum;
        buf[o + 2] = lum;
        buf[o + 3] = a;
    }
    const sf = Cairo.ImageSurface.createFromData(buf, Cairo.Format.ARGB32, sz, sz, sz * 4);
    const pat = new Cairo.SurfacePattern(sf);
    pat.setExtend(Cairo.Extend.REPEAT);
    cachedNoisePattern = pat;
    return pat;
}

/**
 * Draw an continuous squircle rounded rectangle (superellipse-inspired
 * cubic Beziers with smoother shoulder transition than circular CSS border-radius).
 */
export function squirclePath(cr, x, y, w, h, r) {
    const crMax = Math.min(w, h) / 2;
    const rad = Math.max(0, Math.min(r, crMax));
    if (rad <= 0.5) {
        cr.rectangle(x, y, w, h);
        return;
    }
    const k = 0.64; // continuous curvature shoulder (vs circular 0.5523)
    const ext = Math.min(crMax, rad * 1.18);
    const cp = ext * (1 - k);

    cr.newPath();
    cr.moveTo(x + ext, y);
    cr.lineTo(x + w - ext, y);
    cr.curveTo(x + w - cp, y, x + w, y + cp, x + w, y + ext);
    cr.lineTo(x + w, y + h - ext);
    cr.curveTo(x + w, y + h - cp, x + w - cp, y + h, x + w - ext, y + h);
    cr.lineTo(x + ext, y + h);
    cr.curveTo(x + cp, y + h, x, y + h - cp, x, y + h - ext);
    cr.lineTo(x, y + ext);
    cr.curveTo(x, y + cp, x + cp, y, x + ext, y);
    cr.closePath();
}

function getPalette(style, alpha, accentRgb) {
    const acc = accentRgb ?? [0.21, 0.52, 0.89];
    switch (style) {
    case 'liquid-dark':
        return {
            top: [0.11, 0.11, 0.16, alpha * 0.56],
            bot: [0.06, 0.06, 0.10, alpha * 0.66],
            sheen: 0.12,
            outer: [0.0, 0.0, 0.0, 0.42],
            fresnelTop: [1.0, 1.0, 1.0, 0.30],
            fresnelMid: [1.0, 1.0, 1.0, 0.14],
            fresnelBot: [1.0, 1.0, 1.0, 0.18],
        };
    case 'liquid-light':
        return {
            top: [0.95, 0.96, 0.99, alpha * 0.42],
            bot: [0.85, 0.88, 0.93, alpha * 0.52],
            sheen: 0.28,
            outer: [0.18, 0.22, 0.28, 0.22],
            fresnelTop: [1.0, 1.0, 1.0, 0.82],
            fresnelMid: [1.0, 1.0, 1.0, 0.46],
            fresnelBot: [1.0, 1.0, 1.0, 0.56],
        };
    case 'neutral-dark':
        return {
            top: [0.16, 0.17, 0.19, alpha * 0.88],
            bot: [0.11, 0.12, 0.14, alpha * 0.92],
            sheen: 0.03,
            outer: [0.0, 0.0, 0.0, 0.48],
            fresnelTop: [1.0, 1.0, 1.0, 0.14],
            fresnelMid: [1.0, 1.0, 1.0, 0.07],
            fresnelBot: [1.0, 1.0, 1.0, 0.06],
        };
    case 'neutral-light':
        return {
            top: [0.95, 0.96, 0.98, alpha * 0.92],
            bot: [0.89, 0.90, 0.93, alpha * 0.95],
            sheen: 0.06,
            outer: [0.10, 0.12, 0.16, 0.18],
            fresnelTop: [1.0, 1.0, 1.0, 0.74],
            fresnelMid: [1.0, 1.0, 1.0, 0.30],
            fresnelBot: [0.0, 0.0, 0.0, 0.06],
        };
    case 'slate-dark':
        return {
            top: [0.18, 0.19, 0.22, alpha * 0.76],
            bot: [0.11, 0.12, 0.14, alpha * 0.86],
            sheen: 0.09,
            outer: [0.0, 0.0, 0.0, 0.58],
            fresnelTop: [1.0, 1.0, 1.0, 0.26],
            fresnelMid: [1.0, 1.0, 1.0, 0.10],
            fresnelBot: [1.0, 1.0, 1.0, 0.18],
        };
    case 'slate-light':
        return {
            top: [0.96, 0.97, 0.98, alpha * 0.74],
            bot: [0.88, 0.90, 0.92, alpha * 0.84],
            sheen: 0.22,
            outer: [0.0, 0.0, 0.0, 0.28],
            fresnelTop: [1.0, 1.0, 1.0, 0.82],
            fresnelMid: [1.0, 1.0, 1.0, 0.28],
            fresnelBot: [1.0, 1.0, 1.0, 0.52],
        };
    case 'sharp-dark':
        return {
            top: [0.14, 0.14, 0.16, alpha * 0.94],
            bot: [0.12, 0.12, 0.14, alpha * 0.96],
            sheen: 0.04,
            outer: [acc[0], acc[1], acc[2], 0.55],
            fresnelTop: [1.0, 1.0, 1.0, 0.10],
            fresnelMid: [1.0, 1.0, 1.0, 0.05],
            fresnelBot: [1.0, 1.0, 1.0, 0.06],
        };
    case 'sharp-light':
        return {
            top: [0.93, 0.93, 0.95, alpha * 0.94],
            bot: [0.90, 0.90, 0.92, alpha * 0.96],
            sheen: 0.08,
            outer: [acc[0], acc[1], acc[2], 0.48],
            fresnelTop: [1.0, 1.0, 1.0, 0.55],
            fresnelMid: [1.0, 1.0, 1.0, 0.22],
            fresnelBot: [1.0, 1.0, 1.0, 0.25],
        };
    case 'acrylic-dark':
        return {
            top: [0.15, 0.16, 0.19, alpha * 0.78],
            bot: [0.10, 0.11, 0.14, alpha * 0.88],
            sheen: 0.07,
            outer: [0.0, 0.0, 0.0, 0.46],
            fresnelTop: [1.0, 1.0, 1.0, 0.18],
            fresnelMid: [1.0, 1.0, 1.0, 0.08],
            fresnelBot: [1.0, 1.0, 1.0, 0.10],
        };
    case 'acrylic-light':
        return {
            top: [0.96, 0.97, 0.98, alpha * 0.80],
            bot: [0.90, 0.91, 0.94, alpha * 0.88],
            sheen: 0.16,
            outer: [0.0, 0.0, 0.0, 0.16],
            fresnelTop: [1.0, 1.0, 1.0, 0.72],
            fresnelMid: [1.0, 1.0, 1.0, 0.34],
            fresnelBot: [1.0, 1.0, 1.0, 0.40],
        };
    case 'frosted':
        return {
            top: [0.24, 0.25, 0.29, alpha * 0.64],
            bot: [0.15, 0.16, 0.20, alpha * 0.78],
            sheen: 0.13,
            outer: [0.0, 0.0, 0.0, 0.38],
            fresnelTop: [1.0, 1.0, 1.0, 0.30],
            fresnelMid: [1.0, 1.0, 1.0, 0.14],
            fresnelBot: [1.0, 1.0, 1.0, 0.18],
        };
    case 'frosted-light':
        return {
            top: [0.95, 0.96, 0.98, alpha * 0.74],
            bot: [0.87, 0.89, 0.92, alpha * 0.84],
            sheen: 0.22,
            outer: [0.14, 0.16, 0.21, 0.20],
            fresnelTop: [1.0, 1.0, 1.0, 0.84],
            fresnelMid: [1.0, 1.0, 1.0, 0.44],
            fresnelBot: [1.0, 1.0, 1.0, 0.54],
        };
    case 'classic-light':
        return {
            top: [0.95, 0.96, 0.97, alpha * 0.92],
            bot: [0.89, 0.90, 0.92, alpha * 0.95],
            sheen: 0.09,
            outer: [0.12, 0.14, 0.18, 0.18],
            fresnelTop: [1.0, 1.0, 1.0, 0.78],
            fresnelMid: [1.0, 1.0, 1.0, 0.32],
            fresnelBot: [1.0, 1.0, 1.0, 0.36],
        };
    default: // classic (Classic Dark)
        return {
            top: [0.21, 0.22, 0.25, alpha * 0.92],
            bot: [0.16, 0.17, 0.20, alpha * 0.95],
            sheen: 0.06,
            outer: [0.0, 0.0, 0.0, 0.44],
            fresnelTop: [1.0, 1.0, 1.0, 0.18],
            fresnelMid: [1.0, 1.0, 1.0, 0.09],
            fresnelBot: [1.0, 1.0, 1.0, 0.08],
        };
    }
}

export function drawSurface2D(cr, w, h, alpha, scale, opts) {
    const {style, borderRadius, extendPanel, accentRgb, highContrast} = opts;
    if (w < 4 || h < 4 || style.startsWith('minimal') || style.startsWith('shelf-'))
        return;

    const pal = getPalette(style, Math.max(0.15, Math.min(1, alpha)), accentRgb);
    const pad = Math.max(0.5, scale * 0.5);
    const r = extendPanel ? 0 : borderRadius * scale;

    // 1. Multi-stop optical base fill inside continuous squircle
    cr.save();
    squirclePath(cr, pad, pad, w - pad * 2, h - pad * 2, r);
    cr.clipPreserve();

    const fill = new Cairo.LinearGradient(0, pad, 0, h - pad);
    fill.addColorStopRGBA(0, pal.top[0], pal.top[1], pal.top[2], pal.top[3]);
    fill.addColorStopRGBA(1, pal.bot[0], pal.bot[1], pal.bot[2], pal.bot[3]);
    cr.setSource(fill);
    cr.fillPreserve();

    // 2. Curved top-lip glass specular sheen
    if (pal.sheen > 0.01) {
        const sheenH = Math.max(8, h * 0.42);
        const sheenGrad = new Cairo.LinearGradient(0, pad, 0, pad + sheenH);
        sheenGrad.addColorStopRGBA(1, 1, 1, 1, 0);
        sheenGrad.addColorStopRGBA(0, 1, 1, 1, pal.sheen);
        cr.setSource(sheenGrad);
        cr.rectangle(pad, pad, w - pad * 2, sheenH);
        cr.fill();
    }

    // 2b. Ultra-subtle frosted micro-noise grain (eliminates 8-bit gradient banding on HiDPI)
    const isGlassLike = style.startsWith('liquid') || style.startsWith('frosted') ||
        style.startsWith('slate') || style.startsWith('acrylic');
    if (isGlassLike && !highContrast) {
        try {
            cr.setSource(getNoisePattern());
            cr.paintWithAlpha(style.endsWith('-light') ? 0.36 : 0.48);
        } catch {
            // Safely skip grain if ImageSurface.createFromData is unavailable
        }
    }
    cr.restore();

    // 3. Outer crisp hairline border (strengthened cleanly in GNOME High Contrast mode)
    const isLight = style.endsWith('-light');
    const lineW = highContrast ? Math.max(1.5, scale * 1.5) : Math.max(0.8, scale * 0.8);
    cr.setLineWidth(lineW);
    squirclePath(cr, pad, pad, w - pad * 2, h - pad * 2, r);
    if (highContrast) {
        const c = isLight ? 0.0 : 1.0;
        cr.setSourceRGBA(c, c, c, 0.88);
    } else {
        cr.setSourceRGBA(pal.outer[0], pal.outer[1], pal.outer[2], pal.outer[3]);
    }
    cr.stroke();

    // 4. Inner multi-stop Fresnel specular rim
    const inset = pad + lineW;
    const innerR = Math.max(0, r - lineW);
    squirclePath(cr, inset, inset, w - inset * 2, h - inset * 2, innerR);
    const rim = new Cairo.LinearGradient(0, inset, 0, h - inset);
    rim.addColorStopRGBA(0.0, pal.fresnelTop[0], pal.fresnelTop[1], pal.fresnelTop[2], pal.fresnelTop[3]);
    rim.addColorStopRGBA(0.45, pal.fresnelMid[0], pal.fresnelMid[1], pal.fresnelMid[2], pal.fresnelMid[3]);
    rim.addColorStopRGBA(1.0, pal.fresnelBot[0], pal.fresnelBot[1], pal.fresnelBot[2], pal.fresnelBot[3]);
    cr.setSource(rim);
    cr.setLineWidth(Math.max(0.8, scale * 0.75));
    cr.stroke();

    // 5. Subtle lower depth lip grounding the 2D bar without adding heavy chrome
    if (!highContrast && h > 16 * scale) {
        const lipH = Math.max(1, Math.round(scale * 1.1));
        cr.save();
        squirclePath(cr, pad, pad, w - pad * 2, h - pad * 2, r);
        cr.clip();
        cr.setSourceRGBA(0, 0, 0, isLight ? 0.08 : 0.22);
        cr.rectangle(pad, h - pad - lipH, w - pad * 2, lipH);
        cr.fill();
        cr.restore();
    }
}
