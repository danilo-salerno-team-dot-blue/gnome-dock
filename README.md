# Fedora Ubuntu Dock

A lightweight, standalone GNOME Shell extension that brings **Ubuntu Dock** styling to **Fedora Workstation** — centered at the **bottom by default** with authentic padding and spacing, plus optional **3D Glass Shelf (macOS Leopard)** and **elementary OS** visual themes.

Built from scratch as clean ESM modules for **GNOME Shell 48–51** (tested against Fedora Linux 45 / GNOME Shell 51.2 tooling).

## Visual Themes

Switch themes anytime from the Libadwaita Preferences window (`make prefs`):

1. **Ubuntu Dock (default)** — dark translucent Yaru-inspired pill (`rgba(29, 29, 32, alpha)`), balanced inner padding, rounded `12px` squircle hover/focus tiles, crisp orange `#E95420` running dots cleanly tucked below each icon, and a subtle divider before Trash / Show Applications.
2. **3D Glass Shelf (macOS Leopard)** — true Cairo-rendered perspective trapezoid glass shelf with multi-stop frosted reflections, subtle diagonal gloss highlight, chamfered metallic front lip bevel, contact shadow, and luminous orb running indicators resting right on the shelf edge. Works on bottom, left, and right edges.
3. **elementary OS (Plank frosted)** — sleek low-profile translucent bar nestled close to the edge with a crisp specular top glass edge, minimal pill focus indicators, and tactile hover bounce.

## Features

- **Bottom-centered by default**, with left/right placement and optional full-edge panel mode.
- **Icon hover lift & magnification**: smooth bottom-anchored zoom and elevation (`hover-animation`).
- **Fixed mode & Intellihide**: reserve screen space (`affectsStruts`) or automatically tuck behind overlapping windows with an edge-hover trigger.
- **Running indicators**: up to 4 indicator dots per app with **Ubuntu Orange (`#E95420`)**, **Fedora Blue (`#3584E4`)**, or **Neutral White** accents.
- **Smart mouse interaction**:
  - Left-click to launch, focus, minimize (configurable), or cycle windows
  - Middle-click to open a new window
  - Scroll over a running app icon to cycle its windows
  - Right-click context menu (*New Window*, *Pin/Unpin*, *Quit*, *Dock Settings*)
- **Live Trash shortcut**: monitors `trash:///`, swaps between empty/full icons, opens Trash, and safely prompts via Nautilus D-Bus before emptying.
- **Show Applications button**: 9-dot grid button anchored after the separator.
- **Multi-monitor support**: primary monitor only or all connected displays.
- **Automatic Overview integration**: hides while GNOME's Activities Overview is open so you never see duplicate docks.

## Compatibility

- GNOME Shell **48, 49, 50, 51**
- Fedora Workstation (Wayland and X11)

> **Note:** If you currently have **Dash to Dock** enabled, disable it before enabling **Fedora Ubuntu Dock** so the two docks do not overlap on screen.

## Installation on Fedora

```bash
git clone https://github.com/danilo-salerno-team-dot-blue/fedora-ubuntu-dock.git
cd fedora-ubuntu-dock
make check
make install
```

On Wayland, log out and log back in so GNOME Shell discovers the newly installed extension, then enable it:

```bash
make enable
```

Open preferences anytime with:

```bash
make prefs
```

## Configuration Keys

Schema: `org.gnome.shell.extensions.fedora-ubuntu-dock`

| Key | Default | Description |
| --- | --- | --- |
| `dock-position` | `'bottom'` | `'bottom'`, `'left'`, or `'right'` |
| `dock-style` | `'ubuntu'` | `'ubuntu'`, `'shelf-3d'`, or `'elementary'` |
| `extend-panel` | `false` | Centered floating dock (`false`) vs. full-edge panel mode (`true`) |
| `dock-fixed` | `true` | Reserve screen space (`true`) or enable intellihide (`false`) |
| `hover-animation` | `true` | Smooth hover lift and icon magnification |
| `icon-size` | `48` | Icon size in logical pixels (`24`–`64`) |
| `background-opacity` | `84` | Dock surface / 3D glass opacity percentage (`10`–`100`) |
| `click-action` | `'focus-or-minimize'` | `'focus-or-minimize'` or `'focus-or-cycle'` |
| `show-trash` | `true` | Show live Trash icon |
| `show-apps-button` | `true` | Show 9-dot Show Applications button |
| `accent-style` | `'ubuntu'` | `'ubuntu'`, `'fedora'`, or `'neutral'` |
| `monitor-mode` | `'primary'` | `'primary'` or `'all'` |

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).
