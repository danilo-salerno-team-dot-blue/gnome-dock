// Copyright (C) 2026-2027 Danilo Salerno
// SPDX-License-Identifier: GPL-3.0-or-later


import Cairo from 'cairo';
import {squirclePath} from './surface2d.js';

/**
 * Render a crisp native GNOME / shell-styled Show Applications squircle icon
 * (translucent subtle bevel + clean 3x3 rounded dot grid honoring active accentRgb).
 */
export function drawLaunchpadIcon(cr, w, h, opts = {}) {
    const isLight = Boolean(opts.isLight);
    const active = Boolean(opts.active);
    const acc = opts.accentRgb ?? [0.21, 0.52, 0.89];
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const pad = size * 0.02;
    const body = size - pad * 2;
    const ox = (w - body) / 2;
    const oy = (h - body) / 2;
    const rad = body * 0.24;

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

    // shell squircle tile body (dark slate on dark docks, light frosted neutral on light docks)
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

    // Crisp shell 1px subtle bevel border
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
 * Render a clean modern squared translucent-glass Trash icon (inspired by
 * frosted glass bin proportions).
 */
export function drawTrashIcon(cr, w, h, opts = {}) {
    const isEmpty = opts.isEmpty !== false;
    const isLight = Boolean(opts.isLight);
    const size = Math.min(w, h);
    if (size < 8)
        return;

    const cx = w / 2;
    const topY = h * 0.14;
    const botY = h * 0.92;
    const topW = size * 0.78;
    const botW = size * 0.64;
    const lipH = size * 0.105;
    const topL = cx - topW / 2;
    const topR = cx + topW / 2;
    const botL = cx - botW / 2;
    const botR = cx + botW / 2;
    const crBot = size * 0.085;
    const crLip = size * 0.042;

    const drawBinBody = () => {
        const bodyTop = topY + lipH * 0.78;
        cr.newPath();
        cr.moveTo(topL + size * 0.03, bodyTop);
        cr.lineTo(botL, botY - crBot);
        cr.curveTo(botL, botY, botL, botY, botL + crBot, botY);
        cr.lineTo(botR - crBot, botY);
        cr.curveTo(botR, botY, botR, botY, botR, botY - crBot);
        cr.lineTo(topR - size * 0.03, bodyTop);
        cr.closePath();
    };

    // Soft grounded shadow under bin base
    cr.save();
    cr.translate(cx, botY + size * 0.015);
    cr.scale(botW * 0.48, size * 0.032);
    cr.arc(0, 0, 1, 0, Math.PI * 2);
    cr.restore();
    cr.setSourceRGBA(0, 0, 0, isLight ? 0.18 : 0.36);
    cr.fill();

    // Subtle frosted rear glass wall (so empty bin reads cleanly as translucent)
    cr.save();
    drawBinBody();
    const back = new Cairo.LinearGradient(topL, topY, botR, botY);
    if (isLight) {
        back.addColorStopRGBA(0.0, 0.70, 0.75, 0.82, 0.44);
        back.addColorStopRGBA(1.0, 0.56, 0.61, 0.69, 0.56);
    } else {
        back.addColorStopRGBA(0.0, 0.38, 0.43, 0.52, 0.42);
        back.addColorStopRGBA(1.0, 0.24, 0.28, 0.35, 0.56);
    }
    cr.setSource(back);
    cr.fill();
    cr.restore();

    // Crisp folded paper sheets visible *inside* the glass bin and peeking above the rim when full
    if (!isEmpty) {
        // Papers peeking above rim
        const topPapers = [
            {dx: -0.14, dy: -0.025, pw: 0.28, ph: 0.19, rot: -0.20, c: [0.95, 0.96, 0.98]},
            {dx: 0.12, dy: -0.015, pw: 0.27, ph: 0.18, rot: 0.22, c: [0.89, 0.91, 0.95]},
            {dx: -0.01, dy: -0.045, pw: 0.30, ph: 0.21, rot: 0.04, c: [1.00, 1.00, 1.00]},
        ];
        for (const p of topPapers) {
            cr.save();
            cr.translate(cx + p.dx * size, topY + lipH * 0.55 + p.dy * size);
            cr.rotate(p.rot);
            squirclePath(cr, (-p.pw * size) / 2, (-p.ph * size) / 2, p.pw * size, p.ph * size, size * 0.03);
            cr.setSourceRGBA(p.c[0], p.c[1], p.c[2], 0.96);
            cr.fillPreserve();
            cr.setSourceRGBA(0, 0, 0, 0.10);
            cr.setLineWidth(Math.max(0.6, size * 0.012));
            cr.stroke();
            cr.restore();
        }
        // Papers seen softly through the translucent front glass
        cr.save();
        drawBinBody();
        cr.clip();
        const innerPapers = [
            {dx: -0.12, dy: 0.56, pw: 0.36, ph: 0.32, rot: -0.18, a: 0.72},
            {dx: 0.14, dy: 0.62, pw: 0.34, ph: 0.30, rot: 0.21, a: 0.65},
            {dx: 0.01, dy: 0.48, pw: 0.38, ph: 0.30, rot: 0.05, a: 0.78},
        ];
        for (const p of innerPapers) {
            cr.save();
            cr.translate(cx + p.dx * size, p.dy * h);
            cr.rotate(p.rot);
            squirclePath(cr, (-p.pw * size) / 2, (-p.ph * size) / 2, p.pw * size, p.ph * size, size * 0.035);
            cr.setSourceRGBA(0.95, 0.97, 1.00, p.a);
            cr.fill();
            cr.restore();
        }
        cr.restore();
    }

    // Front translucent frosted glass wall + subtle diagonal specular sheen
    cr.save();
    drawBinBody();
    const glass = new Cairo.LinearGradient(topL, topY, botR, botY);
    if (isLight) {
        glass.addColorStopRGBA(0.00, 0.96, 0.98, 1.00, 0.58);
        glass.addColorStopRGBA(0.42, 0.84, 0.88, 0.94, 0.42);
        glass.addColorStopRGBA(1.00, 0.72, 0.77, 0.86, 0.56);
    } else {
        glass.addColorStopRGBA(0.00, 0.86, 0.91, 0.98, 0.40);
        glass.addColorStopRGBA(0.45, 0.58, 0.65, 0.76, 0.28);
        glass.addColorStopRGBA(1.00, 0.38, 0.44, 0.54, 0.46);
    }
    cr.setSource(glass);
    cr.fillPreserve();

    // Diagonal glass reflection highlight & vertical glass panel ribs
    cr.clip();
    const sheen = new Cairo.LinearGradient(topL, topY, topL + topW * 0.52, botY);
    sheen.addColorStopRGBA(0.0, 1, 1, 1, isLight ? 0.48 : 0.32);
    sheen.addColorStopRGBA(0.55, 1, 1, 1, isLight ? 0.14 : 0.08);
    sheen.addColorStopRGBA(1.0, 1, 1, 1, 0.0);
    cr.setSource(sheen);
    cr.rectangle(topL, topY, topW * 0.55, botY - topY);
    cr.fill();

    cr.setLineWidth(Math.max(0.8, size * 0.018));
    for (const f of [-0.22, 0.0, 0.22]) {
        cr.moveTo(cx + topW * f, topY + lipH * 1.15);
        cr.lineTo(cx + botW * f, botY - size * 0.07);
        cr.setSourceRGBA(1, 1, 1, isLight ? 0.34 : 0.20);
        cr.stroke();
    }
    cr.restore();

    // Crisp outer glass body rim
    drawBinBody();
    cr.setLineWidth(Math.max(1.0, size * 0.022));
    cr.setSourceRGBA(1, 1, 1, isLight ? 0.78 : 0.48);
    cr.stroke();

    // Sleek rounded-square frosted glass top rim / collar
    cr.save();
    squirclePath(cr, topL - size * 0.02, topY, topW + size * 0.04, lipH, crLip);
    const lip = new Cairo.LinearGradient(topL, topY, topL, topY + lipH);
    if (isLight) {
        lip.addColorStopRGBA(0, 0.99, 1.00, 1.00, 0.94);
        lip.addColorStopRGBA(1, 0.80, 0.84, 0.90, 0.90);
    } else {
        lip.addColorStopRGBA(0, 0.86, 0.90, 0.96, 0.78);
        lip.addColorStopRGBA(1, 0.52, 0.58, 0.68, 0.72);
    }
    cr.setSource(lip);
    cr.fillPreserve();
    cr.setLineWidth(Math.max(0.9, size * 0.020));
    cr.setSourceRGBA(1, 1, 1, isLight ? 0.92 : 0.65);
    cr.stroke();
    cr.restore();
}
