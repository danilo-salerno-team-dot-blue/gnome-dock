// SPDX-License-Identifier: GPL-3.0-or-later

import fs from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(resolve(root, 'dock.js'), 'utf8');

function extractMethod(name) {
    const start = src.indexOf(`    ${name}(`);
    if (start < 0)
        throw new Error(`Could not find method ${name} in dock.js`);
    const bodyStart = src.indexOf('{', start);
    let depth = 0;
    for (let i = bodyStart; i < src.length; i++) {
        if (src[i] === '{') {
            depth++;
        } else if (src[i] === '}') {
            depth--;
            if (depth === 0)
                return src.slice(start, i + 1);
        }
    }
    throw new Error(`Unclosed method ${name} in dock.js`);
}

const makeMetrics = new Function(
    'ctx',
    `return (function ${extractMethod('_getLayoutMetrics').trim().replace(/^_getLayoutMetrics/, '')}).bind(ctx);`
);
const makeCompute = new Function(
    'ctx',
    'MIN_ICON_SIZE',
    'SCREEN_EDGE_GUTTER',
    `return (function ${extractMethod('_computeEffectiveIconSize').trim().replace(/^_computeEffectiveIconSize/, '')}).bind(ctx);`
);

const MIN_ICON_SIZE = 22;
const SCREEN_EDGE_GUTTER = 20;
let failures = 0;

const ALL_STYLES = [
    'classic',
    'classic-light',
    'frosted',
    'frosted-light',
    'sharp-dark',
    'sharp-light',
    'acrylic-dark',
    'acrylic-light',
    'minimal-dark',
    'minimal-light',
    'slate-dark',
    'slate-light',
    'liquid-dark',
    'liquid-light',
    'neutral-dark',
    'neutral-light',
    'shelf-3d',
    'shelf-3d-dark',
    'shelf-wood',
    'shelf-wood-dark',
    'shelf-metal-dark',
    'shelf-metal-light',
    'shelf-matte-light',
    'shelf-matte-dark',
];

for (const style of ALL_STYLES) {
    for (const pos of ['bottom', 'left', 'right']) {
        for (const ext of [false, true]) {
            for (const size of [22, 24, 28, 32, 34, 36, 40, 44, 48, 56, 64]) {
                const ctx = {
                    _dockStyle: style,
                    _isShelf3D: style.startsWith('shelf-'),
                    _extendPanel: ext,
                    _position: pos,
                    _isVertical: pos !== 'bottom',
                    _effectiveIconSize: size,
                };
                const m = makeMetrics(ctx)(size);
                const contentSum = m.borderStart + m.borderEnd +
                    m.padCrossStart + m.slotSize + m.dotLane + m.padCrossEnd;
                const maxDot = ctx._isShelf3D ? 6 : 5;

                if (m.thickness !== contentSum) {
                    console.error('Thickness mismatch:', {style, pos, ext, size, thickness: m.thickness, contentSum});
                    failures++;
                }
                if (m.dotLane < maxDot + 2) {
                    console.error('Dot lane too tight:', {style, pos, ext, size, dotLane: m.dotLane, maxDot});
                    failures++;
                }
                if (!ext && !ctx._isShelf3D && m.padMain < m.borderRadius * 0.5) {
                    console.error('Corner clearance too tight:', {style, pos, ext, size, padMain: m.padMain, borderRadius: m.borderRadius});
                    failures++;
                }
            }
        }
    }
}

for (const width of [1024, 1280, 1440, 1920, 2560]) {
    for (const footer of [false, true]) {
        for (const scale of [1, 2]) {
            for (const style of ALL_STYLES) {
                const ctx = {
                    _dockStyle: style,
                    _isShelf3D: style.startsWith('shelf-'),
                    _extendPanel: false,
                    _position: 'bottom',
                    _isVertical: false,
                    _showTrash: footer,
                    _showAppsButton: footer,
                    _preferredIconSize: 48,
                    _monitor: {width: width * scale, height: 1080 * scale},
                    _getScaleFactor: () => scale,
                    _getTopBarHeight: () => 32 * scale,
                };
                ctx._getLayoutMetrics = makeMetrics(ctx);
                const eff = makeCompute(ctx, MIN_ICON_SIZE, SCREEN_EDGE_GUTTER)(26);
                const m = ctx._getLayoutMetrics(eff);
                const footerCount = footer ? 2 : 0;
                const hasSep = footerCount > 0;
                const total = m.borderStart + m.borderEnd + m.padMain * 2 +
                    (26 + footerCount) * m.slotSize +
                    (25 + (footer ? 1 : 0)) * m.spacing +
                    (hasSep ? 1 + m.sepMargin * 2 : 0);
                const maxAvail = width - SCREEN_EDGE_GUTTER;

                if (total > maxAvail) {
                    console.error('Dock overflows monitor width:', {width, scale, footer, style, eff, total, maxAvail});
                    failures++;
                }
            }
        }
    }
}

if (failures > 0) {
    console.error(`Geometry checks FAILED (${failures} issue(s))`);
    process.exit(1);
}
console.log('Geometry checks OK');
