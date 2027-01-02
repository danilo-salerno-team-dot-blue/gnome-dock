// SPDX-License-Identifier: GPL-3.0-or-later

import Cairo from 'cairo';
import {getNoisePattern} from './surface2d.js';

function drawRoundedBottomRect(cr, x, y, w, h, r) {
    const crR = Math.min(r, w / 2, h / 2);
    cr.newPath();
    cr.moveTo(x, y);
    cr.lineTo(x + w, y);
    cr.lineTo(x + w, y + h - crR);
    cr.arc(x + w - crR, y + h - crR, crR, 0, Math.PI / 2);
    cr.lineTo(x + crR, y + h);
    cr.arc(x + crR, y + h - crR, crR, Math.PI / 2, Math.PI);
    cr.closePath();
}

function getActorCenterRelativeTo(actor, rootActor) {
    if (!actor || !rootActor || !actor.visible)
        return null;

    let x = 0;
    let y = 0;
    let node = actor;
    while (node && node !== rootActor) {
        const box = node.get_allocation_box();
        x += box.x1;
        y += box.y1;
        node = node.get_parent();
    }
    if (node !== rootActor)
        return null;

    const box = actor.get_allocation_box();
    const w = box.x2 - box.x1;
    const h = box.y2 - box.y1;
    if (w <= 0 || h <= 0)
        return null;

    return {cx: x + w / 2, cy: y + h / 2, w, h};
}

function getShelfPalette(isDark, isWood, isMatte, isMetal) {
    if (isMetal && isDark) {
        return {
            deckStops: [
                [0.00, 0.25, 0.27, 0.30, 0.94],
                [0.35, 0.17, 0.18, 0.21, 0.96],
                [0.70, 0.13, 0.14, 0.17, 0.97],
                [1.00, 0.27, 0.29, 0.33, 0.98],
            ],
            horizon: [0.84, 0.88, 0.95, 0.12],
            sheen: [0.92, 0.95, 1.0, 0.11],
            contactStrength: 0.56,
            flare: [0.80, 0.88, 0.98],
            rung: [0.90, 0.93, 0.98, 0.82],
            outerStroke: [0.02, 0.03, 0.04, 0.62],
            innerRim: [0.88, 0.91, 0.96, 0.28],
            lipStops: [
                [0.00, 0.44, 0.47, 0.52, 0.96],
                [0.24, 0.20, 0.21, 0.24, 0.98],
                [0.78, 0.09, 0.10, 0.12, 0.99],
                [1.00, 0.04, 0.05, 0.06, 1.00],
            ],
            crease: [0.90, 0.93, 0.98, 0.46],
            bottomEdge: [0.0, 0.0, 0.0, 0.60],
            shadowAlpha: 0.68,
            sideDeck: [
                [0.00, 0.25, 0.27, 0.30, 0.94],
                [0.50, 0.14, 0.15, 0.18, 0.97],
                [1.00, 0.27, 0.29, 0.33, 0.98],
            ],
            sideLip: [
                [0.00, 0.04, 0.05, 0.06, 1.00],
                [0.72, 0.20, 0.21, 0.24, 0.98],
                [1.00, 0.44, 0.47, 0.52, 0.96],
            ],
        };
    }
    if (isMetal) {
        return {
            deckStops: [
                [0.00, 0.90, 0.91, 0.93, 0.94],
                [0.35, 0.78, 0.80, 0.83, 0.95],
                [0.70, 0.72, 0.74, 0.78, 0.96],
                [1.00, 0.92, 0.93, 0.95, 0.98],
            ],
            horizon: [1.0, 1.0, 1.0, 0.26],
            sheen: [1.0, 1.0, 1.0, 0.22],
            contactStrength: 0.32,
            flare: [1.0, 1.0, 1.0],
            rung: [0.24, 0.27, 0.32, 0.70],
            outerStroke: [0.22, 0.25, 0.30, 0.38],
            innerRim: [1.0, 1.0, 1.0, 0.74],
            lipStops: [
                [0.00, 0.98, 0.98, 0.99, 0.97],
                [0.26, 0.74, 0.76, 0.80, 0.96],
                [0.78, 0.48, 0.50, 0.55, 0.98],
                [1.00, 0.34, 0.36, 0.40, 0.99],
            ],
            crease: [1.0, 1.0, 1.0, 0.88],
            bottomEdge: [0.18, 0.20, 0.24, 0.38],
            shadowAlpha: 0.46,
            sideDeck: [
                [0.00, 0.90, 0.91, 0.93, 0.94],
                [0.50, 0.72, 0.74, 0.78, 0.96],
                [1.00, 0.92, 0.93, 0.95, 0.98],
            ],
            sideLip: [
                [0.00, 0.34, 0.36, 0.40, 0.99],
                [0.72, 0.74, 0.76, 0.80, 0.96],
                [1.00, 0.98, 0.98, 0.99, 0.97],
            ],
        };
    }
    if (isMatte && isDark) {
        return {
            deckStops: [
                [0.00, 0.29, 0.31, 0.35, 0.96],
                [0.54, 0.22, 0.24, 0.27, 0.97],
                [1.00, 0.17, 0.19, 0.22, 0.98],
            ],
            horizon: [0.90, 0.93, 0.98, 0.05],
            sheen: [0.94, 0.96, 1.0, 0.04],
            contactStrength: 0.46,
            flare: [0, 0, 0],
            rung: [0.96, 0.97, 1.0, 0.60],
            outerStroke: [0.02, 0.02, 0.04, 0.50],
            innerRim: [0.94, 0.96, 1.0, 0.16],
            lipStops: [
                [0.00, 0.30, 0.32, 0.36, 0.98],
                [0.32, 0.19, 0.21, 0.24, 0.99],
                [1.00, 0.11, 0.12, 0.15, 1.00],
            ],
            crease: [0.96, 0.97, 1.0, 0.26],
            bottomEdge: [0.0, 0.0, 0.0, 0.54],
            shadowAlpha: 0.60,
            sideDeck: [
                [0.00, 0.29, 0.31, 0.35, 0.96],
                [0.54, 0.22, 0.24, 0.27, 0.97],
                [1.00, 0.17, 0.19, 0.22, 0.98],
            ],
            sideLip: [
                [0.00, 0.11, 0.12, 0.15, 1.00],
                [0.68, 0.19, 0.21, 0.24, 0.99],
                [1.00, 0.30, 0.32, 0.36, 0.98],
            ],
        };
    }
    if (isMatte) {
        return {
            deckStops: [
                [0.00, 0.91, 0.92, 0.94, 0.96],
                [0.54, 0.85, 0.87, 0.90, 0.97],
                [1.00, 0.80, 0.82, 0.86, 0.98],
            ],
            horizon: [1.0, 1.0, 1.0, 0.12],
            sheen: [1.0, 1.0, 1.0, 0.08],
            contactStrength: 0.30,
            flare: [0, 0, 0],
            rung: [0.22, 0.25, 0.30, 0.60],
            outerStroke: [0.16, 0.19, 0.24, 0.24],
            innerRim: [1.0, 1.0, 1.0, 0.78],
            lipStops: [
                [0.00, 0.94, 0.95, 0.97, 0.98],
                [0.32, 0.81, 0.83, 0.86, 0.99],
                [1.00, 0.68, 0.71, 0.76, 1.00],
            ],
            crease: [1.0, 1.0, 1.0, 0.88],
            bottomEdge: [0.14, 0.16, 0.20, 0.32],
            shadowAlpha: 0.40,
            sideDeck: [
                [0.00, 0.91, 0.92, 0.94, 0.96],
                [0.54, 0.85, 0.87, 0.90, 0.97],
                [1.00, 0.80, 0.82, 0.86, 0.98],
            ],
            sideLip: [
                [0.00, 0.68, 0.71, 0.76, 1.00],
                [0.68, 0.81, 0.83, 0.86, 0.99],
                [1.00, 0.94, 0.95, 0.97, 0.98],
            ],
        };
    }
    if (isWood && isDark) {
        return {
            deckStops: [
                [0.00, 0.36, 0.27, 0.19, 0.90],
                [0.28, 0.27, 0.19, 0.13, 0.94],
                [0.60, 0.20, 0.14, 0.09, 0.96],
                [0.88, 0.29, 0.21, 0.14, 0.97],
                [1.00, 0.39, 0.29, 0.20, 0.98],
            ],
            horizon: [0.98, 0.88, 0.72, 0.14],
            sheen: [0.98, 0.88, 0.74, 0.10],
            contactStrength: 0.56,
            flare: [0.98, 0.82, 0.58],
            rung: [0.95, 0.86, 0.72, 1.0],
            outerStroke: [0.06, 0.03, 0.01, 0.58],
            innerRim: [0.94, 0.80, 0.62, 0.28],
            lipStops: [
                [0.00, 0.48, 0.36, 0.25, 0.94],
                [0.24, 0.26, 0.18, 0.12, 0.96],
                [0.78, 0.14, 0.09, 0.06, 0.98],
                [1.00, 0.08, 0.05, 0.03, 0.99],
            ],
            crease: [0.96, 0.82, 0.64, 0.42],
            bottomEdge: [0.04, 0.02, 0.01, 0.55],
            shadowAlpha: 0.68,
            sideDeck: [
                [0.00, 0.36, 0.27, 0.19, 0.90],
                [0.45, 0.20, 0.14, 0.09, 0.96],
                [1.00, 0.38, 0.28, 0.19, 0.98],
            ],
            sideLip: [
                [0.00, 0.08, 0.05, 0.03, 0.99],
                [0.72, 0.26, 0.18, 0.12, 0.96],
                [1.00, 0.48, 0.36, 0.25, 0.94],
            ],
        };
    }
    if (isWood) {
        return {
            deckStops: [
                [0.00, 0.90, 0.81, 0.66, 0.88],
                [0.28, 0.82, 0.70, 0.52, 0.91],
                [0.60, 0.72, 0.57, 0.38, 0.94],
                [0.88, 0.82, 0.69, 0.50, 0.96],
                [1.00, 0.90, 0.79, 0.62, 0.98],
            ],
            horizon: [1.0, 0.96, 0.88, 0.28],
            sheen: [1.0, 0.95, 0.86, 0.18],
            contactStrength: 0.36,
            flare: [1.0, 0.94, 0.80],
            rung: [1.0, 0.97, 0.90, 1.25],
            outerStroke: [0.30, 0.19, 0.09, 0.42],
            innerRim: [1.0, 0.96, 0.88, 0.58],
            lipStops: [
                [0.00, 0.92, 0.82, 0.65, 0.95],
                [0.26, 0.70, 0.54, 0.35, 0.95],
                [0.78, 0.46, 0.32, 0.18, 0.97],
                [1.00, 0.31, 0.21, 0.11, 0.98],
            ],
            crease: [1.0, 0.95, 0.84, 0.72],
            bottomEdge: [0.22, 0.13, 0.06, 0.40],
            shadowAlpha: 0.48,
            sideDeck: [
                [0.00, 0.90, 0.81, 0.66, 0.88],
                [0.45, 0.72, 0.57, 0.38, 0.94],
                [1.00, 0.90, 0.79, 0.62, 0.98],
            ],
            sideLip: [
                [0.00, 0.31, 0.21, 0.11, 0.98],
                [0.72, 0.70, 0.54, 0.35, 0.95],
                [1.00, 0.92, 0.82, 0.65, 0.95],
            ],
        };
    }
    if (isDark) {
        return {
            deckStops: [
                [0.00, 0.30, 0.33, 0.39, 0.74],
                [0.28, 0.22, 0.25, 0.30, 0.80],
                [0.60, 0.16, 0.19, 0.24, 0.85],
                [0.88, 0.24, 0.28, 0.35, 0.88],
                [1.00, 0.35, 0.40, 0.49, 0.90],
            ],
            horizon: [0.76, 0.83, 0.96, 0.15],
            sheen: [0.94, 0.96, 1.0, 0.08],
            contactStrength: 0.52,
            flare: [0.76, 0.88, 1.0],
            rung: [0.84, 0.90, 0.98, 1.0],
            outerStroke: [0.0, 0.0, 0.0, 0.52],
            innerRim: [0.84, 0.91, 1.0, 0.38],
            lipStops: [
                [0.00, 0.48, 0.54, 0.64, 0.90],
                [0.26, 0.24, 0.28, 0.35, 0.92],
                [0.78, 0.12, 0.14, 0.19, 0.96],
                [1.00, 0.07, 0.08, 0.12, 0.98],
            ],
            crease: [0.86, 0.93, 1.0, 0.64],
            bottomEdge: [0.0, 0.0, 0.0, 0.52],
            shadowAlpha: 0.66,
            sideDeck: [
                [0.00, 0.30, 0.33, 0.39, 0.74],
                [0.45, 0.16, 0.19, 0.24, 0.84],
                [1.00, 0.34, 0.39, 0.48, 0.90],
            ],
            sideLip: [
                [0.00, 0.07, 0.08, 0.12, 0.98],
                [0.74, 0.24, 0.28, 0.35, 0.92],
                [1.00, 0.48, 0.54, 0.64, 0.90],
            ],
        };
    }
    return {
        deckStops: [
            [0.00, 0.94, 0.96, 0.99, 0.66],
            [0.28, 0.77, 0.81, 0.86, 0.60],
            [0.60, 0.65, 0.70, 0.76, 0.66],
            [0.88, 0.84, 0.88, 0.92, 0.75],
            [1.00, 0.96, 0.98, 1.00, 0.84],
        ],
        horizon: [1.0, 1.0, 1.0, 0.36],
        sheen: [0.94, 0.96, 1.0, 0.17],
        contactStrength: 0.34,
        flare: [1.0, 1.0, 1.0],
        rung: [1.0, 1.0, 1.0, 1.25],
        outerStroke: [0.16, 0.20, 0.27, 0.36],
        innerRim: [1.0, 1.0, 1.0, 0.68],
        lipStops: [
            [0.00, 0.99, 0.99, 1.00, 0.92],
            [0.28, 0.83, 0.86, 0.90, 0.86],
            [0.78, 0.59, 0.63, 0.69, 0.88],
            [1.00, 0.43, 0.47, 0.53, 0.92],
        ],
        crease: [1.0, 1.0, 1.0, 0.88],
        bottomEdge: [0.20, 0.24, 0.30, 0.34],
        shadowAlpha: 0.46,
        sideDeck: [
            [0.00, 0.94, 0.96, 0.99, 0.66],
            [0.45, 0.69, 0.73, 0.79, 0.64],
            [1.00, 0.96, 0.98, 1.00, 0.84],
        ],
        sideLip: [
            [0.00, 0.43, 0.47, 0.53, 0.92],
            [0.72, 0.83, 0.86, 0.90, 0.86],
            [1.00, 0.99, 0.99, 1.00, 0.92],
        ],
    };
}

function drawWoodGrain(cr, x0, y0, w, h, alpha, scale, isDark, vertical, isLip = false) {
    const span = vertical ? w : h;
    const length = vertical ? h : w;
    const lineCount = isLip ? Math.max(3, Math.round(span / (2.5 * scale))) : Math.max(10, Math.round(span / (2.8 * scale)));
    const darkTone = isDark ? [0.06, 0.03, 0.01] : [0.36, 0.22, 0.09];
    const lightTone = isDark ? [0.78, 0.59, 0.39] : [1.0, 0.93, 0.78];

    cr.save();
    for (let i = 0; i < lineCount; i++) {
        const t = (i + 0.5) / lineCount;
        const seed = i * 1.73 + (isLip ? 4.2 : 0.7);
        const isDarkFiber = i % 3 !== 1;
        const tone = isDarkFiber ? darkTone : lightTone;
        const strength = isDarkFiber
            ? (isLip ? 0.22 : (isDark ? 0.20 : 0.16)) * (0.65 + 0.35 * Math.sin(seed * 2.1))
            : (isLip ? 0.08 : (isDark ? 0.08 : 0.12)) * (0.6 + 0.4 * Math.cos(seed * 1.5));

        cr.setSourceRGBA(tone[0], tone[1], tone[2], strength * alpha);
        cr.setLineWidth(Math.max(0.7, (0.65 + (i % 2) * 0.45) * scale));
        const amp = (isLip ? 0.45 : (1.1 + (i % 3) * 0.55)) * scale;
        const steps = Math.max(16, Math.round(length / (48 * scale)));
        const basePos = (vertical ? x0 : y0) + t * span;

        cr.newPath();
        for (let s = 0; s <= steps; s++) {
            const p = s / steps;
            const along = (vertical ? y0 : x0) + p * length;
            const wave = Math.sin(p * Math.PI * (2.6 + (i % 4) * 0.65) + seed) * amp +
                Math.sin(p * Math.PI * 7.2 + seed * 1.9) * amp * 0.28;
            if (s === 0) {
                if (vertical)
                    cr.moveTo(basePos + wave, along);
                else
                    cr.moveTo(along, basePos + wave);
            } else if (vertical) {
                cr.lineTo(basePos + wave, along);
            } else {
                cr.lineTo(along, basePos + wave);
            }
        }
        cr.stroke();
    }
    cr.restore();
}

function drawBrushedMetal(cr, x0, y0, w, h, alpha, scale, isDark, vertical, isLip = false) {
    const span = vertical ? w : h;
    const length = vertical ? h : w;
    const step = Math.max(1.2, 1.4 * scale);
    const lineCount = Math.max(4, Math.floor(span / step));
    const darkRgb = isDark ? [0.02, 0.02, 0.03] : [0.22, 0.25, 0.30];
    const lightRgb = isDark ? [0.90, 0.93, 0.98] : [1.0, 1.0, 1.0];

    cr.save();
    cr.setLineWidth(Math.max(0.6, 0.7 * scale));
    for (let i = 0; i < lineCount; i++) {
        const pos = (vertical ? x0 : y0) + (i + 0.5) * (span / lineCount);
        const h1 = Math.sin(i * 12.9898 + (isLip ? 3.1 : 0.7)) * 43758.5453;
        const frac = h1 - Math.floor(h1);
        const bright = frac > 0.52;
        const strength = (bright ? (isDark ? 0.065 : 0.14) : (isDark ? 0.14 : 0.065)) *
            (0.45 + 0.55 * frac) * (isLip ? 1.15 : 1.0);
        const rgb = bright ? lightRgb : darkRgb;
        cr.setSourceRGBA(rgb[0], rgb[1], rgb[2], strength * alpha);
        cr.newPath();
        if (vertical) {
            cr.moveTo(pos, y0);
            cr.lineTo(pos, y0 + length);
        } else {
            cr.moveTo(x0, pos);
            cr.lineTo(x0 + length, pos);
        }
        cr.stroke();
    }
    cr.restore();
}

function addStops(grad, stops, alpha, reverse = false) {
    for (const [offset, r, g, b, a] of stops)
        grad.addColorStopRGBA(reverse ? 1 - offset : offset, r, g, b, a * alpha);
}

function drawBottomShelf3D(cr, w, h, alpha, scale, ctx) {
    const {isDark, isWood, isMatte, isMetal, extendPanel, rootActor, appItems, extraButtons, separator, runningSeparator, showShadow = true} = ctx;
    const pal = getShelfPalette(isDark, isWood, isMatte, isMetal);
    const shadowH = Math.max(2, Math.round(2 * scale));
    const lipH = Math.max(Math.round(8 * scale), Math.min(Math.round(10 * scale), Math.round(h * 0.11)));
    const bottomY = h - shadowH;
    const frontY = bottomY - lipH;
    // Lower rear edge with generous visible glass deck in front of the icons
    const shelfTop = Math.round(h * 0.44);
    const deckH = frontY - shelfTop;
    // Wide ~51° angled bevel so trapezoid perspective stays clear even on wide docks
    const inset = extendPanel ? 0 : Math.min(Math.round(deckH * 0.80), Math.round(w * 0.06));
    const cornerR = extendPanel ? 0 : Math.max(1, Math.round(1.5 * scale));

    const shadowGrad = new Cairo.LinearGradient(0, bottomY, 0, h);
    shadowGrad.addColorStopRGBA(0, 0, 0, 0, pal.shadowAlpha * alpha);
    shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, pal.shadowAlpha * 0.42 * alpha);
    shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
    cr.setSource(shadowGrad);
    cr.rectangle(0, bottomY, w, shadowH);
    cr.fill();

    cr.save();
    cr.newPath();
    cr.moveTo(inset, shelfTop);
    cr.lineTo(w - inset, shelfTop);
    cr.lineTo(w - 1, frontY);
    cr.lineTo(1, frontY);
    cr.closePath();
    cr.clipPreserve();

    const deckGrad = new Cairo.LinearGradient(0, shelfTop, 0, frontY);
    addStops(deckGrad, pal.deckStops, alpha);
    cr.setSource(deckGrad);
    cr.fill();

    if (isWood) {
        drawWoodGrain(cr, 0, shelfTop, w, deckH, alpha, scale, isDark, false, false);
    } else if (isMetal) {
        drawBrushedMetal(cr, 0, shelfTop, w, deckH, alpha, scale, isDark, false, false);
    } else if (!ctx.highContrast) {
        try {
            cr.setSource(getNoisePattern());
            cr.paintWithAlpha((isMatte ? (isDark ? 0.36 : 0.28) : (isDark ? 0.24 : 0.20)) * alpha);
        } catch {
            // Skip grain cleanly if unavailable
        }
    }

    if (!isMatte) {
        const horizonGrad = new Cairo.LinearGradient(0, shelfTop, 0, shelfTop + deckH * 0.56);
        const [hr, hg, hb, ha] = pal.horizon;
        horizonGrad.addColorStopRGBA(0.0, hr, hg, hb, ha * alpha);
        horizonGrad.addColorStopRGBA(0.5, hr, hg, hb, ha * 0.35 * alpha);
        horizonGrad.addColorStopRGBA(1.0, hr, hg, hb, 0.0);
        cr.setSource(horizonGrad);
        cr.rectangle(0, shelfTop, w, deckH * 0.56);
        cr.fill();

        const sheenGrad = new Cairo.LinearGradient(0, 0, w, 0);
        const [sr, sg, sb, sa] = pal.sheen;
        sheenGrad.addColorStopRGBA(0.00, sr, sg, sb, 0.0);
        sheenGrad.addColorStopRGBA(0.28, sr, sg, sb, sa * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(0.50, sr, sg, sb, sa * alpha);
        sheenGrad.addColorStopRGBA(0.72, sr, sg, sb, sa * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(1.00, sr, sg, sb, 0.0);
        cr.setSource(sheenGrad);
        cr.rectangle(0, shelfTop, w, deckH);
        cr.fill();
    }

    const contactY = shelfTop + deckH * 0.72;
    const contactStrength = pal.contactStrength * alpha;
    const drawContactShadow = actor => {
        const info = getActorCenterRelativeTo(actor, rootActor);
        if (!info)
            return null;
        const rx = Math.max(9 * scale, info.w * 0.44);
        const ry = Math.max(3.5 * scale, deckH * 0.20);
        cr.save();
        cr.translate(info.cx, contactY);
        cr.scale(rx, ry);
        const rg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
        rg.addColorStopRGBA(0, 0, 0, 0, contactStrength);
        rg.addColorStopRGBA(0.55, 0, 0, 0, contactStrength * 0.48);
        rg.addColorStopRGBA(1, 0, 0, 0, 0);
        cr.setSource(rg);
        cr.arc(0, 0, 1.0, 0, Math.PI * 2);
        cr.fill();
        cr.restore();
        return info;
    };

    for (const item of appItems) {
        const info = showShadow ? drawContactShadow(item.button) : getActorCenterRelativeTo(item.button, rootActor);
        if (!isMatte && info && item.dotsBox && item.dotsBox.get_n_children() > 0) {
            const isFocused = item.button.has_style_class_name('gd-focused');
            const fx = Math.max(8 * scale, info.w * (isFocused ? 0.32 : 0.24));
            const fy = Math.max(2.5 * scale, deckH * 0.16);
            const flareAlpha = (isFocused ? 0.46 : 0.28) * alpha;
            const [fr, fg_, fb] = pal.flare;
            cr.save();
            cr.translate(info.cx, frontY - fy * 0.35);
            cr.scale(fx, fy);
            const fg = new Cairo.RadialGradient(0, 0, 0.05, 0, 0, 1.0);
            fg.addColorStopRGBA(0, fr, fg_, fb, flareAlpha);
            fg.addColorStopRGBA(1, fr, fg_, fb, 0);
            cr.setSource(fg);
            cr.arc(0, 0, 1.0, 0, Math.PI * 2);
            cr.fill();
            cr.restore();
        }
    }
    if (showShadow) {
        for (const actor of extraButtons)
            drawContactShadow(actor);
    }

    const drawPerspectiveSeparator = sepActor => {
        if (!sepActor || !sepActor.visible)
            return;
        const sepInfo = getActorCenterRelativeTo(sepActor, rootActor);
        if (!sepInfo)
            return;
        const halfW = w / 2;
        const u = halfW > 0 ? Math.max(-1, Math.min(1, (sepInfo.cx - halfW) / halfW)) : 0;
        // Match the exact trapezoid edge vanishing point (inset - 1 across deckH)
        const maxSkew = Math.max(0, inset - 1);
        const skew = u * maxSkew;
        const anchorFrac = 0.50;
        const rxAt = f => sepInfo.cx - skew * (anchorFrac - f);
        // Unified continuous etched groove seam across all 3D shelves (no dashed crosswalk)
        const xTop = rxAt(0.0);
        const xBot = rxAt(1.0);
        const lw = Math.max(1, Math.round(scale * 0.9));
        const grooveDark = isWood
            ? [0.08, 0.04, 0.02, isDark ? 0.52 : 0.34]
            : isMetal
                ? [0.0, 0.0, 0.0, isDark ? 0.50 : 0.30]
                : isMatte
                    ? [0.0, 0.0, 0.0, isDark ? 0.42 : 0.26]
                    : [0.04, 0.05, 0.08, isDark ? 0.46 : 0.28];
        const grooveLight = isWood
            ? [1.0, 0.92, 0.80, isDark ? 0.20 : 0.52]
            : isMetal
                ? [0.96, 0.98, 1.0, isDark ? 0.24 : 0.78]
                : isMatte
                    ? [1.0, 1.0, 1.0, isDark ? 0.14 : 0.62]
                    : [0.88, 0.93, 1.0, isDark ? 0.22 : 0.72];

        cr.setLineWidth(lw);
        cr.setSourceRGBA(grooveDark[0], grooveDark[1], grooveDark[2], grooveDark[3] * alpha);
        cr.moveTo(xTop - lw * 0.5, shelfTop);
        cr.lineTo(xBot - lw * 0.5, frontY);
        cr.stroke();

        cr.setSourceRGBA(grooveLight[0], grooveLight[1], grooveLight[2], grooveLight[3] * alpha);
        cr.moveTo(xTop + lw * 0.5, shelfTop);
        cr.lineTo(xBot + lw * 0.5, frontY);
        cr.stroke();
    };
    drawPerspectiveSeparator(runningSeparator);
    drawPerspectiveSeparator(separator);

    cr.restore();

    cr.setLineWidth(Math.max(1, scale));
    cr.newPath();
    cr.moveTo(inset - 0.5, shelfTop);
    cr.lineTo(w - inset + 0.5, shelfTop);
    cr.lineTo(w - 0.5, frontY);
    cr.lineTo(0.5, frontY);
    cr.closePath();
    const [or, og, ob, oa] = pal.outerStroke;
    cr.setSourceRGBA(or, og, ob, oa * alpha);
    cr.stroke();

    cr.setLineWidth(Math.max(1, scale));
    cr.newPath();
    cr.moveTo(inset + 0.5, shelfTop + 1);
    cr.lineTo(w - inset - 0.5, shelfTop + 1);
    cr.lineTo(w - 1.5, frontY - 0.5);
    cr.lineTo(1.5, frontY - 0.5);
    cr.closePath();
    const [ir, ig, ib, ia] = pal.innerRim;
    cr.setSourceRGBA(ir, ig, ib, ia * alpha);
    cr.stroke();

    const lipGrad = new Cairo.LinearGradient(0, frontY, 0, bottomY);
    addStops(lipGrad, pal.lipStops, alpha);

    cr.save();
    drawRoundedBottomRect(cr, 1, frontY, w - 2, bottomY - frontY, cornerR);
    cr.setSource(lipGrad);
    cr.fillPreserve();
    if (isWood) {
        cr.clip();
        drawWoodGrain(cr, 1, frontY, w - 2, bottomY - frontY, alpha, scale, isDark, false, true);
    } else if (isMetal) {
        cr.clip();
        drawBrushedMetal(cr, 1, frontY, w - 2, bottomY - frontY, alpha, scale, isDark, false, true);
    }
    cr.restore();

    cr.setLineWidth(Math.max(1, scale * 0.9));
    const [cr_, cg, cb, ca] = pal.crease;
    cr.setSourceRGBA(cr_, cg, cb, ca * alpha);
    cr.moveTo(1, frontY + 0.5);
    cr.lineTo(w - 1, frontY + 0.5);
    cr.stroke();

    cr.setLineWidth(Math.max(1, scale * 0.7));
    const [br, bg, bb, ba] = pal.bottomEdge;
    cr.setSourceRGBA(br, bg, bb, ba * alpha);
    cr.moveTo(1 + cornerR, bottomY - 0.5);
    cr.lineTo(w - 1 - cornerR, bottomY - 0.5);
    cr.stroke();
}

function drawSideShelf3D(cr, w, h, alpha, scale, isLeft, ctx) {
    const {isDark, isWood, isMatte, isMetal, extendPanel, rootActor} = ctx;
    const pal = getShelfPalette(isDark, isWood, isMatte, isMetal);
    const shadowW = Math.max(2, Math.round(2 * scale));
    const lipW = Math.max(Math.round(5 * scale), Math.min(Math.round(8 * scale), Math.round(w * 0.11)));

    const outerX = isLeft ? shadowW : w - shadowW;
    const innerFrontX = isLeft ? outerX + lipW : outerX - lipW;
    // Extend the vertical shelf deck generously beneath the full icon slot (~78% of w),
    // matching the bottom shelf proportion so icons never hang off the glass edge.
    const backX = isLeft ? Math.round(w * 0.78) : Math.round(w * 0.22);
    const deckW = Math.abs(backX - innerFrontX);
    const inset = extendPanel ? 0 : Math.min(Math.round(deckW * 0.42), Math.round(h * 0.024));

    const shadowGrad = isLeft
        ? new Cairo.LinearGradient(outerX, 0, 0, 0)
        : new Cairo.LinearGradient(outerX, 0, w, 0);
    shadowGrad.addColorStopRGBA(0, 0, 0, 0, pal.shadowAlpha * alpha);
    shadowGrad.addColorStopRGBA(0.55, 0, 0, 0, pal.shadowAlpha * 0.42 * alpha);
    shadowGrad.addColorStopRGBA(1, 0, 0, 0, 0);
    cr.setSource(shadowGrad);
    cr.rectangle(isLeft ? 0 : outerX, 0, shadowW, h);
    cr.fill();

    cr.save();
    cr.newPath();
    cr.moveTo(backX, inset);
    cr.lineTo(backX, h - inset);
    cr.lineTo(innerFrontX, h - 1);
    cr.lineTo(innerFrontX, 1);
    cr.closePath();
    cr.clipPreserve();

    const deckGrad = new Cairo.LinearGradient(backX, 0, innerFrontX, 0);
    addStops(deckGrad, pal.sideDeck, alpha);
    cr.setSource(deckGrad);
    cr.fill();

    if (isWood) {
        drawWoodGrain(cr, Math.min(backX, innerFrontX), 0, deckW, h, alpha, scale, isDark, true, false);
    } else if (isMetal) {
        drawBrushedMetal(cr, Math.min(backX, innerFrontX), 0, deckW, h, alpha, scale, isDark, true, false);
    } else if (!ctx.highContrast) {
        try {
            cr.setSource(getNoisePattern());
            cr.paintWithAlpha((isMatte ? (isDark ? 0.36 : 0.28) : (isDark ? 0.24 : 0.20)) * alpha);
        } catch {
            // Skip grain cleanly if unavailable
        }
    }

    if (!isMatte) {
        const sheenGrad = new Cairo.LinearGradient(0, 0, 0, h);
        const [sr, sg, sb, sa] = pal.sheen;
        sheenGrad.addColorStopRGBA(0.00, sr, sg, sb, 0.0);
        sheenGrad.addColorStopRGBA(0.28, sr, sg, sb, sa * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(0.50, sr, sg, sb, sa * alpha);
        sheenGrad.addColorStopRGBA(0.72, sr, sg, sb, sa * 0.45 * alpha);
        sheenGrad.addColorStopRGBA(1.00, sr, sg, sb, 0.0);
        cr.setSource(sheenGrad);
        cr.rectangle(Math.min(backX, innerFrontX), 0, deckW, h);
        cr.fill();
    }

    const drawSidePerspectiveSeparator = sepActor => {
        if (!sepActor || !sepActor.visible)
            return;
        const sepInfo = getActorCenterRelativeTo(sepActor, rootActor);
        if (!sepInfo)
            return;
        const halfH = h / 2;
        const u = halfH > 0 ? Math.max(-1, Math.min(1, (sepInfo.cy - halfH) / halfH)) : 0;
        const maxSkew = Math.max(0, inset - 1);
        const skew = u * maxSkew;
        const anchorFrac = 0.50;
        const ryAt = f => sepInfo.cy - skew * (anchorFrac - f);
        const yBack = ryAt(0.0);
        const yFront = ryAt(1.0);
        const lw = Math.max(1, Math.round(scale * 0.9));
        const grooveDark = isWood
            ? [0.08, 0.04, 0.02, isDark ? 0.52 : 0.34]
            : isMetal
                ? [0.0, 0.0, 0.0, isDark ? 0.50 : 0.30]
                : isMatte
                    ? [0.0, 0.0, 0.0, isDark ? 0.42 : 0.26]
                    : [0.04, 0.05, 0.08, isDark ? 0.46 : 0.28];
        const grooveLight = isWood
            ? [1.0, 0.92, 0.80, isDark ? 0.20 : 0.52]
            : isMetal
                ? [0.96, 0.98, 1.0, isDark ? 0.24 : 0.78]
                : isMatte
                    ? [1.0, 1.0, 1.0, isDark ? 0.14 : 0.62]
                    : [0.88, 0.93, 1.0, isDark ? 0.22 : 0.72];

        cr.setLineWidth(lw);
        cr.setSourceRGBA(grooveDark[0], grooveDark[1], grooveDark[2], grooveDark[3] * alpha);
        cr.moveTo(backX, yBack - lw * 0.5);
        cr.lineTo(innerFrontX, yFront - lw * 0.5);
        cr.stroke();

        cr.setSourceRGBA(grooveLight[0], grooveLight[1], grooveLight[2], grooveLight[3] * alpha);
        cr.moveTo(backX, yBack + lw * 0.5);
        cr.lineTo(innerFrontX, yFront + lw * 0.5);
        cr.stroke();
    };
    drawSidePerspectiveSeparator(ctx.runningSeparator);
    drawSidePerspectiveSeparator(ctx.separator);

    cr.restore();

    cr.setLineWidth(Math.max(1, scale));
    const [or, og, ob, oa] = pal.outerStroke;
    cr.newPath();
    cr.moveTo(backX, inset);
    cr.lineTo(backX, h - inset);
    cr.lineTo(innerFrontX, h - 1);
    cr.lineTo(innerFrontX, 1);
    cr.closePath();
    cr.setSourceRGBA(or, og, ob, oa * alpha);
    cr.stroke();

    const rimOffset = isLeft ? -1 : 1;
    const [ir, ig, ib, ia] = pal.innerRim;
    cr.newPath();
    cr.moveTo(backX + rimOffset, inset + 0.5);
    cr.lineTo(backX + rimOffset, h - inset - 0.5);
    cr.lineTo(innerFrontX - rimOffset, h - 1.5);
    cr.lineTo(innerFrontX - rimOffset, 1.5);
    cr.closePath();
    cr.setSourceRGBA(ir, ig, ib, ia * alpha);
    cr.stroke();

    const lipX0 = isLeft ? outerX : innerFrontX;
    const lipGrad = new Cairo.LinearGradient(lipX0, 0, lipX0 + lipW, 0);
    addStops(lipGrad, pal.sideLip, alpha, !isLeft);

    cr.save();
    cr.rectangle(lipX0, 1, lipW, h - 2);
    cr.setSource(lipGrad);
    cr.fillPreserve();
    if (isWood) {
        cr.clip();
        drawWoodGrain(cr, lipX0, 1, lipW, h - 2, alpha, scale, isDark, true, true);
    } else if (isMetal) {
        cr.clip();
        drawBrushedMetal(cr, lipX0, 1, lipW, h - 2, alpha, scale, isDark, true, true);
    }
    cr.restore();

    cr.setLineWidth(Math.max(1, scale * 0.9));
    const [cr_, cg, cb, ca] = pal.crease;
    cr.setSourceRGBA(cr_, cg, cb, ca * alpha);
    const creaseX = isLeft ? innerFrontX - 0.5 : innerFrontX + 0.5;
    cr.moveTo(creaseX, 1);
    cr.lineTo(creaseX, h - 1);
    cr.stroke();
}

/**
 * Draws the angled 3D perspective shelf (glass or wood) on a Cairo context.
 */
export function drawShelf3D(cr, w, h, alpha, scale, ctx) {
    if (ctx.position === 'bottom')
        drawBottomShelf3D(cr, w, h, alpha, scale, ctx);
    else
        drawSideShelf3D(cr, w, h, alpha, scale, ctx.position === 'left', ctx);

    // GNOME High Contrast accessibility outline for 3D perspective shelves
    if (ctx.highContrast) {
        const lw = Math.max(1.5, scale * 1.5);
        const c = ctx.isDark ? 1.0 : 0.0;
        cr.save();
        cr.setLineWidth(lw);
        cr.setSourceRGBA(c, c, c, 0.88);
        cr.rectangle(lw * 0.5, lw * 0.5, Math.max(1, w - lw), Math.max(1, h - lw));
        cr.stroke();
        cr.restore();
    }
}

