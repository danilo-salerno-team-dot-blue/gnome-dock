import Cairo from 'cairo';
import {squirclePath} from './surface2d.js';

/**
 * Render a crisp native GNOME / Adwaita-styled Show Applications squircle icon
 * (translucent subtle bevel + clean 3x3 rounded dot grid honoring active accentRgb).
 */
export function drawLaunchpadIcon(cr, w, h, opts = {}) {
    const isLight = Boolean(opts.isLight);
    const active = Boolean(opts.active);
    const acc = opts.accentRgb ?? [0.21, 0.52, 0.89];
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const pad = size * 0.06;
    const body = size - pad * 2;
    const ox = (w - body) / 2;
    const oy = (h - body) / 2;
    const rad = body * 0.25;

    // Soft outer contact shadow (and subtle accent ring when App Grid is open)
    cr.save();
    if (active) {
        squirclePath(cr, ox - size * 0.03, oy - size * 0.03, body + size * 0.06, body + size * 0.06, rad + size * 0.03);
        cr.setSourceRGBA(acc[0], acc[1], acc[2], 0.42);
        cr.fill();
    }
    squirclePath(cr, ox, oy + size * 0.02, body, body, rad);
    cr.setSourceRGBA(0, 0, 0, isLight ? 0.14 : 0.30);
    cr.fill();
    cr.restore();

    // Adwaita squircle tile body (dark slate on dark docks, light frosted neutral on light docks)
    cr.save();
    squirclePath(cr, ox, oy, body, body, rad);
    const bg = new Cairo.LinearGradient(ox, oy, ox, oy + body);
    if (active) {
        bg.addColorStopRGBA(0, acc[0] * 0.92 + 0.08, acc[1] * 0.92 + 0.08, acc[2] * 0.92 + 0.08, 0.96);
        bg.addColorStopRGBA(1, acc[0] * 0.78, acc[1] * 0.78, acc[2] * 0.78, 0.96);
    } else if (isLight) {
        bg.addColorStopRGBA(0, 1.00, 1.00, 1.00, 0.90);
        bg.addColorStopRGBA(1, 0.89, 0.90, 0.92, 0.92);
    } else {
        bg.addColorStopRGBA(0, 0.30, 0.30, 0.33, 0.92);
        bg.addColorStopRGBA(1, 0.21, 0.21, 0.24, 0.94);
    }
    cr.setSource(bg);
    cr.fillPreserve();

    // Crisp Adwaita 1px subtle bevel border
    cr.setLineWidth(Math.max(1.0, size * 0.024));
    const rim = new Cairo.LinearGradient(ox, oy, ox, oy + body);
    if (active) {
        rim.addColorStopRGBA(0, 1, 1, 1, 0.45);
        rim.addColorStopRGBA(1, 1, 1, 1, 0.18);
    } else if (isLight) {
        rim.addColorStopRGBA(0, 1, 1, 1, 0.82);
        rim.addColorStopRGBA(1, 0, 0, 0, 0.14);
    } else {
        rim.addColorStopRGBA(0, 1, 1, 1, 0.26);
        rim.addColorStopRGBA(1, 1, 1, 1, 0.08);
    }
    cr.setSource(rim);
    cr.stroke();
    cr.restore();

    // Native GNOME 3x3 rounded dot grid (matches view-app-grid-symbolic cleanly at HiDPI)
    const gridSpan = body * 0.54;
    const dotR = body * 0.072;
    const startX = ox + (body - gridSpan) / 2;
    const startY = oy + (body - gridSpan) / 2;
    const step = gridSpan / 2;
    const dotColor = active
        ? [1, 1, 1, 0.98]
        : isLight
            ? [0.18, 0.19, 0.22, 0.88]
            : [0.95, 0.95, 0.97, 0.92];

    cr.setSourceRGBA(dotColor[0], dotColor[1], dotColor[2], dotColor[3]);
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            cr.arc(startX + col * step, startY + row * step, dotR, 0, Math.PI * 2);
            cr.fill();
        }
    }
}

/**
 * Render a clean modern Adwaita-styled cylindrical Trash icon
 * (matte cool slate/silver palette, crisp bevel rim, folded notes when non-empty).
 */
export function drawTrashIcon(cr, w, h, opts = {}) {
    const isEmpty = opts.isEmpty !== false;
    const isLight = Boolean(opts.isLight);
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const cx = w / 2;
    const topY = h * 0.20;
    const botY = h * 0.89;
    const topRx = size * 0.32;
    const botRx = size * 0.255;
    const rimRy = size * 0.062;

    // Ground contact shadow
    cr.save();
    cr.translate(cx, botY + size * 0.025);
    cr.scale(botRx * 1.02, size * 0.038);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    cr.setSourceRGBA(0, 0, 0, isLight ? 0.16 : 0.32);
    cr.fill();

    // Inner bin opening cavity
    cr.save();
    cr.translate(cx, topY);
    cr.scale(topRx * 0.92, rimRy * 0.92);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    const cav = new Cairo.LinearGradient(cx, topY - rimRy, cx, topY + rimRy);
    cav.addColorStopRGBA(0, 0.14, 0.15, 0.17, 0.94);
    cav.addColorStopRGBA(1, 0.38, 0.40, 0.44, 0.88);
    cr.setSource(cav);
    cr.fill();

    // Crisp folded paper notes peeking cleanly out when non-empty
    if (!isEmpty) {
        const sheets = [
            {dx: -0.11, dy: -0.02, w: 0.20, h: 0.16, rot: -0.22, c: [0.95, 0.96, 0.97]},
            {dx: 0.11, dy: -0.01, w: 0.19, h: 0.15, rot: 0.26, c: [0.87, 0.89, 0.92]},
            {dx: 0.00, dy: -0.05, w: 0.22, h: 0.17, rot: 0.04, c: [1.00, 1.00, 1.00]},
        ];
        for (const s of sheets) {
            cr.save();
            cr.translate(cx + s.dx * size, topY + s.dy * size);
            cr.rotate(s.rot);
            squirclePath(cr, (-s.w * size) / 2, (-s.h * size) / 2, s.w * size, s.h * size, size * 0.025);
            cr.setSourceRGBA(s.c[0], s.c[1], s.c[2], 1.0);
            cr.fillPreserve();
            cr.setSourceRGBA(0, 0, 0, 0.10);
            cr.setLineWidth(Math.max(0.6, size * 0.012));
            cr.stroke();
            cr.restore();
        }
    }

    // Tapered Adwaita matte slate-silver cylinder body
    const bodyPath = () => {
        cr.newPath();
        cr.moveTo(cx - topRx, topY);
        cr.lineTo(cx - botRx, botY);
        cr.curveTo(cx - botRx * 0.65, botY + rimRy * 0.85, cx + botRx * 0.65, botY + rimRy * 0.85, cx + botRx, botY);
        cr.lineTo(cx + topRx, topY);
        cr.curveTo(cx + topRx * 0.65, topY + rimRy * 1.1, cx - topRx * 0.65, topY + rimRy * 1.1, cx - topRx, topY);
        cr.closePath();
    };

    cr.save();
    bodyPath();
    const cyl = new Cairo.LinearGradient(cx - topRx, topY, cx + topRx, topY);
    if (isLight) {
        cyl.addColorStopRGBA(0.00, 0.72, 0.74, 0.78, 0.96);
        cyl.addColorStopRGBA(0.32, 0.89, 0.90, 0.93, 0.98);
        cyl.addColorStopRGBA(0.68, 0.68, 0.71, 0.75, 0.96);
        cyl.addColorStopRGBA(1.00, 0.56, 0.58, 0.63, 0.97);
    } else {
        cyl.addColorStopRGBA(0.00, 0.58, 0.60, 0.65, 0.95);
        cyl.addColorStopRGBA(0.32, 0.80, 0.82, 0.86, 0.97);
        cyl.addColorStopRGBA(0.68, 0.52, 0.54, 0.59, 0.95);
        cyl.addColorStopRGBA(1.00, 0.37, 0.39, 0.43, 0.96);
    }
    cr.setSource(cyl);
    cr.fillPreserve();

    // Clean vertical Adwaita recess stripes
    cr.clip();
    cr.setLineWidth(Math.max(1.0, size * 0.022));
    for (let i = -2; i <= 2; i++) {
        const f = i / 3.4;
        cr.moveTo(cx + topRx * f, topY + rimRy * 0.9);
        cr.lineTo(cx + botRx * f, botY + rimRy * 0.1);
        cr.setSourceRGBA(0, 0, 0, 0.14);
        cr.stroke();
    }
    cr.restore();

    // Crisp outer rim stroke & matte top collar
    bodyPath();
    cr.setLineWidth(Math.max(0.8, size * 0.018));
    cr.setSourceRGBA(1, 1, 1, isLight ? 0.55 : 0.28);
    cr.stroke();

    cr.save();
    cr.translate(cx, topY);
    cr.scale(topRx, rimRy);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    cr.setLineWidth(Math.max(1.2, size * 0.032));
    cr.setSourceRGBA(isLight ? 0.94 : 0.84, isLight ? 0.95 : 0.86, isLight ? 0.97 : 0.89, 0.90);
    cr.stroke();
}
