import Cairo from 'cairo';
import {squirclePath} from './surface2d.js';

const LAUNCHPAD_TILES = [
    [[0.22, 0.72, 1.00], [0.06, 0.45, 0.96]], // sky blue
    [[0.36, 0.88, 0.48], [0.10, 0.68, 0.28]], // emerald
    [[1.00, 0.78, 0.24], [0.95, 0.50, 0.08]], // amber
    [[0.98, 0.42, 0.50], [0.85, 0.18, 0.30]], // coral rose
    [[0.66, 0.44, 0.98], [0.42, 0.22, 0.86]], // violet
    [[0.24, 0.84, 0.84], [0.08, 0.60, 0.68]], // cyan
    [[1.00, 0.60, 0.26], [0.90, 0.32, 0.10]], // orange
    [[0.46, 0.56, 0.98], [0.24, 0.34, 0.82]], // indigo
    [[0.78, 0.84, 0.92], [0.54, 0.60, 0.70]], // slate silver
];

/**
 * Render a crisp modern macOS-style Launchpad / App Grid squircle icon.
 */
export function drawLaunchpadIcon(cr, w, h, opts = {}) {
    const isLight = Boolean(opts.isLight);
    const active = Boolean(opts.active);
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const pad = size * 0.06;
    const body = size - pad * 2;
    const ox = (w - body) / 2;
    const oy = (h - body) / 2;
    const rad = body * 0.23;

    // Soft outer contact shadow (or crisp accent halo when App Grid is open)
    cr.save();
    if (active) {
        squirclePath(cr, ox - size * 0.03, oy - size * 0.03, body + size * 0.06, body + size * 0.06, rad + size * 0.03);
        cr.setSourceRGBA(0.21, 0.56, 0.98, 0.42);
        cr.fill();
    }
    squirclePath(cr, ox, oy + size * 0.025, body, body, rad);
    cr.setSourceRGBA(0, 0, 0, isLight ? 0.18 : 0.34);
    cr.fill();
    cr.restore();

    // Squircle frosted glass tile body
    cr.save();
    squirclePath(cr, ox, oy, body, body, rad);
    const bg = new Cairo.LinearGradient(ox, oy, ox, oy + body);
    if (isLight) {
        bg.addColorStopRGBA(0, 0.99, 0.99, 1.00, 0.96);
        bg.addColorStopRGBA(1, 0.86, 0.88, 0.92, 0.96);
    } else {
        bg.addColorStopRGBA(0, 0.94, 0.95, 0.98, 0.96);
        bg.addColorStopRGBA(1, 0.78, 0.81, 0.87, 0.95);
    }
    cr.setSource(bg);
    cr.fillPreserve();

    // Subtle specular top lip
    cr.setLineWidth(Math.max(1.0, size * 0.028));
    const rim = new Cairo.LinearGradient(ox, oy, ox, oy + body);
    rim.addColorStopRGBA(0, 1, 1, 1, active ? 1.0 : 0.85);
    rim.addColorStopRGBA(1, 0.55, 0.60, 0.70, 0.40);
    cr.setSource(rim);
    cr.stroke();
    cr.restore();

    // 3x3 jewel-tinted rounded mini app tiles
    const gridPad = body * 0.15;
    const gap = body * 0.065;
    const cell = (body - gridPad * 2 - gap * 2) / 3;
    const cellRad = cell * 0.30;

    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            const [topC, botC] = LAUNCHPAD_TILES[row * 3 + col];
            const tx = ox + gridPad + col * (cell + gap);
            const ty = oy + gridPad + row * (cell + gap);

            cr.save();
            squirclePath(cr, tx, ty, cell, cell, cellRad);
            const tg = new Cairo.LinearGradient(tx, ty, tx, ty + cell);
            tg.addColorStopRGBA(0, topC[0], topC[1], topC[2], 1.0);
            tg.addColorStopRGBA(1, botC[0], botC[1], botC[2], 1.0);
            cr.setSource(tg);
            cr.fillPreserve();
            cr.setSourceRGBA(1, 1, 1, 0.25);
            cr.setLineWidth(Math.max(0.5, size * 0.012));
            cr.stroke();
            cr.restore();
        }
    }
}

/**
 * Render a sleek modern macOS-style frosted/brushed cylindrical wastebasket icon.
 */
export function drawTrashIcon(cr, w, h, opts = {}) {
    const isEmpty = opts.isEmpty !== false;
    const isLight = Boolean(opts.isLight);
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const cx = w / 2;
    const topY = h * 0.18;
    const botY = h * 0.90;
    const topRx = size * 0.33;
    const botRx = size * 0.245;
    const rimRy = size * 0.068;

    // Ground contact shadow
    cr.save();
    cr.translate(cx, botY + size * 0.025);
    cr.scale(botRx * 1.05, size * 0.042);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    cr.setSourceRGBA(0, 0, 0, isLight ? 0.18 : 0.36);
    cr.fill();

    // Inner bin opening cavity (dark back wall behind papers)
    cr.save();
    cr.translate(cx, topY);
    cr.scale(topRx * 0.94, rimRy * 0.92);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    const cav = new Cairo.LinearGradient(cx, topY - rimRy, cx, topY + rimRy);
    cav.addColorStopRGBA(0, 0.20, 0.22, 0.26, 0.92);
    cav.addColorStopRGBA(1, 0.56, 0.59, 0.65, 0.85);
    cr.setSource(cav);
    cr.fill();

    // Crumpled paper balls peeking cleanly out when non-empty
    if (!isEmpty) {
        const balls = [
            {dx: -0.14, dy: -0.02, r: 0.115, c: [0.95, 0.96, 0.98]},
            {dx: 0.12, dy: -0.01, r: 0.105, c: [0.89, 0.91, 0.95]},
            {dx: -0.01, dy: -0.06, r: 0.12, c: [1.00, 1.00, 1.00]},
            {dx: 0.05, dy: 0.00, r: 0.09, c: [0.92, 0.93, 0.96]},
        ];
        for (const b of balls) {
            const bx = cx + b.dx * size;
            const by = topY + b.dy * size;
            const br = b.r * size;
            const pg = new Cairo.RadialGradient(bx - br * 0.28, by - br * 0.3, br * 0.1, bx, by, br);
            pg.addColorStopRGBA(0, b.c[0], b.c[1], b.c[2], 1.0);
            pg.addColorStopRGBA(1, b.c[0] * 0.72, b.c[1] * 0.74, b.c[2] * 0.78, 1.0);
            cr.arc(bx, by, br, 0, Math.PI * 2);
            cr.setSource(pg);
            cr.fill();
        }
    }

    // Tapered frosted brushed-silver cylinder body
    const bodyPath = () => {
        cr.newPath();
        cr.moveTo(cx - topRx, topY);
        cr.lineTo(cx - botRx, botY);
        cr.curveTo(cx - botRx * 0.65, botY + rimRy * 0.9, cx + botRx * 0.65, botY + rimRy * 0.9, cx + botRx, botY);
        cr.lineTo(cx + topRx, topY);
        cr.curveTo(cx + topRx * 0.65, topY + rimRy * 1.15, cx - topRx * 0.65, topY + rimRy * 1.15, cx - topRx, topY);
        cr.closePath();
    };

    cr.save();
    bodyPath();
    const cyl = new Cairo.LinearGradient(cx - topRx, topY, cx + topRx, topY);
    if (isLight) {
        cyl.addColorStopRGBA(0.00, 0.84, 0.86, 0.90, 0.94);
        cyl.addColorStopRGBA(0.28, 0.98, 0.99, 1.00, 0.97);
        cyl.addColorStopRGBA(0.62, 0.80, 0.83, 0.88, 0.94);
        cyl.addColorStopRGBA(1.00, 0.64, 0.67, 0.73, 0.95);
    } else {
        cyl.addColorStopRGBA(0.00, 0.72, 0.75, 0.80, 0.93);
        cyl.addColorStopRGBA(0.28, 0.94, 0.95, 0.98, 0.96);
        cyl.addColorStopRGBA(0.62, 0.66, 0.70, 0.76, 0.93);
        cyl.addColorStopRGBA(1.00, 0.44, 0.47, 0.53, 0.95);
    }
    cr.setSource(cyl);
    cr.fillPreserve();

    // Subtle vertical frosted fluting ribs
    cr.clip();
    cr.setLineWidth(Math.max(0.7, size * 0.015));
    for (let i = -3; i <= 3; i++) {
        const f = i / 4.2;
        cr.moveTo(cx + topRx * f, topY + rimRy * 0.3);
        cr.lineTo(cx + botRx * f, botY + rimRy * 0.6);
        cr.setSourceRGBA(1, 1, 1, i === -1 ? 0.38 : 0.16);
        cr.stroke();
    }
    cr.restore();

    // Crisp outer rim stroke & top collar highlight
    bodyPath();
    cr.setLineWidth(Math.max(0.7, size * 0.016));
    cr.setSourceRGBA(1, 1, 1, isLight ? 0.65 : 0.45);
    cr.stroke();

    cr.save();
    cr.translate(cx, topY);
    cr.scale(topRx, rimRy);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    cr.setLineWidth(Math.max(1.1, size * 0.032));
    cr.setSourceRGBA(0.96, 0.97, 1.00, 0.88);
    cr.stroke();
}
