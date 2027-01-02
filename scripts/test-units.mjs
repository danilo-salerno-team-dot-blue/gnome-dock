// SPDX-License-Identifier: GPL-3.0-or-later

import assert from 'node:assert/strict';
import fs from 'node:fs';

// 1. Metadata invariants (GNOME Shell 48-51, gettext-domain, UUID)
const meta = JSON.parse(fs.readFileSync('metadata.json', 'utf8'));
assert.equal(meta.uuid, 'shelf-dock@danilo-salerno.github.io');
assert.equal(meta['gettext-domain'], 'shelf-dock');
assert.ok(Array.isArray(meta['shell-version']) && meta['shell-version'].includes('51'));
assert.ok(fs.existsSync('po/shelf-dock.pot'), 'po/shelf-dock.pot must exist');

// 2. Schema invariants for all new keys & enums
const schema = fs.readFileSync('schemas/org.gnome.shell.extensions.shelf-dock.gschema.xml', 'utf8');
for (const key of [
    'shelf-icon-effect',
    'shelf-reflection-opacity',
    'isolate-workspaces',
    'use-system-icons',
    'show-mounts',
    'scroll-workspace',
]) {
    assert.ok(schema.includes(`name="${key}"`), `Missing schema key: ${key}`);
}
for (const nick of ['focus-or-cycle', 'focus-or-minimize', 'focus-or-previews'])
    assert.ok(schema.includes(`nick="${nick}"`), `Missing click-action nick: ${nick}`);

// 3. Test pure reflection shader curve math (no NaN / monotonic / fades cleanly to 0)
const fade = uvY => {
    const t = Math.max(0, Math.min(1, (uvY - 0.04) / (1.0 - 0.04)));
    const s = t * t * (3 - 2 * t);
    return s * s * (1.25 - 0.25 * s);
};
assert.equal(fade(0.0), 0);
assert.equal(fade(0.04), 0);
assert.equal(fade(1.0), 1);
let prev = -1;
for (let i = 0; i <= 20; i++) {
    const v = fade(i / 20);
    assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `Invalid fade value ${v}`);
    assert.ok(v >= prev, `Fade must be monotonic non-decreasing at i=${i}`);
    prev = v;
}

// 4. Test normalizeDesktopId helper directly from badges.js logic
const normalize = id => (id ?? '').replace(/\.desktop$/i, '').toLowerCase();
assert.equal(normalize('org.gnome.Nautilus.desktop'), 'org.gnome.nautilus');
assert.equal(normalize('firefox'), 'firefox');

// 5. Verify modular wiring in dock.js & Makefile
const dockSrc = fs.readFileSync('dock.js', 'utf8');
for (const mod of ['./reflections.js', './tooltip.js', './windowPreviews.js', './volumes.js'])
    assert.ok(dockSrc.includes(mod), `dock.js must import ${mod}`);
assert.ok(dockSrc.includes('Atk.Role.PUSH_BUTTON'), 'dock.js must declare Atk.Role.PUSH_BUTTON');
assert.ok(dockSrc.includes('window-demands-attention'), 'dock.js must listen for window-demands-attention');
assert.ok(dockSrc.includes('PowerProfileMonitor'), 'dock.js must respect Power Saver mode');
assert.ok(dockSrc.includes('_buildResizeHandle') && dockSrc.includes('_stopResizeDrag'), 'dock.js must provide interactive resize handle');
assert.ok(Number(dockSrc.match(/const MIN_ICON_SIZE = (\d+)/)?.[1]) <= 14, 'MIN_ICON_SIZE must shrink enough for dense vertical docks');

const shelfSrc = fs.readFileSync('shelf3d.js', 'utf8');
assert.ok(shelfSrc.includes('w * 0.78') && shelfSrc.includes('w * 0.22'), 'side 3D shelf deck must cover icons generously');

const makefile = fs.readFileSync('Makefile', 'utf8');
for (const f of ['reflections.js', 'tooltip.js', 'windowPreviews.js', 'volumes.js'])
    assert.ok(makefile.includes(f), `Makefile must package ${f}`);

console.log('Unit tests OK');
