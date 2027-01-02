// SPDX-License-Identifier: GPL-3.0-or-later

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';
import {drawSurface2D} from './surface2d.js';

const THEME_GROUPS = [
    {
        title: '3D Perspective Shelves',
        description: 'Angled ~61° perspective shelf with contact shadows and dashed separators.',
        families: [
            {
                id: 'glass',
                title: 'Glass Shelf',
                subtitle: 'Reflective glass deck with specular bevel crease and glowing orbs',
                dark: 'shelf-3d-dark',
                light: 'shelf-3d',
                swatches: {
                    dark: [[0.24, 0.28, 0.35], [0.10, 0.12, 0.16]],
                    light: [[0.86, 0.89, 0.93], [0.46, 0.50, 0.57]],
                },
                is3D: true,
            },
            {
                id: 'wood',
                title: 'Wooden Shelf',
                subtitle: 'Procedural oiled walnut or honeyed oak grain with chamfered front edge',
                dark: 'shelf-wood-dark',
                light: 'shelf-wood',
                swatches: {
                    dark: [[0.34, 0.24, 0.16], [0.14, 0.09, 0.06]],
                    light: [[0.85, 0.73, 0.55], [0.52, 0.36, 0.20]],
                },
                is3D: true,
            },
            {
                id: 'metal',
                title: 'Brushed Metal',
                subtitle: 'Dark Slate or Silver Aluminum with fine brushed striations',
                dark: 'shelf-metal-dark',
                light: 'shelf-metal-light',
                swatches: {
                    dark: [[0.24, 0.26, 0.30], [0.09, 0.10, 0.12]],
                    light: [[0.86, 0.88, 0.91], [0.46, 0.49, 0.54]],
                },
                is3D: true,
            },
            {
                id: 'matte',
                title: 'Matte Shelf',
                subtitle: 'Flat matte charcoal or light snow surface without glass glare or grain',
                dark: 'shelf-matte-dark',
                light: 'shelf-matte-light',
                swatches: {
                    dark: [[0.23, 0.23, 0.25], [0.14, 0.14, 0.16]],
                    light: [[0.94, 0.94, 0.93], [0.78, 0.78, 0.77]],
                },
                is3D: true,
            },
        ],
    },
    {
        title: 'Flat Dock Styles',
        description: 'Minimal rounded pill bars, translucent glass capsules, and frameless floating icons.',
        families: [
            {
                id: 'classic',
                title: 'Classic',
                subtitle: 'Clean native shell pill with crisp hairline border',
                dark: 'classic',
                light: 'classic-light',
                swatches: {
                    dark: [[0.22, 0.22, 0.23], [0.18, 0.18, 0.20]],
                    light: [[0.96, 0.96, 0.95], [0.88, 0.88, 0.87]],
                },
                is3D: false,
            },
            {
                id: 'frosted',
                title: 'Frosted Glass',
                subtitle: 'Translucent low-profile bar with soft gradient and light rim',
                dark: 'frosted',
                light: 'frosted-light',
                swatches: {
                    dark: [[0.26, 0.27, 0.32], [0.16, 0.17, 0.21]],
                    light: [[0.95, 0.96, 0.98], [0.82, 0.84, 0.89]],
                },
                is3D: false,
            },
            {
                id: 'sharp',
                title: 'Sharp Corners',
                subtitle: 'Architectural 11 px corners, accent-tinted rim, and pill indicators',
                dark: 'sharp-dark',
                light: 'sharp-light',
                swatches: {
                    dark: [[0.16, 0.16, 0.18], [0.21, 0.52, 0.89]],
                    light: [[0.92, 0.92, 0.94], [0.21, 0.52, 0.89]],
                },
                is3D: false,
            },
            {
                id: 'acrylic',
                title: 'Acrylic Bar',
                subtitle: 'Translucent acrylic bar with rounded-square tiles and dash indicators',
                dark: 'acrylic-dark',
                light: 'acrylic-light',
                swatches: {
                    dark: [[0.14, 0.15, 0.18], [0.46, 0.72, 1.00]],
                    light: [[0.94, 0.95, 0.97], [0.21, 0.52, 0.89]],
                },
                is3D: false,
            },
            {
                id: 'liquid',
                title: 'Liquid Glass',
                subtitle: 'Translucent capsule with squircle corners, frameless wave zoom, and 4 px dots',
                dark: 'liquid-dark',
                light: 'liquid-light',
                swatches: {
                    dark: [[0.14, 0.14, 0.18], [0.85, 0.88, 0.94]],
                    light: [[0.86, 0.89, 0.94], [0.98, 0.99, 1.00]],
                },
                is3D: false,
            },
            {
                id: 'neutral',
                title: 'Neutral Dock',
                subtitle: 'Clean matte charcoal & light grey surface, 12 px corners — follows your accent color',
                dark: 'neutral-dark',
                light: 'neutral-light',
                swatches: {
                    dark: [[0.14, 0.14, 0.14], [0.85, 0.85, 0.87]],
                    light: [[0.96, 0.96, 0.96], [0.22, 0.22, 0.24]],
                },
                is3D: false,
            },
            {
                id: 'slate',
                title: 'Slate Tray',
                subtitle: 'Refined 9 px frosted tray with bevel highlight and crisp rounded tile',
                dark: 'slate-dark',
                light: 'slate-light',
                swatches: {
                    dark: [[0.20, 0.21, 0.24], [0.58, 0.62, 0.70]],
                    light: [[0.92, 0.93, 0.95], [0.64, 0.66, 0.70]],
                },
                is3D: false,
            },
            {
                id: 'minimal',
                title: 'Floating Minimal',
                subtitle: 'No background or border — icons float directly on the wallpaper',
                dark: 'minimal-dark',
                light: 'minimal-light',
                swatches: {
                    dark: [[0.0, 0.0, 0.0], [0.85, 0.88, 0.94]],
                    light: [[1.0, 1.0, 1.0], [0.18, 0.22, 0.28]],
                },
                is3D: false,
                isMinimal: true,
            },
        ],
    },
];

const ALL_FAMILIES = THEME_GROUPS.flatMap(g => g.families);

function resolveStyle(nick) {
    for (const fam of ALL_FAMILIES) {
        if (fam.dark === nick)
            return {family: fam, tone: 'dark'};
        if (fam.light === nick)
            return {family: fam, tone: 'light'};
    }
    return {family: ALL_FAMILIES[0], tone: 'dark'};
}

const POSITION_OPTIONS = [
    {nick: 'left', label: 'Left'},
    {nick: 'bottom', label: 'Bottom'},
    {nick: 'right', label: 'Right'},
];

const MONITOR_OPTIONS = [
    {nick: 'primary', label: 'Primary'},
    {nick: 'all', label: 'All'},
];

const CLICK_OPTIONS = [
    {nick: 'focus-or-cycle', label: 'Focus or cycle windows'},
    {nick: 'focus-or-minimize', label: 'Focus or minimize'},
    {nick: 'focus-or-previews', label: 'Focus or show previews'},
];

const ACCENT_OPTIONS = [
    {nick: 'system', label: 'System', rgb: null},
    {nick: 'neutral', label: 'White', rgb: [0.95, 0.95, 0.96]},
    {nick: 'blue', label: 'Blue', rgb: [0.21, 0.52, 0.89]},
    {nick: 'orange', label: 'Orange', rgb: [0.93, 0.36, 0.0]},
];

const SHELF_EFFECT_OPTIONS = [
    {nick: 'both', label: 'Both'},
    {nick: 'shadow', label: 'Shadow'},
    {nick: 'reflection', label: 'Reflection'},
    {nick: 'none', label: 'None'},
];

function createSwatch(getColors, is3D, isMinimal = false, getStyleNick = null) {
    const area = new Gtk.DrawingArea({
        content_width: 44,
        content_height: 28,
        valign: Gtk.Align.CENTER,
    });
    area.set_draw_func((_a, cr, w, h) => {
        const [top, bot] = getColors();
        const r = 5;
        if (isMinimal) {
            cr.setDash([3, 3], 0);
            cr.newPath();
            cr.arc(1 + r, 5 + r, r, Math.PI, Math.PI * 1.5);
            cr.arc(w - 1 - r, 5 + r, r, Math.PI * 1.5, 0);
            cr.arc(w - 1 - r, h - 5 - r, r, 0, Math.PI * 0.5);
            cr.arc(1 + r, h - 5 - r, r, Math.PI * 0.5, Math.PI);
            cr.closePath();
            cr.setSourceRGBA(bot[0], bot[1], bot[2], 0.55);
            cr.setLineWidth(1.2);
            cr.stroke();
            cr.setDash([], 0);
            cr.setSourceRGBA(bot[0], bot[1], bot[2], 0.90);
            for (const cx of [13, 22, 31]) {
                cr.arc(cx, h / 2, 2.6, 0, Math.PI * 2);
                cr.fill();
            }
        } else if (is3D) {
            cr.newPath();
            cr.moveTo(6, 5);
            cr.lineTo(w - 6, 5);
            cr.lineTo(w - 1, h - 9);
            cr.lineTo(1, h - 9);
            cr.closePath();
            cr.setSourceRGB(top[0], top[1], top[2]);
            cr.fillPreserve();
            cr.setSourceRGBA(1, 1, 1, 0.25);
            cr.setLineWidth(1);
            cr.stroke();

            cr.rectangle(1, h - 9, w - 2, 6);
            cr.setSourceRGB(bot[0], bot[1], bot[2]);
            cr.fill();
            cr.setSourceRGBA(1, 1, 1, 0.48);
            cr.moveTo(1, h - 8.5);
            cr.lineTo(w - 1, h - 8.5);
            cr.stroke();
        } else if (getStyleNick) {
            // Render genuine mini-dock preview using surface2d.js (squircle, sheen, grain, Fresnel rim)
            const nick = getStyleNick();
            const isNeutral = nick.startsWith('neutral');
            cr.save();
            cr.translate(0, 4);
            drawSurface2D(cr, w, h - 8, 0.92, 1, {
                style: nick,
                borderRadius: isNeutral || nick.startsWith('slate') || nick.startsWith('acrylic') ? 5 : 8,
                extendPanel: false,
                accentRgb: [0.21, 0.52, 0.89],
            });
            cr.restore();
            // Tiny representative running dot inside the mini-dock preview
            cr.setSourceRGBA(bot[0], bot[1], bot[2], 0.92);
            cr.arc(w / 2, h - 7, 1.8, 0, Math.PI * 2);
            cr.fill();
        } else {
            cr.newPath();
            cr.arc(1 + r, 5 + r, r, Math.PI, Math.PI * 1.5);
            cr.arc(w - 1 - r, 5 + r, r, Math.PI * 1.5, 0);
            cr.arc(w - 1 - r, h - 5 - r, r, 0, Math.PI * 0.5);
            cr.arc(1 + r, h - 5 - r, r, Math.PI * 0.5, Math.PI);
            cr.closePath();
            cr.setSourceRGB(top[0], top[1], top[2]);
            cr.fillPreserve();
            cr.setSourceRGBA(bot[0], bot[1], bot[2], 0.85);
            cr.setLineWidth(1.5);
            cr.stroke();
        }
    });
    return area;
}

function createLinkedRow(title, subtitle, settings, key, options, withColorDot = false) {
    const row = new Adw.ActionRow({title, subtitle});
    const box = new Gtk.Box({
        orientation: Gtk.Orientation.HORIZONTAL,
        valign: Gtk.Align.CENTER,
        css_classes: ['linked'],
    });
    const buttons = [];
    let syncing = false;

    options.forEach((opt, idx) => {
        const btn = new Gtk.ToggleButton(
            idx === 0 ? {} : {group: buttons[0]}
        );
        if (withColorDot && opt.rgb) {
            const inner = new Gtk.Box({spacing: 6, valign: Gtk.Align.CENTER});
            const dot = new Gtk.DrawingArea({content_width: 10, content_height: 10, valign: Gtk.Align.CENTER});
            dot.set_draw_func((_a, cr, w, h) => {
                cr.arc(w / 2, h / 2, 4.5, 0, Math.PI * 2);
                cr.setSourceRGB(opt.rgb[0], opt.rgb[1], opt.rgb[2]);
                cr.fillPreserve();
                cr.setSourceRGBA(0, 0, 0, 0.28);
                cr.setLineWidth(1);
                cr.stroke();
            });
            inner.append(dot);
            inner.append(new Gtk.Label({label: opt.label}));
            btn.set_child(inner);
        } else {
            btn.label = opt.label;
        }
        btn.connect('toggled', () => {
            if (syncing || !btn.active)
                return;
            if (settings.get_string(key) !== opt.nick)
                settings.set_string(key, opt.nick);
        });
        box.append(btn);
        buttons.push(btn);
    });

    const sync = () => {
        const cur = settings.get_string(key);
        const idx = Math.max(0, options.findIndex(o => o.nick === cur));
        syncing = true;
        buttons[idx].active = true;
        syncing = false;
    };
    sync();

    const changedId = settings.connect(`changed::${key}`, sync);
    row.connect('destroy', () => settings.disconnect(changedId));
    row.add_suffix(box);
    return row;
}

function createSliderRow(title, subtitle, settings, key, lower, upper, step, suffix) {
    const row = new Adw.ActionRow({title, subtitle});
    const wrap = new Gtk.Box({spacing: 10, valign: Gtk.Align.CENTER});
    const adj = new Gtk.Adjustment({
        lower,
        upper,
        step_increment: step,
        page_increment: step * 2,
        value: settings.get_int(key),
    });
    const scale = new Gtk.Scale({
        orientation: Gtk.Orientation.HORIZONTAL,
        adjustment: adj,
        width_request: 150,
        draw_value: false,
        valign: Gtk.Align.CENTER,
    });
    scale.set_round_digits(0);
    const valLabel = new Gtk.Label({
        label: `${settings.get_int(key)}${suffix}`,
        width_chars: 5,
        xalign: 1,
        css_classes: ['numeric', 'dim-label'],
    });
    adj.connect('value-changed', () => {
        const v = Math.round(adj.get_value());
        valLabel.label = `${v}${suffix}`;
        if (settings.get_int(key) !== v)
            settings.set_int(key, v);
    });
    const changedId = settings.connect(`changed::${key}`, () => {
        const v = settings.get_int(key);
        if (Math.round(adj.get_value()) !== v)
            adj.set_value(v);
        valLabel.label = `${v}${suffix}`;
    });
    row.connect('destroy', () => settings.disconnect(changedId));
    wrap.append(scale);
    wrap.append(valLabel);
    row.add_suffix(wrap);
    return row;
}

function createComboRow(title, subtitle, settings, key, options) {
    const row = new Adw.ComboRow({
        title,
        subtitle,
        model: Gtk.StringList.new(options.map(o => o.label)),
    });
    let syncing = false;
    const sync = () => {
        const cur = settings.get_string(key);
        const idx = Math.max(0, options.findIndex(o => o.nick === cur));
        if (row.get_selected() === idx)
            return;
        syncing = true;
        row.set_selected(idx);
        syncing = false;
    };
    sync();
    row.connect('notify::selected', () => {
        if (syncing)
            return;
        const chosen = options[row.get_selected()];
        if (chosen && settings.get_string(key) !== chosen.nick)
            settings.set_string(key, chosen.nick);
    });
    const changedId = settings.connect(`changed::${key}`, sync);
    row.connect('destroy', () => settings.disconnect(changedId));
    return row;
}

function createSwitchRow(title, subtitle, settings, key) {
    const row = new Adw.SwitchRow({title, subtitle});
    settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
    return row;
}

export default class ShelfDockPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window.set_default_size(600, 700);
        window.search_enabled = true;

        // ---------- TAB 1: APPEARANCE ----------
        const appearancePage = new Adw.PreferencesPage({
            title: 'Appearance',
            icon_name: 'preferences-desktop-appearance-symbolic',
        });
        window.add(appearancePage);

        const toneBox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            valign: Gtk.Align.CENTER,
            css_classes: ['linked'],
        });
        const darkBtn = new Gtk.ToggleButton({label: 'Dark'});
        const lightBtn = new Gtk.ToggleButton({label: 'Light', group: darkBtn});
        toneBox.append(darkBtn);
        toneBox.append(lightBtn);

        let syncingTheme = false;
        const familyRadios = [];
        const swatches = [];

        const applyThemeSelection = (family, tone) => {
            const nextNick = tone === 'light' ? family.light : family.dark;
            if (settings.get_string('dock-style') !== nextNick)
                settings.set_string('dock-style', nextNick);
        };

        const syncThemeUI = () => {
            const {family, tone} = resolveStyle(settings.get_string('dock-style'));
            const follow = settings.get_boolean('follow-color-scheme');
            syncingTheme = true;
            darkBtn.active = tone === 'dark';
            lightBtn.active = tone === 'light';
            toneBox.sensitive = !follow;
            toneBox.tooltip_text = follow
                ? 'Controlled by Follow system Light / Dark'
                : 'Choose Dark or Light theme variant';
            for (const entry of familyRadios)
                entry.radio.active = entry.family.id === family.id;
            syncingTheme = false;
            if (firstThemeGroup && firstThemeGroupBaseDesc) {
                const toneLabel = tone === 'light' ? 'Light' : 'Dark';
                firstThemeGroup.description = `${firstThemeGroupBaseDesc} Active: ${family.title} · ${toneLabel}.`;
            }
            for (const sw of swatches)
                sw.queue_draw();
        };

        darkBtn.connect('toggled', () => {
            if (syncingTheme || !darkBtn.active)
                return;
            applyThemeSelection(resolveStyle(settings.get_string('dock-style')).family, 'dark');
        });
        lightBtn.connect('toggled', () => {
            if (syncingTheme || !lightBtn.active)
                return;
            applyThemeSelection(resolveStyle(settings.get_string('dock-style')).family, 'light');
        });

        let firstThemeGroup = null;
        let firstThemeGroupBaseDesc = '';
        THEME_GROUPS.forEach((groupDef, groupIdx) => {
            const group = new Adw.PreferencesGroup({
                title: groupDef.title,
                description: groupDef.description,
                ...(groupIdx === 0 ? {header_suffix: toneBox} : {}),
            });
            if (groupIdx === 0) {
                firstThemeGroup = group;
                firstThemeGroupBaseDesc = groupDef.description;
            }
            for (const family of groupDef.families) {
                const row = new Adw.ActionRow({
                    title: family.title,
                    subtitle: family.subtitle,
                    activatable: true,
                });
                const sw = createSwatch(
                    () => family.swatches[resolveStyle(settings.get_string('dock-style')).tone],
                    family.is3D,
                    Boolean(family.isMinimal),
                    () => {
                        const tone = resolveStyle(settings.get_string('dock-style')).tone;
                        return tone === 'light' ? family.light : family.dark;
                    }
                );
                swatches.push(sw);
                row.add_prefix(sw);

                const radio = new Gtk.CheckButton({
                    valign: Gtk.Align.CENTER,
                    ...(familyRadios.length === 0 ? {} : {group: familyRadios[0].radio}),
                });
                radio.connect('toggled', () => {
                    if (syncingTheme || !radio.active)
                        return;
                    applyThemeSelection(family, resolveStyle(settings.get_string('dock-style')).tone);
                });
                familyRadios.push({family, radio});
                row.add_suffix(radio);
                row.set_activatable_widget(radio);
                group.add(row);
            }
            appearancePage.add(group);
        });

        syncThemeUI();
        const styleChangedId = settings.connect('changed::dock-style', syncThemeUI);
        const followChangedId = settings.connect('changed::follow-color-scheme', syncThemeUI);
        appearancePage.connect('destroy', () => {
            settings.disconnect(styleChangedId);
            settings.disconnect(followChangedId);
        });

        const tuningGroup = new Adw.PreferencesGroup({
            title: 'Icons and Surface',
        });
        tuningGroup.add(createSliderRow(
            'Preferred icon size',
            'Auto-scales down when needed so every icon fits on screen',
            settings, 'icon-size', 24, 64, 2, ' px'
        ));
        tuningGroup.add(createSliderRow(
            'Background opacity',
            'Surface or 3D shelf transparency',
            settings, 'background-opacity', 10, 100, 5, '%'
        ));
        tuningGroup.add(createSwitchRow(
            'Follow system Light / Dark',
            'Auto-switch theme variant with GNOME Quick Settings style',
            settings, 'follow-color-scheme'
        ));
        const blurRow = createSwitchRow(
            'Live background blur',
            'Active in full-edge panel mode on flat/glass themes',
            settings, 'background-blur'
        );
        const blurRadiusRow = createSliderRow(
            'Blur intensity',
            'Radius of the live background blur effect',
            settings, 'blur-radius', 4, 40, 2, ' px'
        );
        const shelfEffectRow = createLinkedRow(
            '3D shelf icon effect',
            'Contact shadows, mirrored reflections, both, or clean surface',
            settings, 'shelf-icon-effect', SHELF_EFFECT_OPTIONS
        );
        const reflectionOpacityRow = createSliderRow(
            'Reflection intensity',
            'Peak opacity of mirrored icon reflections on glossy 3D shelves',
            settings, 'shelf-reflection-opacity', 10, 80, 5, '%'
        );
        const syncBlurSensitivity = () => {
            const {family} = resolveStyle(settings.get_string('dock-style'));
            const supported = settings.get_boolean('extend-panel') && !family.is3D && !family.isMinimal;
            blurRow.visible = supported;
            blurRadiusRow.visible = supported && settings.get_boolean('background-blur');
            const effect = settings.get_string('shelf-icon-effect');
            const isMatte = settings.get_string('dock-style').startsWith('shelf-matte');
            shelfEffectRow.visible = family.is3D;
            reflectionOpacityRow.visible = family.is3D && !isMatte && (effect === 'both' || effect === 'reflection');
        };
        syncBlurSensitivity();
        const blurSigIds = [
            settings.connect('changed::extend-panel', syncBlurSensitivity),
            settings.connect('changed::dock-style', syncBlurSensitivity),
            settings.connect('changed::background-blur', syncBlurSensitivity),
            settings.connect('changed::shelf-icon-effect', syncBlurSensitivity),
        ];
        tuningGroup.add(blurRow);
        tuningGroup.add(blurRadiusRow);
        tuningGroup.add(shelfEffectRow);
        tuningGroup.add(reflectionOpacityRow);
        window.connect('close-request', () => {
            for (const id of blurSigIds)
                settings.disconnect(id);
        });
        tuningGroup.add(createLinkedRow(
            'Indicator accent',
            'Color for active focus highlights and running dots',
            settings, 'accent-style', ACCENT_OPTIONS, true
        ));
        tuningGroup.add(createSwitchRow(
            'Icon hover lift and zoom',
            'Wave-magnify icons and nearby neighbors on hover',
            settings, 'hover-animation'
        ));
        appearancePage.add(tuningGroup);

        // ---------- TAB 2: LAYOUT ----------
        const layoutPage = new Adw.PreferencesPage({
            title: 'Layout',
            icon_name: 'preferences-desktop-display-symbolic',
        });
        window.add(layoutPage);

        const positionGroup = new Adw.PreferencesGroup({
            title: 'Position',
            description: 'Choose where the dock is anchored and which displays show it.',
        });
        positionGroup.add(createLinkedRow(
            'Screen edge',
            'Side of the monitor holding the dock',
            settings, 'dock-position', POSITION_OPTIONS
        ));
        positionGroup.add(createLinkedRow(
            'Monitors',
            'Primary display or every connected monitor',
            settings, 'monitor-mode', MONITOR_OPTIONS
        ));
        layoutPage.add(positionGroup);

        const modeGroup = new Adw.PreferencesGroup({
            title: 'Display Mode',
        });
        modeGroup.add(createSwitchRow(
            'Panel mode (extend to edge)',
            'Stretch the dock across the full width or height of the screen edge',
            settings, 'extend-panel'
        ));
        modeGroup.add(createSwitchRow(
            'Keep dock permanently visible',
            'When disabled, intellihide tucks the dock behind overlapping windows',
            settings, 'dock-fixed'
        ));

        const customEdgeRow = new Adw.SwitchRow({
            title: 'Custom screen edge distance',
            subtitle: 'Override the current theme spacing (floating mode only)',
            active: settings.get_int('edge-margin') >= 0,
        });
        const edgeMarginRow = new Adw.ActionRow({
            title: 'Distance from screen edge',
            subtitle: 'Logical pixels between the dock and the screen edge',
        });
        const edgeValLabel = new Gtk.Label({
            valign: Gtk.Align.CENTER,
            width_chars: 6,
            xalign: 1,
            css_classes: ['dim-label', 'numeric'],
        });
        const edgeAdj = new Gtk.Adjustment({
            lower: 0,
            upper: 48,
            step_increment: 1,
            page_increment: 4,
            value: Math.max(0, settings.get_int('edge-margin')),
        });
        const edgeScale = new Gtk.Scale({
            orientation: Gtk.Orientation.HORIZONTAL,
            adjustment: edgeAdj,
            digits: 0,
            draw_value: false,
            hexpand: true,
            width_request: 180,
            valign: Gtk.Align.CENTER,
        });
        let syncingEdge = false;
        const syncEdgeUi = () => {
            syncingEdge = true;
            const val = settings.get_int('edge-margin');
            const isFloating = !settings.get_boolean('extend-panel');
            customEdgeRow.visible = isFloating;
            customEdgeRow.active = val >= 0;
            edgeMarginRow.visible = isFloating && val >= 0;
            if (val >= 0) {
                edgeAdj.value = val;
                edgeValLabel.label = `${val} px`;
            } else {
                edgeValLabel.label = 'Auto';
            }
            syncingEdge = false;
        };
        syncEdgeUi();
        customEdgeRow.connect('notify::active', () => {
            if (syncingEdge)
                return;
            if (!customEdgeRow.active) {
                settings.set_int('edge-margin', -1);
            } else {
                const {family} = resolveStyle(settings.get_string('dock-style'));
                const style = settings.get_string('dock-style');
                const def = family.is3D ? 0 : style.startsWith('slate') ? 9 : style === 'frosted' ? 6 : 8;
                settings.set_int('edge-margin', def);
            }
        });
        edgeAdj.connect('value-changed', () => {
            if (syncingEdge || settings.get_int('edge-margin') < 0)
                return;
            const v = Math.round(edgeAdj.value);
            edgeValLabel.label = `${v} px`;
            settings.set_int('edge-margin', v);
        });
        const edgeSigIds = [
            settings.connect('changed::edge-margin', syncEdgeUi),
            settings.connect('changed::extend-panel', syncEdgeUi),
        ];
        window.connect('close-request', () => {
            for (const id of edgeSigIds)
                settings.disconnect(id);
        });
        edgeMarginRow.add_suffix(edgeScale);
        edgeMarginRow.add_suffix(edgeValLabel);
        modeGroup.add(customEdgeRow);
        modeGroup.add(edgeMarginRow);
        layoutPage.add(modeGroup);

        // ---------- TAB 3: BEHAVIOR ----------
        const behaviorPage = new Adw.PreferencesPage({
            title: 'Behavior',
            icon_name: 'preferences-system-symbolic',
        });
        window.add(behaviorPage);

        const interactionGroup = new Adw.PreferencesGroup({
            title: 'Interaction',
        });
        interactionGroup.add(createComboRow(
            'Click action',
            'Behavior when clicking a running, focused application',
            settings, 'click-action', CLICK_OPTIONS
        ));
        interactionGroup.add(createSwitchRow(
            'Isolate workspaces',
            'Show indicator dots and focus windows from the active workspace first',
            settings, 'isolate-workspaces'
        ));
        interactionGroup.add(createSwitchRow(
            'Scroll dock surface to switch workspace',
            'Scroll on empty dock space to move between adjacent workspaces',
            settings, 'scroll-workspace'
        ));
        interactionGroup.add(createSwitchRow(
            'Start on desktop instead of Overview',
            'Skip Activities Overview at login (takes effect on next login)',
            settings, 'skip-startup-overview'
        ));
        behaviorPage.add(interactionGroup);

        const itemsGroup = new Adw.PreferencesGroup({
            title: 'Extra Dock Items',
        });
        itemsGroup.add(createSwitchRow(
            'Show Trash icon',
            'Live empty/full Trash shortcut with Nautilus confirmation dialog',
            settings, 'show-trash'
        ));
        itemsGroup.add(createSwitchRow(
            'Show Applications button',
            '9-dot application grid toggle (also acts as drag-to-unpin target)',
            settings, 'show-apps-button'
        ));
        itemsGroup.add(createSwitchRow(
            'Show removable drives',
            'Display mounted removable volumes before Trash with open and eject actions',
            settings, 'show-mounts'
        ));
        itemsGroup.add(createSwitchRow(
            'Use system theme icons',
            'Use icon theme icons (Adwaita, Papirus, etc.) for Trash and Show Applications',
            settings, 'use-system-icons'
        ));
        behaviorPage.add(itemsGroup);

        const tipsGroup = new Adw.PreferencesGroup({
            title: 'Shortcuts and Gestures',
        });
        for (const [title, subtitle] of [
            ['Super + 1–9 / Ctrl + Super + 1–9', 'Switch to pinned app or open a new window'],
            ['Ctrl + Click / Middle-click', 'Open a new window of any app'],
            ['Scroll over an icon / dock', 'Cycle an app’s open windows, or switch workspaces on empty dock space'],
            ['Drag dock edge grip / separator', 'Resize icons smoothly (double-click to reset to default)'],
            ['Drag icons', 'Reorder favorites, drag from App Grid to pin, drop on Show Apps to unpin'],
        ]) {
            tipsGroup.add(new Adw.ActionRow({title, subtitle}));
        }
        behaviorPage.add(tipsGroup);

        const resetGroup = new Adw.PreferencesGroup();
        const resetRow = new Adw.ActionRow({
            title: 'Reset to defaults',
            subtitle: 'Restore every layout, theme, and behavior setting',
        });
        const resetButton = new Gtk.Button({
            label: 'Reset…',
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        resetButton.connect('clicked', () => {
            const dialog = new Adw.AlertDialog({
                heading: 'Reset Shelf Dock settings?',
                body: 'All layout, theme, and behavior options will return to their defaults.',
            });
            dialog.add_response('cancel', 'Cancel');
            dialog.add_response('reset', 'Reset');
            dialog.set_response_appearance('reset', Adw.ResponseAppearance.DESTRUCTIVE);
            dialog.set_default_response('cancel');
            dialog.set_close_response('cancel');
            dialog.connect('response', (_d, resp) => {
                if (resp !== 'reset')
                    return;
                for (const key of settings.settings_schema.list_keys())
                    settings.reset(key);
                window.add_toast(new Adw.Toast({title: 'Defaults restored'}));
            });
            dialog.present(window);
        });
        resetRow.add_suffix(resetButton);
        resetGroup.add(resetRow);

        const aboutRow = new Adw.ActionRow({
            title: 'About Shelf Dock',
            subtitle: `Version ${this.metadata['version-name'] ?? 'dev'} · By Danilo Salerno`,
            activatable: true,
        });
        aboutRow.add_suffix(new Gtk.Image({
            icon_name: 'go-next-symbolic',
            valign: Gtk.Align.CENTER,
        }));
        aboutRow.connect('activated', () => {
            const about = new Adw.AboutDialog({
                application_name: this.metadata.name ?? 'Shelf Dock',
                application_icon: 'view-app-grid-symbolic',
                developer_name: 'Danilo Salerno',
                version: this.metadata['version-name'] ?? 'dev',
                website: this.metadata.url ?? 'https://github.com/danilo-salerno-team-dot-blue/shelf-dock',
                issue_url: 'https://github.com/danilo-salerno-team-dot-blue/shelf-dock/issues',
                license_type: Gtk.License.GPL_3_0,
                comments: 'A lightweight independent 3D shelf and classic dock extension for GNOME Shell 48–51.',
            });
            about.add_link(
                'Extensions Page',
                'https://extensions.gnome.org/extension/12563/shelf-dock/'
            );
            about.add_link(
                'Changelog',
                'https://github.com/danilo-salerno-team-dot-blue/shelf-dock/blob/main/CHANGELOG.md'
            );
            about.present(window);
        });
        resetGroup.add(aboutRow);
        behaviorPage.add(resetGroup);
    }
}
