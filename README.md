# GNOME Dock

A lightweight, standalone GNOME Shell extension that replaces the built-in Overview dash with a sleek configurable desktop dock — centered at the bottom by default, with responsive icon scaling and multiple visual themes including **3D Glass Shelf (Light & Dark)**.

Built as clean ESM modules for **GNOME Shell 48–51** (tested on Fedora Linux 45 / GNOME Shell 51.2).

## Visual Themes

Switch themes anytime from the Libadwaita Preferences window (`make prefs`):

1. **Classic Dark (default)** — dark translucent surface with balanced inner padding, rounded squircle hover/focus tiles, crisp running dot indicators beneath each icon, and a subtle divider before Trash / Show Applications.
2. **3D Glass Shelf (Light)** — Cairo-rendered perspective trapezoid glass shelf with multi-stop frosted reflections, subtle diagonal gloss highlight, chamfered metallic front lip bevel, contact shadow, and luminous orb running indicators. Works on bottom, left, and right edges.
3. **3D Glass Shelf (Dark)** — smoked obsidian glass variant of the 3D perspective shelf with cool specular edge highlights, dark anodized front bevel lip, deep contact shadow, and glowing orb indicators tuned for dark wallpapers.
4. **Frosted Minimal** — sleek low-profile frosted bar nestled close to the edge with a crisp top highlight edge, minimal pill focus indicators, and tactile hover bounce.

## Features

- **True Overview replacement**: hides GNOME's original Overview dash cleanly (while reserving matching bottom clearance in Overview) and stays visible without duplicate docks or flickering, restoring the original dash on `disable()`.
- **Responsive auto-scaling icons**: automatically scales icon size and spacing down when you have many pinned/running apps so the entire dock, separator, Trash, and Show Applications button always fit cleanly inside your monitor.
- **Bottom-centered by default**, with left/right placement and optional full-edge panel mode.
- **Icon hover lift & magnification**: smooth base-anchored zoom and elevation (`hover-animation`).
- **Fixed mode & Intellihide**: reserve screen space (`affectsStruts`) or automatically tuck behind overlapping windows with an edge-hover trigger.
- **Running indicators**: up to 4 indicator dots per app with **Orange (`#E95420`)**, **Blue (`#3584E4`)**, or **Neutral White** accents.
- **Smart mouse interaction**:
  - Left-click to launch, focus, minimize (configurable), or cycle windows
  - Middle-click to open a new window
  - Scroll over a running app icon to cycle its windows
  - Right-click context menu (*New Window*, *Pin/Unpin*, *Quit*, *Dock Settings*)
- **Live Trash shortcut**: monitors `trash:///`, swaps between empty/full icons, opens Trash, and prompts via Nautilus D-Bus before emptying.
- **Show Applications button**: 9-dot grid button anchored after the separator.
- **Multi-monitor support**: primary monitor only or all connected displays.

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

Or install the built `.zip` directly with GNOME's CLI:

```bash
gnome-extensions install --force dist/gnome-dock@danilo-salerno.github.io.shell-extension.zip
```

On Wayland, log out and log back in so GNOME Shell discovers the newly installed extension, then enable it (or toggle it inside the **Extensions** app):

```bash
make enable
make prefs
```

## Configuration Keys

Schema: `org.gnome.shell.extensions.gnome-dock`

| Key | Default | Description |
| --- | --- | --- |
| `dock-position` | `'bottom'` | `'bottom'`, `'left'`, or `'right'` |
| `dock-style` | `'classic'` | `'classic'`, `'shelf-3d'`, `'shelf-3d-dark'`, or `'frosted'` |
| `extend-panel` | `false` | Centered floating dock (`false`) vs. full-edge panel mode (`true`) |
| `dock-fixed` | `true` | Reserve screen space (`true`) or enable intellihide (`false`) |
| `hover-animation` | `true` | Smooth hover lift and icon magnification |
| `icon-size` | `48` | Preferred icon size in logical pixels (`24`–`64`), auto-scaled to fit |
| `background-opacity` | `84` | Dock surface / 3D glass opacity percentage (`10`–`100`) |
| `click-action` | `'focus-or-minimize'` | `'focus-or-minimize'` or `'focus-or-cycle'` |
| `show-trash` | `true` | Show live Trash icon |
| `show-apps-button` | `true` | Show 9-dot Show Applications button |
| `accent-style` | `'orange'` | `'orange'`, `'blue'`, or `'neutral'` |
| `monitor-mode` | `'primary'` | `'primary'` or `'all'` |

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).
