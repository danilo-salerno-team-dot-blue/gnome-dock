# Shelf Dock

![Shelf Dock — 3D Glass Shelf Dark](assets/ego-hero-dark.png)

A lightweight, independent desktop dock extension for **GNOME Shell 48–51** (tested on Fedora Linux 45 / GNOME Shell 51.2, `2880×1800 @ 120 Hz + VRR / 1.5×`). It replaces the built-in Overview dash with **native shell styling**, **live system accent & Light/Dark sync**, **VSync-locked wave magnification**, and **24 Dark & Light themes** rendered in HiDPI Cairo.

[![Install on GNOME Extensions](https://img.shields.io/badge/GNOME%20Extensions-Install%20Shelf%20Dock-4A86CF?style=flat-square&logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/12563/shelf-dock/)
[![Latest Release](https://img.shields.io/github/v/tag/danilo-salerno-team-dot-blue/shelf-dock?style=flat-square&label=version)](https://github.com/danilo-salerno-team-dot-blue/shelf-dock/releases)
[![License: GPL v3+](https://img.shields.io/badge/license-GPLv3%2B-blue?style=flat-square)](LICENSE)

## At a Glance

| Area | What you get |
| --- | --- |
| **Themes** | **24 themes / 12 Dark & Light families** — 3D Glass, Wood, Brushed Metal, Matte Shelf, Classic, Frosted, Liquid Glass, Neutral Dock, Slate Tray, Sharp Corners, Acrylic Bar, Floating Minimal |
| **Native Integration** | Matches shell `.dash-label` tooltip pills and badges, live `accent-color` (all 9 system accents), `follow-color-scheme` auto Dark/Light, Reduced Motion (`enable-animations`), High Contrast borders |
| **Motion & HiDPI** | VSync-locked `Clutter.Timeline` wave magnification (`60–240 Hz`), zero-layout `120 Hz` loop, live drag-and-drop icon parting & glowing insertion bar, exact fractional scaling (`1×–2×`) |
| **Badges & Progress** | `LauncherEntry` D-Bus (`count`, `urgent`, `progress`) + native `Main.messageTray` unread fallback, `3 px` download/copy progress bar, subtle `urgent` hop |
| **Layout & Control** | Bottom / Left / Right, floating or full-edge panel, configurable `edge-margin` (`0–48 px`), fixed struts or intellihide, multi-monitor, native `AppMenu`, `Super + 1–9`, scroll-to-cycle, vector **Trash** & **Show Applications** |

## Quick Install

- **From GNOME Extensions** *(recommended)*: [extensions.gnome.org/extension/12563/shelf-dock](https://extensions.gnome.org/extension/12563/shelf-dock/)
- **From source:**

```bash
git clone https://github.com/danilo-salerno-team-dot-blue/shelf-dock.git
cd shelf-dock
make check && make install
```

On Wayland, log out and log back in once so GNOME Shell discovers the extension, then run `make enable` and `make prefs`.

> **Compatibility:** GNOME Shell **48, 49, 50, 51** on Wayland and X11. Disable other dock extensions so two docks do not overlap.

## Theme Preview

![Shelf Dock theme showcase](assets/showcase.png)

See [docs/themes.md](docs/themes.md) for the full 24-theme catalog, individual previews, and modern Cairo surface showcase.

## Documentation

| Document | Contents |
| --- | --- |
| **[docs/themes.md](docs/themes.md)** | Full catalog of all 12 families / 24 Dark & Light themes and screenshot gallery |
| **[docs/configuration.md](docs/configuration.md)** | All 17 GSettings keys, shortcuts, accessibility & blur notes, module map, development & releasing |
| **[docs/architecture.html](docs/architecture.html)** | Interactive runtime architecture diagram ([SVG](assets/architecture.svg) · [PNG](assets/architecture.png)) |
| **[CHANGELOG.md](CHANGELOG.md)** | Release history (`v1.3.1`) |

## Disclaimer

**Shelf Dock** is an independent community project and is **not affiliated with, endorsed by, or sponsored by the GNOME Foundation** or any operating system vendor. All extension source code, Cairo surfaces, icons, and theme artwork in this repository are original; `assets/architecture.svg` and `docs/architecture.html` embed **JetBrains Mono** under the SIL Open Font License 1.1 (full copyright notice and license text are included in those files).

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).
