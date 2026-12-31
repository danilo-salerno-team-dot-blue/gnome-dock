import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const POSITION_OPTIONS = [
    {nick: 'bottom', label: 'Bottom (default)'},
    {nick: 'left', label: 'Left'},
    {nick: 'right', label: 'Right'},
];

const STYLE_OPTIONS = [
    {nick: 'shelf-3d-dark', label: '3D Glass Shelf (Dark)'},
    {nick: 'shelf-3d', label: '3D Glass Shelf (Light)'},
    {nick: 'shelf-wood-dark', label: '3D Wooden Shelf (Dark Walnut)'},
    {nick: 'shelf-wood', label: '3D Wooden Shelf (Light Oak)'},
    {nick: 'shelf-adwaita-dark', label: '3D Matte Adwaita (Dark)'},
    {nick: 'shelf-adwaita-light', label: '3D Matte Adwaita (Light)'},
    {nick: 'classic', label: 'Adwaita Dark'},
    {nick: 'adwaita-light', label: 'Adwaita Light'},
    {nick: 'frosted', label: 'Frosted Glass (Dark)'},
    {nick: 'frosted-light', label: 'Frosted Glass (Light)'},
];

const CLICK_OPTIONS = [
    {nick: 'focus-or-cycle', label: 'Focus or cycle windows'},
    {nick: 'focus-or-minimize', label: 'Focus or minimize'},
];

const ACCENT_OPTIONS = [
    {nick: 'system', label: 'System accent'},
    {nick: 'neutral', label: 'Neutral White'},
    {nick: 'blue', label: 'Blue'},
    {nick: 'orange', label: 'Orange'},
];

const MONITOR_OPTIONS = [
    {nick: 'primary', label: 'Primary monitor only'},
    {nick: 'all', label: 'All monitors'},
];

function createEnumComboRow(title, subtitle, settings, key, options) {
    const model = Gtk.StringList.new(options.map(opt => opt.label));
    const row = new Adw.ComboRow({
        title,
        subtitle,
        model,
    });

    let syncing = false;
    const syncFromSettings = () => {
        const currentNick = settings.get_string(key);
        const idx = Math.max(0, options.findIndex(opt => opt.nick === currentNick));
        if (row.get_selected() === idx)
            return;
        syncing = true;
        row.set_selected(idx);
        syncing = false;
    };

    syncFromSettings();

    row.connect('notify::selected', () => {
        if (syncing)
            return;
        const chosen = options[row.get_selected()];
        if (chosen && settings.get_string(key) !== chosen.nick)
            settings.set_string(key, chosen.nick);
    });

    const changedId = settings.connect(`changed::${key}`, syncFromSettings);
    row.connect('destroy', () => settings.disconnect(changedId));

    return row;
}

export default class GnomeDockPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window.set_default_size(560, 680);

        const page = new Adw.PreferencesPage({
            title: 'GNOME Dock',
            icon_name: 'view-app-grid-symbolic',
        });
        window.add(page);

        // Layout & Position
        const layoutGroup = new Adw.PreferencesGroup({
            title: 'Position and Layout',
            description: 'Configure where the dock sits and how it reserves screen space.',
        });
        page.add(layoutGroup);

        layoutGroup.add(createEnumComboRow(
            'Screen edge',
            'Choose which side of the monitor holds the dock',
            settings,
            'dock-position',
            POSITION_OPTIONS
        ));

        layoutGroup.add(createEnumComboRow(
            'Multi-monitor display',
            'Show the dock on the primary screen or every connected monitor',
            settings,
            'monitor-mode',
            MONITOR_OPTIONS
        ));

        const extendRow = new Adw.SwitchRow({
            title: 'Panel mode (extend to edge)',
            subtitle: 'Stretch the dock along the full width or height of the screen edge',
        });
        settings.bind('extend-panel', extendRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        layoutGroup.add(extendRow);

        const fixedRow = new Adw.SwitchRow({
            title: 'Keep dock permanently visible',
            subtitle: 'When disabled, intellihide tucks the dock away behind overlapping windows',
        });
        settings.bind('dock-fixed', fixedRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        layoutGroup.add(fixedRow);

        // Appearance & Theme
        const styleGroup = new Adw.PreferencesGroup({
            title: 'Appearance',
            description: 'Choose the dock surface theme, icon sizing, and running indicator style.',
        });
        page.add(styleGroup);

        styleGroup.add(createEnumComboRow(
            'Dock theme',
            'Surface geometry, glass depth, and indicator styling',
            settings,
            'dock-style',
            STYLE_OPTIONS
        ));

        const hoverRow = new Adw.SwitchRow({
            title: 'Icon hover lift and zoom',
            subtitle: 'Gently elevate and magnify icons when hovering over the dock',
        });
        settings.bind('hover-animation', hoverRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        styleGroup.add(hoverRow);

        const iconSizeRow = new Adw.SpinRow({
            title: 'Preferred icon size',
            subtitle: 'Target pixel size (24–64); auto-scales down to fit all icons on screen',
            adjustment: new Gtk.Adjustment({
                lower: 24,
                upper: 64,
                step_increment: 2,
                page_increment: 8,
                value: settings.get_int('icon-size'),
            }),
        });
        settings.bind('icon-size', iconSizeRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        styleGroup.add(iconSizeRow);

        const opacityRow = new Adw.SpinRow({
            title: 'Background opacity (%)',
            subtitle: 'Transparency of the dock surface or 3D glass shelf (10–100)',
            adjustment: new Gtk.Adjustment({
                lower: 10,
                upper: 100,
                step_increment: 5,
                page_increment: 10,
                value: settings.get_int('background-opacity'),
            }),
        });
        settings.bind('background-opacity', opacityRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        styleGroup.add(opacityRow);

        styleGroup.add(createEnumComboRow(
            'Indicator accent color',
            'Color for running app dots and active focus highlights',
            settings,
            'accent-style',
            ACCENT_OPTIONS
        ));

        // Behavior & Items
        const behaviorGroup = new Adw.PreferencesGroup({
            title: 'Behavior and Shortcuts',
        });
        page.add(behaviorGroup);

        behaviorGroup.add(createEnumComboRow(
            'Click action',
            'Behavior when clicking a running, focused application',
            settings,
            'click-action',
            CLICK_OPTIONS
        ));

        const trashRow = new Adw.SwitchRow({
            title: 'Show Trash icon',
            subtitle: 'Display a Trash shortcut with live empty/full status',
        });
        settings.bind('show-trash', trashRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        behaviorGroup.add(trashRow);

        const appsBtnRow = new Adw.SwitchRow({
            title: 'Show Applications button',
            subtitle: 'Display the 9-dot application grid toggle at the end of the dock',
        });
        settings.bind('show-apps-button', appsBtnRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        behaviorGroup.add(appsBtnRow);

        const skipOverviewRow = new Adw.SwitchRow({
            title: 'Start on desktop instead of Overview',
            subtitle: 'Skip the Activities Overview when logging in (takes effect on next login)',
        });
        settings.bind('skip-startup-overview', skipOverviewRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        behaviorGroup.add(skipOverviewRow);

        // Reset
        const resetGroup = new Adw.PreferencesGroup();
        page.add(resetGroup);

        const resetRow = new Adw.ActionRow({
            title: 'Reset to defaults',
            subtitle: 'Restore all dock layout, theme, and behavior settings to their default values',
        });
        const resetButton = new Gtk.Button({
            label: 'Reset',
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        resetButton.connect('clicked', () => {
            for (const key of settings.settings_schema.list_keys())
                settings.reset(key);
            window.add_toast(new Adw.Toast({title: 'Defaults restored'}));
        });
        resetRow.add_suffix(resetButton);
        resetGroup.add(resetRow);
    }
}
