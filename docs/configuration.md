# Configuration, Architecture & Development

## GSettings Keys

Schema: `org.gnome.shell.extensions.shelf-dock` (open Preferences with `make prefs`).

| Key | Default | Description |
| --- | --- | --- |
| `dock-position` | `'bottom'` | `'bottom'`, `'left'`, or `'right'` |
| `dock-style` | `'shelf-3d-dark'` | Any of the 16 theme nicks listed in [docs/themes.md](themes.md) |
| `extend-panel` | `false` | Floating centered dock (`false`) vs. full-edge panel mode (`true`) |
| `dock-fixed` | `true` | Reserve screen space (`true`) or enable intellihide (`false`) |
| `hover-animation` | `true` | VSync-locked continuous wave magnification (`60–240 Hz`) |
| `follow-color-scheme` | `true` | Auto-switch Dark/Light theme pair with GNOME Quick Settings |
| `background-blur` | `true` | Live GPU `Shell.BlurEffect` in straight-edged `extend-panel` mode on flat/glass themes (paused in Overview) |
| `blur-radius` | `20` | Background blur radius in logical pixels (`4`–`40`) |
| `edge-margin` | `-1` | Distance in logical pixels from the screen edge in floating mode (`-1` keeps each theme's default; `0`–`48` overrides it) |
| `icon-size` | `48` | Preferred icon size in logical pixels (`24`–`64`), auto-scaled to fit |
| `background-opacity` | `84` | Dock surface / 3D shelf opacity percentage (`10`–`100`) |
| `click-action` | `'focus-or-cycle'` | `'focus-or-cycle'` or `'focus-or-minimize'` |
| `show-trash` | `true` | Show live 3D vector Trash icon |
| `show-apps-button` | `true` | Show native 3×3 Show Applications squircle |
| `accent-style` | `'system'` | `'system'` (live `org.gnome.desktop.interface` `accent-color` / `-st-accent-color`), `'neutral'`, `'blue'`, or `'orange'` |
| `monitor-mode` | `'primary'` | `'primary'` or `'all'` |
| `skip-startup-overview` | `true` | Open directly to the desktop instead of Overview on login |
| `shelf-angle` | `61` | Side bevel perspective angle in degrees for 3D shelves (`35`–`85`, live) |

## Shortcuts & Mouse Interactions

- **Left-click**: launch (or focus / cycle / minimize according to `click-action`)
- **`Ctrl` + Left-click** / **Middle-click**: open a new window (hides Overview)
- **Right-click**: native GNOME Shell `AppMenu` (*Open Windows*, *New Window*, `.desktop` actions, GPU launch, *Pin/Unpin*, *App Details*, *Quit*, *Dock Settings*)
- **Drag & drop**: reorder pinned favorites with live icon parting and glowing insertion bar; drag from Overview App Grid or unpinned running apps to pin; drag onto **Show Applications** to unpin
- **Scroll** over a running app: cycle its windows
- **`Super + 1–9`** / **`Ctrl + Super + 1–9`**: switch/launch or open a new window; **`Super + A`**: syncs active state on **Show Applications**

## Native GNOME Accessibility & Performance Notes

- **Fractional HiDPI (`1×–2×`)**: Cairo renderers derive pixel density from `get_surface_size() / height`, `resource_scale`, and `geometry_scale` (verified on `2880×1800 @ 120 Hz + VRR / 1.5×`).
- **Reduced Motion**: honors `org.gnome.desktop.interface` `enable-animations` (disables wave magnification and `urgent` hop).
- **High Contrast**: honors `org.gnome.desktop.a11y.interface` `high-contrast` on both `surface2d.js` and `shelf3d.js`.
- **Blur constraint**: Mutter's `Shell.BlurEffect` (`BACKGROUND` mode) ignores CSS `border-radius`, so blur is intentionally enabled only in straight-edged `extend-panel` mode to prevent rectangular corner bleed.
- **Notification badges without `libunity`**: on Fedora / Wayland setups where `libunity` is not installed, apps like Slack and Thunderbird do not emit `com.canonical.Unity.LauncherEntry` counts. Shelf Dock falls back to GNOME's `Main.messageTray` unread notification sources (reflecting active notifications in the top clock panel).

## Modules

| File | Responsibility |
| --- | --- |
| `extension.js` | Extension lifecycle, overview dash replacement, `follow-color-scheme` sync |
| `dock.js` | Core dock UI, layout metrics, HiDPI scale, `Shell.BlurEffect`, VSync-locked `Clutter.Timeline` wave loop, DND parting, `AppMenu`, live `.dash-label` tooltip |
| `shelf3d.js` | Cairo 3D perspective shelf renderer (Glass, Wood, Brushed Metal, Matte Shelf) |
| `surface2d.js` | Cairo flat & glass renderer (continuous squircles, optical fill, top-lip sheen, micro-noise grain, rim lighting) |
| `icons.js` | HiDPI Cairo vector icons for **Show Applications** and **Trash** |
| `badges.js` | `com.canonical.Unity.LauncherEntry` (`count`, `urgent`, `progress`) + native `Main.messageTray` unread fallback |
| `intellihide.js` | Overlap detection and edge-hover trigger for auto-hide mode |
| `trash.js` | Async `trash:///` GIO monitor & Nautilus D-Bus Empty Trash helper |
| `prefs.js` | Libadwaita Preferences UI with live Cairo theme previews |

## Architecture Diagram

![Shelf Dock runtime architecture](../assets/architecture.png)

Also available as a [vector SVG](../assets/architecture.svg) and [interactive HTML diagram](architecture.html).

## Development & Testing

```bash
make sync-docs  # sync version & theme counts from metadata.json + schema into README/docs/diagrams
make check      # metadata, strict schema, ESM syntax, geometry, and docs-sync checks
make build      # dist/shelf-dock@danilo-salerno.github.io.shell-extension.zip
make install  # install locally into ~/.local/share/gnome-shell/extensions/
make enable   # enable extension
make prefs    # open Libadwaita Preferences
```

Nested Wayland test session (GNOME Shell 49+) and live logs:

```bash
dbus-run-session -- gnome-shell --devkit --wayland
journalctl -f -o cat /usr/bin/gnome-shell
```

## Releasing & extensions.gnome.org

Versions are tracked via `version-name` in `metadata.json` (`version` is intentionally omitted because EGO manages the integer submission version).

1. Bump `version-name` in `metadata.json` and update `CHANGELOG.md`.
2. Commit and push to `main`, then create and push a matching tag (e.g. `v1.6.1`).
3. GitHub Actions validates the tag, runs `make check && make build`, publishes a GitHub Release with the `.zip`, and uploads the bundle to extensions.gnome.org (when `EGO_USERNAME` and `EGO_PASSWORD` repository secrets are set).

> **Note on EGO page content:** extensions.gnome.org reads only `name`, `description`, `shell-version`, `url`, and `version-name` from `metadata.json`. Long-form description text and screenshots (e.g. `assets/ego-hero-dark.png`) must be updated manually in the EGO web editor.
