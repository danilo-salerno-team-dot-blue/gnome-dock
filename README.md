# GNOME Dock

![GNOME Dock — 3D Glass Shelf Dark](assets/ego-hero-dark.png)

A lightweight, native-feeling desktop dock extension for **GNOME Shell 48–51** (tested on Fedora Linux 45 / GNOME Shell 51.2, `2880×1800 @ 120 Hz + VRR / 1.5×`). It cleanly replaces the built-in Overview dash with **native Adwaita chrome**, **live system accent & Light/Dark sync**, **VSync-locked wave magnification**, and **24 Dark & Light themes** rendered in HiDPI Cairo.

[![GNOME Extensions](https://img.shields.io/badge/GNOME%20Extensions-Install%20GNOME%20Dock-4A86CF?style=flat-square&logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/12563/gnome-dock/)

## At a Glance

| Category | Highlights |
| --- | --- |
| **Themes (24 / 12 families)** | 3D perspective shelves (Glass, Wood, Brushed Metal, Matte Adwaita) + flat/glass styles (Adwaita, Frosted, macOS Liquid Glass, Ubuntu Yaru, elementary OS, COSMIC, Fluent / Mica, Floating Minimal) — each in Dark & Light |
| **Native GNOME Integration** | Matches `.dash-label` tooltips, `#e01b24` badges, live `accent-color` (all 9 GNOME accents), `follow-color-scheme` auto Dark/Light, Reduced Motion (`enable-animations`), and High Contrast borders |
| **Motion & HiDPI** | VSync-locked `Clutter.Timeline` continuous wave magnification (`60–240 Hz`), zero-layout `120 Hz` loop, live drag-and-drop parting & insertion bar, exact fractional scaling (`1×–2×`) |
| **Badges & Task Progress** | Combined `com.canonical.Unity.LauncherEntry` D-Bus + native `Main.messageTray` unread badges (`99+`), `3 px` download/copy progress bar, subtle `urgent` hop |
| **Layout & Productivity** | Bottom / Left / Right, floating or full-edge panel, fixed struts or intellihide, multi-monitor (`primary` / `all`), native `AppMenu`, `Super + 1–9`, scroll-to-cycle, live vector **Trash** & **Show Applications** |

## Screenshots

> For the [extensions.gnome.org](https://extensions.gnome.org/extension/12563/gnome-dock/) listing page, upload **`assets/ego-hero-dark.png`** as the clean primary showcase screenshot (single **3D Glass Shelf Dark** hero).

![GNOME Dock theme showcase](assets/showcase.png)

| Theme | Preview |
| --- | --- |
| **Modern Liquid Glass & Vector Icons** (`surface2d.js`, `icons.js`) | ![Modern Liquid Glass and Vector Icons Preview](assets/modern-themes-preview.png) |
| **3D Glass Shelf (Dark, default)** | ![3D Glass Shelf Dark](assets/shelf-3d-dark.png) |
| **3D Glass Shelf (Light)** | ![3D Glass Shelf Light](assets/shelf-3d-light.png) |
| **3D Wooden Shelf (Dark Walnut)** | ![3D Wooden Shelf Dark Walnut](assets/shelf-wood-dark.png) |
| **3D Wooden Shelf (Light Oak)** | ![3D Wooden Shelf Light Oak](assets/shelf-wood-light.png) |
| **3D Matte Adwaita (Dark)** | ![3D Matte Adwaita Dark](assets/shelf-adwaita-dark.png) |
| **3D Matte Adwaita (Light)** | ![3D Matte Adwaita Light](assets/shelf-adwaita-light.png) |
| **Adwaita Dark** (`classic`) | ![Adwaita Dark](assets/adwaita-dark.png) |
| **Adwaita Light** (`adwaita-light`) | ![Adwaita Light](assets/adwaita-light.png) |
| **Frosted Glass (Dark)** (`frosted`) | ![Frosted Glass Dark](assets/frosted-glass.png) |
| **Frosted Glass (Light)** (`frosted-light`) | ![Frosted Glass Light](assets/frosted-light.png) |

## Visual Themes

Switch themes anytime from the Libadwaita Preferences window (`make prefs`):

1. **3D Glass Shelf (Dark, default)** — smoked Adwaita charcoal-slate perspective shelf rendered in Cairo (`shelf3d.js`) with a `~61°` Leopard bevel angle, symmetrical center-lit glass sheen, grounded per-icon contact shadows, LED reflection flares, receding dashed crosswalk separator, sleek `7–9 px` anodized front lip, and centered glowing orb indicators. Works on bottom, left, and right edges.
2. **3D Glass Shelf (Light)** — brushed frosted silver-gray Leopard perspective shelf tuned for vanilla Adwaita light palettes, with the same `~61°` bevel geometry, symmetrical sheen, contact shadows, receding dashed separator, chamfered aluminum-glass front lip, and high-contrast orb running indicators.
3. **3D Wooden Shelf (Dark Walnut & Light Oak)** (`shelf-wood-dark`, `shelf-wood`) — oiled walnut and Scandinavian honeyed oak planks with procedural wavy wood grain, chamfered front bevel lip, and carved crosswalk separators.
4. **3D Brushed Metal (Space Black & Silver Aluminum)** (`shelf-metal-dark`, `shelf-metal-light`) — procedural anodized aluminum striations with crisp chamfered metallic sheen.
5. **3D Matte Adwaita (Dark & Light)** (`shelf-adwaita-dark`, `shelf-adwaita-light`) — same `~61°` 3D shelf silhouette with a completely matte Libadwaita surface (no glass reflections, glare, or grain).
6. **Adwaita Dark & Light** (`classic`, `adwaita-light`) — clean modern GNOME 51 pill docks using native `#dash` charcoal (`#38383b`) and light snow (`#f6f5f4`) palettes.
7. **Frosted Glass (Dark & Light)** (`frosted`, `frosted-light`) — translucent low-profile glass bars with a uniform hairline rim and soft gradient.
8. **COSMIC (Dark & Light)** (`cosmic-dark`, `cosmic-light`) — System76-inspired architectural corners (`11 px` radius), accent-tinted hairline border, and horizontal pill indicators.
9. **Fluent / Mica (Dark & Light)** (`fluent-dark`, `fluent-light`) — Windows 11-inspired acrylic bar, rounded-square tiles, and centered dash bar indicators (`14×3 / 6×3 px`).
10. **elementary OS (Dark & Light)** (`elementary-dark`, `elementary-light`) — Pantheon-inspired `9 px` frosted tray with Granite bevel highlight, `9 px` floating lift, and tactile rounded-square Show Apps tile.
11. **macOS Liquid Glass (Dark & Light)** (`macos-dark`, `macos-light`) — modern macOS smoked / airy translucent capsule with generous squircle corners, frameless hover magnification, thin hairline separator, and `4×4 px` running dots.
12. **Ubuntu Yaru (Dark & Light)** (`yaru-dark`, `yaru-light`) — clean `ubuntu-dock` style surface, `12 px` corners, and airy side padding that follows your selected accent color.
13. **Floating Minimal (Dark & Light)** (`minimal-dark`, `minimal-light`) — zero background or border; icons and crisp high-contrast indicator dots float straight on the wallpaper.

## Features

- **True Overview replacement**: hides GNOME's original Overview dash cleanly (while reserving matching bottom clearance in Overview) and restores the original dash on `disable()`.
- **Tight Leopard-style layout & dedicated dot lane**: icons stay evenly spaced (`6 px` visual gap at normal sizes, `4 px` compact) with running dots always in their own lane outside the button so they never overlap icons.
- **VSync-locked continuous macOS fisheye wave magnification**: no `St.ScrollView` clipping around app icons; a compositor frame-clock `Clutter.Timeline` with **dt-normalized exponential damping** (`60–240 Hz`) smoothly elevates, magnifies, and symmetrically pushes neighbors apart using immutable rest bounds — **zero layout passes, zero allocations** in the hot loop.
- **Dedicated Cairo surface & icon renderers (`shelf3d.js`, `surface2d.js`, `icons.js`)**: continuous Apple squircles, multi-stop optical fills, curved top-lip glass sheen, dual-layer Fresnel rims, procedural wood/metal/glass 3D shelves, a custom **Launchpad 3×3 jewel-tinted squircle** (with active blue glow ring), and a **3D frosted brushed-silver Trash** with live crumpled paper balls.
- **Live GPU background blur (`Shell.BlurEffect`, `BACKGROUND` mode)**: active in straight-edged `extend-panel` mode on flat/glass themes (Mutter's `Shell.BlurEffect` ignores CSS `border-radius`, so floating rounded squircles and 3D shelves stay razor-clean without rectangular corner bleed); automatically suspended inside GNOME's already-blurred Overview.
- **Exact fractional HiDPI scaling (`1×–2×`)**: renders Cairo surfaces from actual physical pixel ratios (`get_surface_size() / height`, `resource_scale`, `geometry_scale`) — verified on `2880×1800 @ 120 Hz + VRR / 1.5×`.
- **Native GNOME 51 / Libadwaita chrome**: `.dash-label` floating tooltip pill (`rgba(0, 0, 0, 0.90)`, `999 px` radius, live-tracked during magnification), Adwaita `#e01b24` unread badges, live `org.gnome.desktop.interface` `accent-color` sync (all 9 GNOME accents), `follow-color-scheme` auto Dark/Light toggle, Reduced Motion (`enable-animations`), and High Contrast borders across all 24 themes.
- **Bottom-centered by default**, with left/right placement and optional full-edge panel mode.
- **Fixed mode & Intellihide**: reserve screen space (`affectsStruts`) or automatically tuck behind overlapping windows (ignoring `skip_taskbar` helper windows) with an edge-hover trigger.
- **Running indicators**: up to 4 indicator dots per app with **System accent** (`-st-accent-color`, default), **Neutral White**, **Blue**, or **Orange** (`#ED5B00`).
- **Smart mouse interaction**:
  - Left-click to launch (with subtle launch hop), focus, cycle windows (default), or minimize (configurable)
  - `Ctrl` + Left-click or Middle-click to open a new window (hides Overview)
  - Drag pinned favorites to reorder, drag from the Overview App Grid (or unpinned running apps) to pin, or drag a favorite onto Show Applications to unpin
  - Scroll over a running app icon to cycle its windows
  - Native GNOME Shell `AppMenu` on right-click (*Open Windows*, *New Window*, `.desktop` actions, Discrete/Integrated GPU launch, *Pin/Unpin*, *App Details*, *Quit*, and *Dock Settings*)
- **Keyboard shortcuts**: native `Super + 1–9` (switch/launch), `Ctrl + Super + 1–9` (new window), and `Super + A` (Show Applications active state synced).
- **Unread badges, download progress & urgent hop**: listens to both `com.canonical.Unity.LauncherEntry` D-Bus (`count`, `count-visible`, `urgent`, `progress`, `progress-visible`) and GNOME's native `Main.messageTray` (`badges.js`), rendering Adwaita `#e01b24` pill counts (`99+` cap), a sleek `3 px` accent progress bar under active downloads/copies, and a gentle single hop on `urgent` (respecting `enable-animations`).
- **Live Trash shortcut**: asynchronously monitors `trash:///`, renders a custom 3D frosted brushed-silver wastebasket (`icons.js`) that fills with crumpled paper balls when non-empty, opens Trash, and prompts via Nautilus D-Bus before emptying.
- **Show Applications button**: custom HiDPI Launchpad 3×3 jewel-tinted squircle icon (`icons.js`) with an accent glow ring when the App Grid is open.
- **Accessibility**: `accessible_name` labels on app, Trash, and Show Applications buttons for screen readers (Orca).
- **Multi-monitor support**: primary monitor only or all connected displays.

## Modules

| File | Responsibility |
| --- | --- |
| `extension.js` | Extension lifecycle, overview dash replacement, GSettings live/rebuild listeners |
| `dock.js` | Core dock UI, layout metrics, fractional HiDPI scale, `Shell.BlurEffect`, VSync-locked `Clutter.Timeline` wave magnification, DND, AppMenu, live tooltip tail |
| `shelf3d.js` | Cairo 3D perspective shelf renderer (Glass, Wood, Brushed Metal, Matte Adwaita) |
| `surface2d.js` | Cairo flat & Liquid Glass renderer (Apple continuous squircles, optical fill, top-lip sheen, dual-layer Fresnel rims) |
| `icons.js` | HiDPI Cairo vector icons for Launchpad (`Show Applications`) and frosted brushed-silver `Trash` |
| `badges.js` | `com.canonical.Unity.LauncherEntry` D-Bus unread badge monitor |
| `intellihide.js` | Overlap detection and edge-hover trigger for auto-hide mode |
| `trash.js` | Async `trash:///` GIO monitor & Nautilus D-Bus Empty Trash helper |
| `prefs.js` | Libadwaita Preferences UI with live Cairo theme swatch previews |

## Architecture

![GNOME Dock runtime architecture](assets/architecture.png)

Generated with [Archify](https://github.com/tt-a1i/archify) — also available as a [vector SVG](assets/architecture.svg) and a standalone [interactive HTML diagram](docs/architecture.html) (open locally in any browser; press `Shift+E` for Direct Edit).

## Compatibility

- GNOME Shell **48, 49, 50, 51**
- Wayland and X11

> **Note:** Disable other dock extensions (such as Dash to Dock) before enabling **GNOME Dock** so two docks do not overlap on screen.

## Installation

```bash
git clone https://github.com/danilo-salerno-team-dot-blue/gnome-dock.git
cd gnome-dock
make check
make install
```

Or install the built `.zip` directly with GNOME's CLI (or download a release zip from GitHub Releases):

```bash
gnome-extensions install --force dist/gnome-dock@danilo-salerno.github.io.shell-extension.zip
```

On Wayland, log out and log back in so GNOME Shell discovers or reloads the extension, then enable it (or toggle it inside the **Extensions** app):

```bash
make enable
make prefs
```

To test changes on Wayland without logging out, run an isolated nested session (GNOME Shell 49+):

```bash
dbus-run-session -- gnome-shell --devkit --wayland
```

To inspect runtime logs while testing:

```bash
journalctl -f -o cat /usr/bin/gnome-shell
```

## Configuration Keys

Schema: `org.gnome.shell.extensions.gnome-dock`

| Key | Default | Description |
| --- | --- | --- |
| `dock-position` | `'bottom'` | `'bottom'`, `'left'`, or `'right'` |
| `dock-style` | `'shelf-3d-dark'` | 24 themes: `'shelf-3d(-dark)'`, `'shelf-wood(-dark)'`, `'shelf-metal-dark/-light'`, `'shelf-adwaita-dark/-light'`, `'classic'`, `'adwaita-light'`, `'frosted(-light)'`, `'macos-dark/-light'`, `'yaru-dark/-light'`, `'elementary-dark/-light'`, `'cosmic-dark/-light'`, `'fluent-dark/-light'`, `'minimal-dark/-light'` |
| `extend-panel` | `false` | Centered floating dock (`false`) vs. full-edge panel mode (`true`) |
| `dock-fixed` | `true` | Reserve screen space (`true`) or enable intellihide (`false`) |
| `hover-animation` | `true` | VSync-locked continuous macOS fisheye wave magnification |
| `follow-color-scheme` | `true` | Auto-switch active theme between Dark and Light with GNOME Quick Settings |
| `background-blur` | `true` | Live GPU `Shell.BlurEffect` in straight-edged `extend-panel` mode on flat/glass themes (paused in Overview) |
| `blur-radius` | `20` | Background blur radius in logical pixels (`4`–`40`) |
| `icon-size` | `48` | Preferred icon size in logical pixels (`24`–`64`), auto-scaled to fit |
| `background-opacity` | `84` | Dock surface / 3D glass opacity percentage (`10`–`100`) |
| `click-action` | `'focus-or-cycle'` | `'focus-or-cycle'` or `'focus-or-minimize'` |
| `show-trash` | `true` | Show live 3D vector Trash icon |
| `show-apps-button` | `true` | Show Launchpad 3×3 Show Applications icon |
| `accent-style` | `'system'` | `'system'` (`-st-accent-color`), `'neutral'`, `'blue'`, or `'orange'` |
| `monitor-mode` | `'primary'` | `'primary'` or `'all'` |
| `skip-startup-overview` | `true` | Open directly to the desktop instead of Overview on login |

## Releasing

Versions are tracked via `version-name` in `metadata.json` (`version` is intentionally omitted because extensions.gnome.org assigns and manages the integer submission version).

1. Update `version-name` in `metadata.json` and add an entry to `CHANGELOG.md`.
2. Commit and push to `main`, then create and push a matching tag (e.g. `v0.18.0`).
3. GitHub Actions validates the tag against `metadata.json`, runs `make check && make build`, publishes a GitHub Release with `gnome-dock@danilo-salerno.github.io.shell-extension.zip` attached, and uploads the bundle directly to extensions.gnome.org.

To enable automatic uploads to extensions.gnome.org, configure these two GitHub repository secrets once:

```bash
gh secret set EGO_USERNAME -R danilo-salerno-team-dot-blue/gnome-dock
gh secret set EGO_PASSWORD -R danilo-salerno-team-dot-blue/gnome-dock
```

If those secrets are not set, the release workflow still publishes the GitHub Release and skips the EGO upload with a warning.

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).
