# Fedora Ubuntu Dock

A lightweight, standalone GNOME Shell extension that brings the classic **Ubuntu Dock** look and workflow to **Fedora Workstation**.

Built from scratch as clean ESM modules for **GNOME Shell 48–51** (tested against Fedora Linux 45 / GNOME Shell 51.2 tooling).

## Features

- **Ubuntu-style extended panel mode**: anchored to the left edge by default and stretched cleanly below GNOME's top bar, with optional floating compact mode.
- **Screen-edge placement**: left, bottom, or right.
- **Fixed mode & Intellihide**: keep the dock permanently visible (reserving struts so maximized windows never overlap) or enable intelligent auto-hide with an edge-hover trigger.
- **Running indicators**: up to 4 glowing dot indicators per app with selectable accent style — **Ubuntu Orange (`#E95420`)**, **Fedora Blue (`#3584E4`)**, or **Neutral White**.
- **Smart mouse interaction**:
  - Left-click to launch, focus, minimize (configurable), or cycle windows
  - Middle-click to open a new window
  - Scroll over a running app icon to cycle its windows
  - Right-click context menu (*New Window*, *Pin/Unpin*, *Quit*, *Dock Settings*)
- **Live Trash shortcut**: monitors `trash:///`, swaps between empty/full icons, opens Trash, and safely prompts via Nautilus D-Bus before emptying.
- **Show Applications button**: 9-dot grid button anchored at the end of the dock.
- **Multi-monitor support**: display on the primary monitor only or across all connected displays.
- **Automatic Overview integration**: hides while GNOME's Activities Overview is open so you never see duplicate docks.
- **Libadwaita Preferences UI**: full GTK4/Adwaita settings window with a one-click *Reset to Ubuntu defaults* action.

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

## Makefile Targets

| Command | Description |
| --- | --- |
| `make check` | Validates `metadata.json`, GSettings schema, and ESM syntax |
| `make build` | Compiles schemas and packages `dist/fedora-ubuntu-dock@danilo-salerno.github.io.shell-extension.zip` |
| `make install` | Builds and installs into `~/.local/share/gnome-shell/extensions/` |
| `make enable` / `make disable` | Enables or disables the extension via `gnome-extensions` |
| `make prefs` | Opens the Libadwaita preferences dialog |
| `make uninstall` | Removes the installed extension |
| `make clean` | Deletes build artifacts and compiled schemas |

## Configuration Keys

Schema: `org.gnome.shell.extensions.fedora-ubuntu-dock`

| Key | Default | Description |
| --- | --- | --- |
| `dock-position` | `'left'` | `'left'`, `'bottom'`, or `'right'` |
| `extend-panel` | `true` | Full-edge Ubuntu panel mode vs. floating compact dock |
| `dock-fixed` | `true` | Reserve screen space (`true`) or enable intellihide (`false`) |
| `icon-size` | `48` | Icon size in logical pixels (`24`–`64`) |
| `background-opacity` | `82` | Dock surface opacity percentage (`10`–`100`) |
| `click-action` | `'focus-or-minimize'` | `'focus-or-minimize'` or `'focus-or-cycle'` |
| `show-trash` | `true` | Show live Trash icon |
| `show-apps-button` | `true` | Show 9-dot Show Applications button |
| `accent-style` | `'ubuntu'` | `'ubuntu'`, `'fedora'`, or `'neutral'` |
| `monitor-mode` | `'primary'` | `'primary'` or `'all'` |

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).
