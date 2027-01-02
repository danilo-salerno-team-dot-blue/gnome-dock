# Changelog

All notable changes to **GNOME Dock** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/) via `version-name` in `metadata.json`.

## [1.6.2] - 2027-01-02

### Changed
- **Refined *Frosted Glass Dark* (`surface2d.js`)**: deepened the upper smoked-glass tint (`0.16, 0.18, 0.23 → 0.10, 0.11, 0.16`) and toned down its combined top `sheen` (`0.09`), `caustic` (`0.05`), and `fresnelTop` (`0.24`) highlights so it sits cleanly alongside *Liquid Glass Dark* without a bright milky upper band. All other 15 themes remain unchanged.

## [1.6.1] - 2027-01-02

### Changed
- **Refined all Light themes to cool satin silver / slate glass (`shelf3d.js`, `surface2d.js`)**: eliminated milky, blinding near-white fills (`0.90–1.00`) and harsh creases across *3D Glass Light*, *3D Metal Light*, *3D Matte Light*, *3D Wood Light*, *Liquid Light*, *Frosted Light*, and *Classic Light*. Lowered surface luminance into balanced silver-slate tones with gentler Fresnel rims and airier translucency so every Light theme looks refined and comfortable even over dark wallpapers.

## [1.6.0] - 2027-01-02

### Added
- **Live 3D shelf perspective angle slider (`shelf-angle`)**: adjust the 3D shelf bevel angle directly from *Preferences → Appearance* (`35°–85°`, default `61°`) with instant live updates in Cairo (`shelf3d.js`, `dock.js`, `extension.js`, `prefs.js`, GSettings schema). Etched seam separators automatically track the exact vanishing point across the entire range.

## [1.5.5] - 2027-01-02

### Changed
- **Richer translucency, glass refraction & specular highlights (`shelf3d.js`, `surface2d.js`)**:
  - Opened translucency on *3D Glass* (`Dark` & `Light`) and added subtle frosted-airiness on *3D Matte* so wallpaper hues shine naturally through the shelf, plus a delicate inner refraction highlight just behind the front bevel crease on glossy 3D shelves.
  - Tuned *Liquid Glass*, *Frosted Glass*, and *Classic* (`Dark` & `Light`) in `surface2d.js` with airier optical fills, crisper Fresnel specular rims, and a gentle horizontal caustic glow along the upper glass band.

## [1.5.4] - 2027-01-02

### Changed
- **Calibrated bottom 3D shelf bevel to `~61°` (`shelf3d.js`)**: tuned `inset` from `deckH * 0.80` (`~51°`) to `deckH * 0.55` (`~61.2°`), matching the documented geometry and keeping etched seam separators aligned to the exact vanishing point automatically.

## [1.5.3] - 2027-01-02

### Changed
- **Trademark-clean runtime polish (`icons.js`, `dock.js`, `stylesheet.css`)**: renamed internal helper `drawLaunchpadIcon` to `drawAppGridIcon` and reworded the remaining resize handle CSS comment so runtime code, CSS, metadata, and docs are free of third-party product references.

## [1.5.2] - 2027-01-02

### Changed
- **Code cleanup & EGO lifecycle hardening (`shelf3d.js`, `surface2d.js`, `windowPreviews.js`, `dock.js`, `prefs.js`)**:
  - Extracted shared `getGrooveColors()` helper in `shelf3d.js` for bottom and vertical 3D etched seams and removed 8 unused legacy `rung` palette entries.
  - Removed unused `accentRgb` plumbing from `surface2d.js`, `dock.js`, and `prefs.js` (`icons.js` keeps its active accent color).
  - Tracked deferred preview `GLib.idle_add` destruction callbacks in `windowPreviews.js` via `flushPendingPreviewDestroys()` so `dock.js` cancels and destroys any pending menu cleanly on disable/reload with zero idle or actor leaks.

## [1.5.1] - 2027-01-02

### Fixed
- **Resize handle overlapping dock icons (`dock.js`, `stylesheet.css`)**: placed `_resizeHandle` below `_contentBox` (`insert_child_below`) with a slim `5 px` hit edge and hidden-at-rest `2×32 px` grip so it never renders a white bar across icons or steals clicks. Dragging any dock separator also continues to resize cleanly.
- **`st_widget_get_theme_node` warnings on preview close (`windowPreviews.js`)**: stopped detaching `menu.actor` from `Main.uiGroup` before `menu.destroy()` and deferred destruction via `GLib.idle_add` so `PopupMenu`/`BoxPointer` finish closing while still on-stage.

## [1.5.0] - 2027-01-02

### Added
- **Live window previews on hover (`windowPreviews.js`, `dock.js`)**: hovering any running app (including single-window apps) now shows a non-grabbing live `Clutter.Clone` thumbnail preview after a short `280 ms` delay, with a `220 ms` grace period so you can move into the card to focus or close the window seamlessly. Moving to another icon swaps previews smoothly, and click behavior remains unchanged.

### Fixed
- **GNOME 48–51 `St.BoxLayout` compatibility (`windowPreviews.js`)**: replaced deprecated `vertical: true/false` flags with `orientation: Clutter.Orientation.VERTICAL / HORIZONTAL`, guarded minimized/zero-size window actors with a clean fallback icon, and prevented duplicate cleanup on menu destroy.

## [1.4.1] - 2027-01-02

### Fixed
- **Notification badges on Fedora / GNOME 47–51 without `libunity` (`badges.js`)**: hardened the `Main.messageTray` fallback to resolve app IDs via `source.policy.id`, `_appId`, and `source.title` (not only `source.app`), listen to `notification-added` and `notification-removed` in addition to `notify::count`, normalize cross-source tray matching, fall back to `source.notifications.length` when `count` is missing, and preserve tray unread counts when Unity only reports `progress` or `urgent`.

## [1.4.0] - 2027-01-02

### Changed
- **Curated theme catalog (`4 3D + 4 2D = 8 families / 16 themes`)**: kept all four 3D shelves (*Glass*, *Wooden*, *Brushed Metal*, *Matte*) and streamlined the 2D themes to the four most cohesive and distinct styles for vanilla GNOME (*Classic*, *Frosted Glass*, *Liquid Glass*, and *Floating Minimal*), removing *Neutral Dock*, *Slate Tray*, *Sharp Corners*, and *Acrylic Bar*.

## [1.3.7] - 2027-01-02

### Fixed
- **Exact vanishing-point alignment for 3D shelf separators (`shelf3d.js`, `stylesheet.css`)**: matched bottom separator slope to the exact trapezoid edge skew (`inset - 1`, centered at `anchorFrac = 0.50`) instead of `deckH * 0.48`, and added matching perspective etched groove seams to vertical (`Left` / `Right`) 3D shelves while keeping 2D separators crisp and orthogonal.

## [1.3.6] - 2027-01-02

### Fixed
- **St `content-box` button overflow on dense vertical docks (`dock.js`)**: `button.set_style()` previously set `width`/`height` to `m.slotSize` (`iconSize + btnPad * 2`) while also applying `padding: m.btnPad`, making every St.Button `btnPad * 2` px larger than calculated (+108 px on 27 icons at 1.5× fractional scaling), pushing the last icon past both 2D pill and 3D shelf backgrounds. Centralized sizing in `_getButtonStyle()` with `inner = slotSize - btnPad * 2` so actual allocated boxes match `_computeEffectiveIconSize()` exactly.
- **Visible resize grip at rest (`dock.js`, `stylesheet.css`)**: widened the drag handle hit zone (`8px → 10px`), sized the grip capsule to `4×44px`, and gave it a subtle resting opacity (`0.22`) that brightens on hover/drag (`0.64` dark / `0.58` light) so it is easy to discover and grab.

## [1.3.5] - 2027-01-02

### Fixed
- **Neutral indicator dot contrast on Light themes (`stylesheet.css`)**: switched `accent-style: neutral` dots from near-invisible white to crisp Adwaita charcoal (`#1c1e24` focused with soft white halo) across all Light 3D and 2D dock themes.

## [1.3.4] - 2027-01-02

### Changed
- **Shared anti-banding micro-grain on 3D Matte & Glass shelves (`surface2d.js`, `shelf3d.js`)**: exported the cached 96×96 deterministic grain tile and applied subtle tactile grain to *Matte* and *Glass* shelves (bottom and vertical) to remove 8-bit banding on HiDPI displays.
- **2D lower depth lip & crisp Glass Light balance (`surface2d.js`, `shelf3d.js`)**: added a delicate 1 px lower depth lip on 2D docks (Dark and Light) and slightly strengthened *Glass Light* contrast and icon contact shadows.
- **Consistent etched separator bevel across 2D Light themes (`stylesheet.css`)**: aligned *Sharp*, *Acrylic*, *Neutral*, *Liquid*, and *Slate* Light separators with the same etched seam bevel highlight.

## [1.3.3] - 2027-01-02

### Changed
- **Unified continuous etched seam separators across 3D and 2D themes (`shelf3d.js`, `stylesheet.css`)**: removed dashed crosswalk rungs from all 3D shelves (Glass, Wood, Metal, Matte) in favor of a continuous perspective etched groove tuned per material, and matched 2D Dark & Light dock separators with a crisp 1 px recessed line plus adjacent bevel highlight (horizontal on Left/Right, vertical on Bottom).
- **Refined 2D Dark & Light palettes (`surface2d.js`)**: tuned *Classic*, *Frosted*, and *Neutral* Dark/Light docks toward cooler slate-charcoal and silver-paper tones with sharper top specular rims and balanced outer borders.
- **Updated theme descriptions (`prefs.js`, `docs/themes.md`)**: replaced legacy "dashed separator" wording with etched seam descriptions.

## [1.3.2] - 2027-01-02

### Changed
- **Machined seam separator on Matte 3D shelves (`shelf3d.js`)**: replaced dashed perspective rungs with a clean continuous etched groove (recessed dark line + adjacent light bevel) on *Matte Shelf* Dark and Light.
- **Cool anodized Matte palette & softer satin reflection (`shelf3d.js`, `dock.js`)**: shifted *Matte Light* toward cool satin silver-grey and *Matte Dark* toward cool slate-graphite with a crisper front crease and gentler satin reflections (`38%` of slider intensity).

## [1.3.1] - 2027-01-02

### Changed
- **Satin reflections on Matte 3D shelves (`dock.js`, `prefs.js`)**: enabled soft satin reflections (45% of the glossy intensity slider) on *Matte Shelf* Dark and Light whenever *3D shelf icon effect* is set to `Both` or `Reflection`, and exposed the live *Reflection intensity* slider accordingly.
- **Richer satin Matte Dark & Light finishes (`shelf3d.js`)**: replaced flat fills with subtle multi-stop anodized gradients, soft horizon/sheen accents, sharper inner rim and crease highlights, deeper lip bevel contrast, and stronger contact shadows on Light.

## [1.3.0] - 2027-01-02

### Added
- **Interactive macOS-style dock resize handle**: drag the subtle edge grip (works on Bottom, Left, and Right — even when Trash and Show Applications are hidden) or drag the dock separator to resize icons smoothly in real time using native Wayland `NS_RESIZE`/`EW_RESIZE` cursors (`Clutter.CursorType`). Double-click resets icon size to `46 px`; writes to GSettings once on release.

### Fixed
- **Dense vertical dock auto-resize (zero overflow)**: lowered `MIN_ICON_SIZE` from `22 px` to `12 px` with an ultra-compact layout tier (`< 22 px`) so Left/Right docks with 25–40+ icons auto-shrink cleanly inside the monitor bounds and bevels instead of overflowing off the bottom edge.
- **Left / Right 3D perspective shelf proportions (`shelf3d.js`)**: widened vertical shelf deck coverage (`backX` at `78%` / `22%` instead of `44%`), refined lip thickness, and tightened end bevel insets so icons sit grounded on the glass deck instead of hanging past the edge.

## [1.2.1] - 2027-01-02

### Changed
- **Adwaita / GNOME 51 popover & tooltip polish**: aligned `.gd-tooltip`, `.gd-popup-menu`, and `.gd-preview-*` cards to the GNOME 51 charcoal popover palette, rounded corners, diffused shadows, and crisp typography.
- **High-contrast tooltip sync**: mirrors `gd-high-contrast` onto `DockTooltip` so high-contrast tooltip styling takes effect live (including on startup).

## [1.2.0] - 2027-01-01

### Added
- **Multi-window live preview popup (`windowPreviews.js`)**: new `focus-or-previews` click action displays an Adwaita-styled popup with live `Clutter.Clone` thumbnails, window titles, click-to-focus, and close buttons.
- **Mounted removable drives (`volumes.js`)**: optional `show-mounts` setting (default `false`) watches `Gio.VolumeMonitor` asynchronously and displays removable drives before Trash with click-to-open and right-click Open / Eject or Unmount actions.
- **Workspace isolation & dock workspace scroll**: added `isolate-workspaces` (default `false`) to scope running dots and focus priority to the active workspace, and `scroll-workspace` (default `true`) to switch adjacent workspaces by scrolling empty dock space (with 180 ms debounce).
- **System theme icons option**: added `use-system-icons` (default `false`) to render standard icon theme icons (`user-trash` / `user-trash-full`, `view-app-grid-symbolic`) for Trash and Show Applications.
- **Show Applications context menu**: right-click now provides direct access to *Dock Settings*.
- **High-contrast focus ring**: applies `.gd-high-contrast` live on the dock actor with a dedicated high-contrast keyboard focus outline.
- **Power Saver awareness & guarded shelf repaints**: respects `Gio.PowerProfileMonitor` (disables continuous urgent dot pulsing under Power Saver) and skips redundant 3D canvas repaints via a state signature guard.
- **i18n template & unit tests**: added `"gettext-domain": "shelf-dock"` in `metadata.json`, `po/shelf-dock.pot`, and `scripts/test-units.mjs` executed inside `make check`.

### Changed
- **Contextual Libadwaita preferences UI (`prefs.js`)**: hides controls that do not apply to the active theme or display mode (blur vs. 3D icon effects, reflection intensity, custom edge distance), disables `Dark / Light` while `Follow system Light / Dark` is active, and shows the active theme variant in the first group description.

## [1.1.0] - 2027-01-01

### Added
- **3D glossy shelf icon reflections & fade shader (`reflections.js`)**: single GPU `Clutter.Clone` with a GLSL vertical fade shader (`vfunc_get_static_snippet` on GNOME 51+, `vfunc_get_static_shader_source` on GNOME 48–50, automatic 4-strip fallback) for app icons, Trash, and Show Applications — 4× fewer clone actors with smooth continuous glass falloff.
- **3D shelf icon effect & reflection intensity controls**: added live `shelf-icon-effect` (`both`, `shadow`, `reflection`, `none`) and `shelf-reflection-opacity` (`10%–80%`, default `35%`) preferences under *Appearance → Tuning*.
- **Perspective-aligned dashed separators**: 3D shelf footer and running separators now converge toward the shelf vanishing point in sync with the bevel edge, with crisper contrast on dark glass.
- **Urgent window indicator**: listens to `global.display` `window-demands-attention` and `window-marked-urgent` signals to highlight unfocused apps with pulsing orange `.gd-dot-urgent` orbs (respects `enable-animations`).
- **Accessibility roles**: added `Atk.Role.PUSH_BUTTON` on app, Trash, and Show Applications buttons and `Atk.Role.LIST` on the applications container.

### Changed
- **Refined 3D perspective shelf profile**: lower deck profile, ~54° side bevel, thinner brighter front lip, deeper deck space for reflections, and centered indicator orbs.
- **Modularized `dock.js`**: extracted `reflections.js` and `tooltip.js` (`DockTooltip`) into dedicated modules.
- **Legal, CI, and release hygiene**: added SPDX `GPL-3.0-or-later` headers across scripts/schema, cleaned up unused/misnamed assets, and improved EGO release workflow auth fallback and logging.

## [1.0.0] - 2027-01-01

### Changed (Breaking rename)
- **Complete rename to `Shelf Dock` (`shelf-dock@danilo-salerno.github.io`)**:
  - Updated `uuid`, `settings-schema` (`org.gnome.shell.extensions.shelf-dock`), schema filename & path, JS classes (`ShelfDockExtension`, `ShelfDock`, `ShelfDockPrefs`), actor names (`shelf-dock`, `shelf-dock-trigger`), `Makefile`, CI workflows, issue template, scripts, and docs.
  - Renamed all internal theme enum nicks & CSS classes to remove third-party brand names (`liquid-dark`/`liquid-light`, `neutral-dark`/`neutral-light`, `slate-dark`/`slate-light`, `sharp-dark`/`sharp-light`, `acrylic-dark`/`acrylic-light`, `shelf-matte-dark`/`shelf-matte-light`, `classic-light`).
  - As a new UUID, this installs independently from the legacy `gnome-dock@danilo-salerno.github.io` extension and requires a fresh submission on extensions.gnome.org.

## [0.21.0] - 2027-01-01

### Changed
- **Independent branding & trademark-clean theme names**: renamed extension display name to **Shelf Dock** and replaced all third-party OS/brand references in user-facing names, metadata, docs, and comments with original descriptive theme names (*Liquid Glass*, *Neutral Dock*, *Slate Tray*, *Sharp Corners*, *Acrylic Bar*, *3D Glass Shelf*, *Matte Shelf*, *Classic*). Internal `uuid`, `settings-schema`, and enum nicks stay unchanged to preserve existing user settings and extensions.gnome.org updates.
- **Included `LICENSE` in release bundle (`Makefile`)** and added an explicit independent-project `Disclaimer` section to `README.md`.

## [0.20.0] - 2027-01-01

### Added
- **Configurable screen-edge distance (`edge-margin`)**: live setting (`-1` theme default, or `0`–`48 px`) in *Preferences → Layout → Display Mode* to adjust the exact gap between the floating dock and Bottom / Left / Right screen edges. Keeps every theme's exact current default spacing when left untouched.

## [0.19.1] - 2027-01-01

### Fixed
- **Prevented EGO `&amp;amp;` double-escaping (`metadata.json`, `scripts/sync-docs.mjs`)**: replaced `&` with `and` in `metadata.json` description (extensions.gnome.org double-escapes `&` in listings) and blocked `&` in `scripts/sync-docs.mjs`.

## [0.19.0] - 2027-01-01

### Improved
- **Squared translucent-glass Trash icon (`icons.js`)**: redesigned as a modern frosted-glass trapezoidal bin with rounded bottom corners, diagonal glass sheen, subtle vertical ribs, and folded paper sheets visible *through* the translucent front wall (and peeking above the rim) when non-empty.
- **Exact 1:1 Trash & Show Applications icon proportions (`dock.js`, `icons.js`)**: matched both footer icons to full `effectiveIconSize` (`1.00×`, reducing `Show Applications` internal pad from `0.06` → `0.02` and widening Trash to `78% × 80%`) so they align visually flush with neighboring app icons.

## [0.18.2] - 2027-01-01

### Fixed
- **Defensive D-Bus bounds in `BadgeMonitor` (`badges.js`)**: reject malformed/oversized `application://` IDs (`> 256` chars or containing `/` / `\0`) and cap `_unityStates` at `256` entries to prevent unbounded memory growth from misbehaving session processes.
- **Live download progress bar resize (`dock.js`)**: re-syncs visible `progressFill` widths inside `_syncFooterIconSizes()` when `icon-size` or monitor scaling changes.

## [0.18.1] - 2027-01-01

### Changed
- **Ubuntu Yaru theme (`yaru-dark`, `yaru-light`)**: switched from hardcoded Canonical `#E95420` orange/aubergine to a faithful **neutral `ubuntu-dock` style** (clean dark charcoal `#242424` / light neutral `#f7f7f7`, low-sheen rim, `12 px` corners, airy side padding) that **follows your selected accent color** (`system`, `neutral`, `blue`, `orange`).

## [0.18.0] - 2027-01-01

### Added
- **Download / task progress bar (`badges.js`, `dock.js`, `stylesheet.css`)**: parses `progress` (`0..1`) and `progress-visible` from `com.canonical.Unity.LauncherEntry.Update` and renders a sleek `3 px` accent-colored progress bar along the bottom edge of the icon (Firefox, Chrome, Files, Steam).
- **Subtle `urgent` attention hop (`dock.js`)**: triggers a single gentle hop when an app transitions to `urgent`, respecting GNOME `enable-animations`.

### Improved
- **Coherent blur control sensitivity (`prefs.js`)**: `background-blur` and `blur-radius` are now disabled with a clear subtitle whenever the dock isn't in straight-edged `extend-panel` mode on flat/glass themes.
- **Documentation synced to `v0.18.0`** (`README.md`, `assets/architecture.svg`, `docs/architecture.html`).

## [0.17.2] - 2027-01-01

### Fixed
- **Eliminated `Shell.BlurEffect` rectangular corner bleed (`dock.js`)**: Mutter's `Shell.BlurEffect` (`BACKGROUND` mode) ignores CSS `border-radius` clipping, drawing dark rectangular corners outside rounded squircles and above the `~61°` 3D glass trapezoid. Removed experimental blur from `shelf-3d` / `shelf-3d-dark`, restricted live GPU blur to straight-edged full-edge `extend-panel` mode where corners cannot bleed, and restored neutral `brightness: 1.0`.

## [0.17.1] - 2027-01-01

### Improved
- **Frosted-glass micro-noise grain (`surface2d.js`)**: lazily caches a tiny deterministic `96×96` monochrome grain pattern (`Cairo.Extend.REPEAT`) to eliminate gradient banding on HiDPI displays and give translucent glass themes realistic matte depth at near-zero GPU cost.
- **Per-theme `Shell.BlurEffect` brightness & `1 px` squircle inset (`dock.js`)**: tuned dark translucent docks to `brightness: 0.86` and light translucent docks to `brightness: 1.08`, added a `1 px` inset on `_blurLayer` to prevent fractional-scale edge fringes, and enabled **experimental blur** on the two translucent glass 3D shelves (`shelf-3d` / `shelf-3d-dark`).
- **3D shelf High Contrast parity (`shelf3d.js`, `dock.js`)**: renders crisp `1.5×` high-contrast outlines on 3D shelves when GNOME `high-contrast` is active.
- **True Cairo theme previews (`prefs.js`)**: flat/translucent theme cards now render live mini-docks via `surface2d.js` (matching squircles, sheen, grain, and Fresnel rims 1:1 with the desktop).

## [0.17.0] - 2027-01-01

### Added
- **Auto-follow GNOME Light / Dark (`follow-color-scheme`, default `true`)**: watches `org.gnome.desktop.interface` `color-scheme` and automatically flips all 12 theme pairs between Dark and Light variants when toggling **Quick Settings → Dark Style** in Fedora / GNOME.
- **GNOME Reduced Motion & High Contrast support (`dock.js`, `surface2d.js`)**: respects `org.gnome.desktop.interface` `enable-animations` (disables wave magnification & slide/hop animations when disabled) and `org.gnome.desktop.a11y.interface` `high-contrast` (renders crisp `1.5×` high-contrast outer borders on Cairo surfaces).
- **Seamless Overview blur harmony (`dock.js`)**: automatically suspends redundant `Shell.BlurEffect` while inside GNOME's already-blurred Overview backdrop to eliminate box seams and save GPU bandwidth on `120 Hz + 1.5×` displays, restoring live blur immediately on return to desktop.

## [0.16.2] - 2027-01-01

### Added
- **Ubuntu Yaru theme family (`yaru-dark`, `yaru-light`, enum IDs `22–23`)**: warm aubergine-charcoal (`#2C001E → #1E1C20`) and warm stone-cream (`#F7F4F2 → #E8E2DE`) with tight `10 px` corners and built-in Canonical Ubuntu Orange (`#E95420`) running dots and focused tile highlights (**24 Dark & Light themes / 12 families total**).
- **Live GNOME / Fedora system accent sync (`dock.js`)**: reads `org.gnome.desktop.interface` `accent-color` (all 9 official GNOME 47–51 accents: blue, teal, green, yellow, orange, red, pink, purple, slate) and updates `surface2d.js` (`cosmic-*`) and `icons.js` (`Show Applications` active tile & glow) live when changed in GNOME Settings → Appearance.

## [0.16.1] - 2027-01-01

### Improved
- **Native GNOME 51 / Libadwaita chrome alignment (`stylesheet.css`, `icons.js`, `dock.js`)**:
  - Restyled `.gd-tooltip` to match GNOME Shell 51's native **`.dash-label` pill** (`rgba(0, 0, 0, 0.90)`, `border: 1px solid rgba(255, 255, 255, 0.10)`, `border-radius: 999px`, `padding: 6px 12px`, no speech-bubble tail) while keeping live `120 Hz` tracking.
  - Restyled `.gd-badge` from iOS `#ff3b30` to Adwaita destructive red **`#e01b24`**.
  - Redesigned **Show Applications** (`icons.js`) as a crisp **Adwaita 3×3 rounded dot-grid squircle** (matching `view-app-grid-symbolic`) honoring the active `accentRgb` when the App Grid is open.
  - Refined **Trash** (`icons.js`) into a clean **Adwaita matte-slate cylindrical bin** with recessed vertical stripes and folded paper notes when non-empty.

## [0.16.0] - 2027-01-01

### Fixed
- **Notification badge matching (`badges.js`)**: fixed `normalizeDesktopId()` collapsing `org.telegram.desktop.desktop` to `'desktop'` (now skips trailing generic segments `desktop`/`app`/`client`/`gui`/`bin`), handled `BigInt` D-Bus `int64` counts, and ref-counted `com.canonical.Unity` ownership across multi-monitor docks.
- **Duplicate CSS cleanup & circular badge styling (`stylesheet.css`)**: removed duplicate `.gd-drop-indicator` block and sized `.gd-badge` as a crisp `18×18 px` macOS-style red circular pill (`#ff3b30`, top-right corner offset).

### Added
- **Native GNOME notification badge fallback (`badges.js`, `dock.js`)**: wired `Main.messageTray` (`source-added`, `source-removed`, `notify::count`) alongside `com.canonical.Unity.LauncherEntry` so apps that only emit FreeDesktop/GTK notifications (without Unity LauncherEntry) display live unread badge counts that clear automatically when dismissed.

## [0.15.3] - 2027-01-01

### Added
- **Live drag-and-drop parting & glowing insertion indicator (`dock.js`, `stylesheet.css`)**: dragging an app over the dock now smoothly parts neighboring icons to make room (`EASE_OUT_QUAD` GPU `translation`) and displays a crisp accent-colored rounded insertion bar centered in the target gap.

### Fixed
- **Midpoint-based favorite drop slot math (`dock.js`)**: `_findFavoriteDropInfo()` now splits each slot at its midpoint (allowing drops *after* the last favorite) and adjusts `moveFavoriteToPos()` when moving rightward so apps always land exactly where the indicator points.

## [0.15.2] - 2027-01-01

### Fixed
- **Fractional HiDPI (`1.25×–1.75×`, e.g. `2880×1800 @ 1.5×`) crispness (`dock.js`)**: added `_getSurfaceScale(area)` / `_getRenderScale()` using actual Cairo surface pixel ratio (`get_surface_size() / height` and `get_resource_scale()` / `geometry_scale`) instead of integer-only `St.ThemeContext.scale_factor` — sharp hairlines, squircles, bevels, and matched `Shell.BlurEffect` radius on fractional HiDPI displays.

### Improved
- **Zero-layout, zero-allocation `120 Hz + VRR` hover hot loop (`dock.js`)**: cached tooltip preferred size inside `_showTooltip()` and button rest bounds `{x, y, w, h}` inside `_captureRestCenters()` so every `Clutter.Timeline` tick avoids `get_preferred_*`, `get_transformed_*`, and per-frame `Map`/array allocations; clamped `dt` to `33 ms` and ignored sub-`0.25 px` pointer jitter.

## [0.15.1] - 2027-01-01

### Improved
- **VSync-locked `Clutter.Timeline` wave ticker (`dock.js`)**: replaced the fixed `16 ms` `GLib.timeout_add` loop with a compositor frame-clock `Clutter.Timeline` using **dt-normalized exponential damping** (`1 - Math.exp(-speed * dt)`) — silky identical feel across `60`, `120`, `144`, and `165 Hz` displays, auto-stopping at rest.
- **Live tooltip tracking & macOS pointer tail (`dock.js`, `stylesheet.css`)**: floating tooltip now tracks the magnified icon in real time with a crisp centered downward/sideward pointer tail matching modern macOS labels.
- **Stale rest-center & repaint cleanup (`dock.js`)**: invalidate `_restCenters` on `_positionFloating()`, removed unnecessary `_surfaceCanvas` repaints on `_syncRunningState()`, and aligned `_blurLayer` radius (`0.90×`) to prevent blur peeking outside `surface2d.js` squircle shoulders.
- **Active Launchpad halo (`icons.js`)**: subtle blue outer glow ring on `Show Applications` when the App Grid is open.

## [0.15.0] - 2027-01-01

### Fixed
- **Fluid, zero-jitter macOS wave magnification (`dock.js`)**: eliminated the two root causes of hover stutter — (1) `get_transformed_position()` feedback loop (now samples immutable rest centers once via `get_allocation_box()` + parent stage origin) and (2) `remove_all_transitions()` thrashing on every mouse pixel (replaced with a single auto-stopping `60 Hz` damped-spring frame lerp using direct `set_scale()` / `set_translation()`).

### Added
- **Modern vector Cairo `Show Applications` & `Trash` icons (`icons.js`)**: crisp HiDPI **Launchpad 3×3 jewel-tinted squircle grid** and **3D frosted brushed-silver wastebasket** with elliptical rim, subtle vertical fluting ribs, and live crumpled paper balls when non-empty.

## [0.14.1] - 2027-01-01

### Improved
- Tuned **macOS Liquid Glass** magnification wave (`1.44×` scale, `14 px` lift, wider `3.05×` cosine bell curve) for a lush multi-icon cascade matching modern macOS magnification.
- Tuned **`surface2d.js` translucency** on `macos-dark` (`0.56–0.66`) and `macos-light` (`0.42–0.52`) so vibrant wallpaper hues radiate cleanly through live GPU blur.
- Refined floating **`.gd-tooltip`** pill with frosted dark surface (`rgba(34,34,44,0.78)`), crisp hairline white rim, soft shadow, and `9 px` corners.

## [0.14.0] - 2027-01-01

### Added
- **Dedicated Cairo flat & glass surface renderer (`surface2d.js`)**: renders all non-3D dock surfaces (`macOS Liquid Glass`, `elementary OS`, `Frosted Glass`, `COSMIC`, `Fluent / Mica`, `Adwaita`) with **continuous Apple squircle corners**, multi-stop optical gradients, curved top-lip glass specular sheen, crisp outer hairline border, and multi-stop **Fresnel inner specular rim**.
- **Live GPU background blur (`Shell.BlurEffect`, `BACKGROUND` mode)** behind translucent dock themes, with new GSettings keys & Preferences controls: **Live background blur** (`background-blur`, default `true`) and **Blur intensity** (`blur-radius`, `4–40`, default `20`).
- **Continuous macOS fisheye wave magnification**: cursor-tracking cosine bell curve with **symmetric neighbor push (`spread`)** so magnified icons glide cleanly past neighbors without clipping or overlapping on Bottom, Left, and Right edges.

## [0.13.2] - 2027-01-01

### Added
- Added **macOS Liquid Glass** theme family (`macos-dark`, `macos-light`, enum IDs `20–21`) — deep smoked charcoal capsule on Dark and airy translucent frosted glass on Light with generous squircle corners, whisper-thin hairline rim & separator, **frameless hover magnification** (no grey box behind icons), and `4×4 px` running dots (**22 Dark & Light themes / 11 families total**).

## [0.13.1] - 2027-01-01

### Added
- Added **elementary OS** theme family (`elementary-dark`, `elementary-light`, enum IDs `18–19`) inspired directly by [`elementary/dock`](https://github.com/elementary/dock)'s `Application.css` — crisp `9 px` rounded frosted tray, Granite top-edge bevel highlight, soft layered drop shadow, `9 px` floating lift, `5 px` running dots, and tactile rounded-square Show Applications tile (**20 Dark & Light themes / 10 families total**).

## [0.13.0] - 2027-01-01

### Added
- Expanded the theme library from 10 to **18 Dark & Light themes** (9 distinct families in `prefs.js` with the same one-click **Dark / Light** toggle; all existing enum IDs `0–9` preserved):
  - **3D Brushed Metal** (`shelf-metal-dark`, `shelf-metal-light`) — procedural Cairo anodized Space Black and Silver Aluminum horizontal/vertical brushed striations with cool chamfered metallic sheen.
  - **COSMIC** (`cosmic-dark`, `cosmic-light`) — System76-inspired architectural corners (`10 px` radius), accent-tinted hairline border, cool-slate matte surface, and horizontal pill running indicators.
  - **Fluent / Mica** (`fluent-dark`, `fluent-light`) — Windows 11-inspired acrylic bar, rounded-square hover/focus tiles, and centered dash bar indicators (`14×3 px` focused, `6×3 px` resting).
  - **Floating Minimal** (`minimal-dark`, `minimal-light`) — zero background, border, or shelf; icons and crisp high-contrast indicator dots float straight on the wallpaper.

## [0.12.2] - 2027-01-01

### Fixed
- Increased reserved Overview dash height (`+44 px` logical clearance) in `dock.js` and queued relayout on height updates in `extension.js` so `WindowPreview`'s hanging app icon and caption no longer slide behind the dock when pressing Super.

## [0.12.1] - 2027-01-01

### Added
- Added a native Libadwaita **About GNOME Dock** row (`Adw.AboutDialog`) in Preferences showing author (**Danilo Salerno**), live `version-name`, GPL-3.0 license, GitHub repository, issue tracker, Changelog, and GNOME Extensions page link.

## [0.12.0] - 2027-01-01

### Changed
- Redesigned Libadwaita Preferences UI (`prefs.js`) into 3 searchable navigation tabs (**Appearance**, **Layout**, **Behavior**):
  - Grouped all 10 themes cleanly into **3D Perspective Shelves** (`Glass Shelf`, `Wooden Shelf`, `Matte Adwaita`) and **Flat Dock Styles** (`Adwaita`, `Frosted Glass`) with live Cairo preview swatches and a one-click **Dark / Light** linked toggle that preserves the selected material.
  - Upgraded **Icon size** and **Background opacity** to live horizontal sliders with numeric readouts.
  - Upgraded **Indicator accent** to color-dot linked toggle buttons (`System`, `White`, `Blue`, `Orange`).
  - Upgraded **Screen edge** and **Monitors** to one-click linked segmented buttons.
  - Added a **Shortcuts and Gestures** reference group and an `Adw.AlertDialog` confirmation before resetting to defaults.
- Updated `metadata.json` description to reflect all 10 themes, native AppMenu/DND parity, and unread badge counts.

## [0.11.2] - 2026-12-31

### Changed
- Tightened icon spacing (`spacing: 0` → `6 px` visual gap at normal sizes / `4 px` compact, `~12.5–13.6%` of icon size) and separator gaps (`sepMargin: 6 / 5` on 3D, `5 / 4` on flat → `19 / 17 px` total gap) to match macOS Leopard and modern macOS Dock proportions.
- Balanced vertical padding on flat 2D dock themes (`dotLane: 7 px`, `padCrossEnd: 3 / 2 px`) so icons sit cleanly centered inside the pill.

## [0.11.1] - 2026-12-31

### Changed
- On bottom **3D shelf** themes (Glass, Wooden, Matte Adwaita), the separator between pinned favorites and unpinned running apps now renders in Cairo as the exact same receding Leopard dashed crosswalk separator as the Trash/Apps divider.
- On flat 2D dock themes (`classic`, `adwaita-light`, `frosted`, `frosted-light`) and vertical left/right docks, both separators stay unified with the exact same hairline styling.

## [0.11.0] - 2026-12-31

### Added
- Completed the full **10-theme Dark/Light matrix** (preserving all existing enum IDs `0–5`):
  - **3D Matte Adwaita (Dark & Light)** (`shelf-adwaita-dark`, `shelf-adwaita-light`) — same `~61°` 3D shelf silhouette rendered with a completely matte Libadwaita surface (no glass sheen, reflection flares, or wood grain), clean chamfered bevel lip, and grounded contact shadows.
  - **Adwaita Light** (`adwaita-light`) — crisp matte snow/silver GNOME 51 pill counterpart to **Adwaita Dark**.
  - **Frosted Glass (Light)** (`frosted-light`) — airy bright frosted glass bar counterpart to **Frosted Glass (Dark)**.
- Added matching high-contrast Light-theme styling for running indicators, focus tiles, `.gd-running-separator`, and the Show Applications squircle tile.

## [0.10.0] - 2026-12-31

### Added
- Two new procedural Cairo **3D Wooden Shelf** themes sharing the calibrated `~61°` Leopard perspective geometry:
  - **3D Wooden Shelf (Dark Walnut)** (`shelf-wood-dark`) — oiled walnut plank with subtle wavy horizontal wood grain, warm amber specular rim, solid end-grain front bevel lip, carved champagne crosswalk separator, grounded contact shadows, and warm cream/amber orb indicators.
  - **3D Wooden Shelf (Light Oak)** (`shelf-wood`) — Scandinavian honeyed oak plank with fine procedural wood grain, sunlit bevel highlight, oak front plank edge, dark espresso-amber resting orbs for crisp contrast, and matching Show Applications squircle tile.

## [0.9.0] - 2026-12-31

### Added
- **Full native GNOME Shell 51 `AppMenu` parity** (reuses `resource:///org/gnome/shell/ui/appMenu.js`): live Open Windows list, `.desktop` Actions (*New Private Window*, *Compose*, etc.), Discrete/Integrated GPU launch (`switcheroo-control`), Pin/Unpin with parental controls, App Details (GNOME Software), Quit, and Dock Settings.
- **Full native `Dash` drag-and-drop parity**: drag apps from the Overview App Grid onto the dock to pin at that position (`addFavoriteAtPos`), drag unpinned running apps into favorites to pin, reorder pinned favorites, and drag favorites onto the Show Applications button to unpin (respects `favorite-apps` writability and ignores window-backed apps).
- **Separator between pinned favorites and unpinned running apps** (matching native GNOME Shell `Dash`).
- **`Ctrl + Click`** on any app icon opens a new window (in addition to Middle-Click).
- **Show Applications active state** synced with `Super + A` / Overview App Grid (`gd-show-apps-active`).
- **Subtle launch hop animation** when clicking a non-running app.

## [0.8.2] - 2026-12-31

### Fixed
- `BadgeMonitor` now claims `com.canonical.Unity` (non-replacing) on the session D-Bus and broadcasts `LauncherEntry.Query` once on startup so running apps (Thunderbird, Slack, Discord) emit their unread badge counts automatically.
- Added normalized `.desktop` ID fallback matching (e.g. `thunderbird.desktop` ↔ `net.thunderbird.Thunderbird.desktop`) so badges work across RPM, Flatpak, and Snap builds.

## [0.8.1] - 2026-12-31

### Fixed
- Fixed drag-to-reorder throwing `TypeError: appFavorites.getFavoriteIds is not a function` on GNOME Shell 51 by switching to `appFavorites.getFavorites().map(a => a.get_id())`.
- Switched drag drop slot detection to full-icon bounds (`box.x2` / `box.y2`) so dropping onto any favorite icon places the dragged item exactly at that slot.

## [0.8.0] - 2026-12-31

### Added
- **Drag-to-reorder pinned favorites** directly on the dock using GNOME Shell's native `DND` manager (works on bottom, left, and right edges with visual target highlight).
- **Multi-window switcher** inside each app's right-click context menu (lists open windows with the focused window marked, clicking jumps directly to that window).
- **Unread badge counts** via `com.canonical.Unity.LauncherEntry` D-Bus (`badges.js`), rendered as Adwaita pill badges (`99+` cap) on the top-right corner of matching app icons.

## [0.7.4] - 2026-12-31

### Changed
- Nudged 3D Glass Shelf running indicator orbs up slightly (`lipPad: 3 px` normal / `2 px` compact) so they sit cleanly centered inside the sleek `7–9 px` front bevel lip with crisp bottom clearance.
- Refreshed theme screenshots and `assets/showcase.png` with the calibrated `v0.7.x` Leopard geometry.

## [0.7.3] - 2026-12-31

### Changed
- Calibrated **3D Glass Shelf (Light & Dark)** proportions to match original Mac OS X Leopard geometry:
  - Lowered rear deck edge (`shelfTop: 0.36 → 0.46 * h`) so ~65% of every icon rises cleanly above the glass shelf.
  - Steeper, sleeker trapezoid bevel angle (`~61°` from horizontal, `inset = 0.56 × deckH`, matched floating `padMain: 24 / 18 px`).
  - Thinner cut-glass front bevel lip (`lipH: 7–9 px`, `0.11× h`; `shadowH: 2–3 px`) with matching side-shelf geometry.
  - Tightened running indicator orb size (`4 / 5 px`) and glow halo (`3–5 px`) so orbs stay crisply centered on the front bevel lip without clipping at the bottom monitor edge.

## [0.7.2] - 2026-12-31

### Changed
- Wrapped the **Show Applications** 9-dot grid inside a theme-aware Adwaita squircle tile (`gd-apps-tile`) so it matches adjacent app icon weight and stays crisp on **3D Glass Shelf (Light)** as well as Dark themes.
- Increased **Trash** icon sizing (`0.90×` → `0.96×`, capped at `slotSize - 2`) so its visual height aligns flush with neighboring app icons.
- Gave the Leopard perspective dashed separator slightly wider horizontal breathing room on 3D shelves (`sepMargin: 9 / 7 px`) and aligned rungs from the icon baseline to the front bevel crease.

## [0.7.1] - 2026-12-31

### Fixed
- Offset hover tooltips past the magnified/lifted icon bounds so zoomed `shelf-3d` icons no longer overlap the tooltip bottom edge.
- Reset active button hover transforms immediately when disabling `hover-animation` in Preferences.
- Set `this._destroyed = true` in `Intellihide.destroy()` and skip `is_skip_taskbar()` windows during overlap checks.
- Guarded `TrashMonitor.refresh()` with a sequence counter to prevent out-of-order async updates during rapid `trash:///` changes.
- Improved resting running-indicator orb contrast on **3D Glass Shelf (Light)** so unfocused running apps remain legible on the silver-white front lip.

### Added
- Added `accessible_name` labels to app, Trash, and Show Applications buttons for screen reader (Orca) support.
- Subscribed to `St.ThemeContext::notify::scale-factor` so icon sizing and 3D shelf geometry update live when display scaling changes.

### Changed
- Extracted Cairo 3D Glass Shelf drawing helpers from `dock.js` into `shelf3d.js` and deduplicated `skip_taskbar` window filtering via `_getAppWindowsAll()`.
- Upgraded GitHub Actions workflows to Node 24-ready majors (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7`, `softprops/action-gh-release@v3`).

## [0.7.0] - 2026-12-31

### Added
- Mac OS X Leopard-style **neighbor wave hover magnification** across `±2` adjacent icons (including Trash and Show Applications) with smooth falloff (`1.0 / 0.50 / 0.18`).
- Subtle **LED reflection flare** painted on the 3D glass deck crease directly above each running app's glowing indicator orb.

### Changed
- Set icons further back on both **3D Glass Shelf (Light & Dark)** decks (`dotLane: 16 / 12 px`, `shelfTop: 0.36 * h`) for authentic Leopard Z-depth and visible reflective glass in front of every icon.
- Vertically centered running indicator orbs inside the front bevel lip face (no longer overlapping the top crease line).
- Replaced the left-biased diagonal gloss sweep with a symmetrical center-lit glass sheen.
- Slightly lifted the Dark 3D glass deck mid-tone so per-icon grounded contact shadows read clearly.
- Added a `1 px` dark outer cut-glass rim outside the bright inner bevel highlight so angled trapezoid edges stay crisp on bright and dark wallpapers.

## [0.6.0] - 2026-12-31

### Changed
- Upgraded both **3D Glass Shelf (Light & Dark)** themes toward an authentic Mac OS X Leopard look blended with modern Adwaita palettes:
  - Deeper perspective glass trapezoid plane (`shelfTop: 0.40 * h`, `lipH: 8–13 px`, `inset: ≤ 32 px`, matching floating `padMain: 34 / 24 px`).
  - Refined brushed frosted silver-gray glass deck in Light mode and smoked Adwaita charcoal-slate glass in Dark mode, with horizon reflection bands, inner bevel rim, and subtle rounded bottom-lip corners.
  - Per-icon grounded elliptical contact shadows painted on the glass shelf plane beneath each app icon, Trash, and Show Applications button.
  - Signature Leopard receding dashed perspective separator painted in Cairo on bottom 3D shelves (replaces the flat vertical bar).
  - Updated running indicator orb styling for cleaner specular reflections on the front bevel lip.

## [0.5.2] - 2026-12-31

### Fixed
- Fixed `skip-startup-overview` failing on GNOME Shell 50/51 when earlier extensions load before `gnome-dock` (causing `enable()` to run after `startup-complete` or after `runStartupAnimation()` has already started): hide Overview on initial session enable even if `_startingUp` has already flipped to `false`, and also call `Main.overview.hide()` when `startup-complete` fires. Screen lock/unlock is unaffected.

## [0.5.1] - 2026-12-31

### Fixed
- Eliminated the brief flash at the top-left corner `(0, 0)` when switching themes or settings: create `this._actor` with `opacity: 0, reactive: false` and reveal it only after `_updateGeometry()` applies its first real size and position.

## [0.5.0] - 2026-12-31

### Added
- `skip-startup-overview` setting (enabled by default) and preferences toggle (**Start on desktop instead of Overview**): temporarily disables `Main.sessionMode.hasOverview` while `Main.layoutManager._startingUp` is true and restores it on `startup-complete` (and in `disable()`), opening directly to the desktop on login with no Overview flash.

## [0.4.5] - 2026-12-31

### Added
- Theme showcase banner (`assets/showcase.png`) and individual theme screenshots in `assets/` linked from `README.md` (excluded from the extension `.zip`).

### Changed
- Added `+2 px` bottom indicator clearance (`padCrossEnd`: `5 px` normal, `3 px` compact) on **Adwaita Dark** and **Frosted Glass** so focused running dots/pills sit cleanly above the bottom border.

## [0.4.4] - 2026-12-31

### Added
- Automated extensions.gnome.org bundle upload in `.github/workflows/release.yml` using EGO's v1 REST API (`EGO_USERNAME` / `EGO_PASSWORD` secrets, URL-encoded credentials, masked token).

## [0.4.3] - 2026-12-31

### Changed
- Increased floating 3D Glass Shelf outer horizontal padding (`padMain`: `30 px` normal, `22 px` compact) so the first and last icons sit cleanly inside the angled trapezoid top inset.
- Lifted 3D Glass Shelf indicator dots off the bottom monitor edge (`padCrossEnd`: `6 px` normal, `4 px` compact; `dotLane`: `9 px` / `8 px`) and slightly raised the front lip bevel height so the full glowing orb sits centered on the shelf edge.

## [0.4.2] - 2026-12-31

### Fixed
- Fixed crash (`TypeError: pairs[Symbol.iterator]().next().value is not iterable`) in `GnomeDock.destroy()` caused by `_actorSignals` and `_edgeTriggerSignals` storing bare signal IDs instead of `[actor, id]` pairs — this broke settings rebuilds and left an orphaned dock on screen when disabling.

## [0.4.1] - 2026-12-31

### Fixed
- Preserved GNOME's native Overview dash when disabling the extension: stop hiding `dash.get_children()` and stop resetting `dash._maxHeight = -1` (which caused icons to collapse/vanish on GNOME Shell 50/51). Instead clip painting and picking via `set_clip(0, 0, 0, 0)` with `opacity: 0` while active, and cleanly restore clip, opacity, natural height, and layout on `disable()`.

## [0.4.0] - 2026-12-31

### Added
- `system` option for `accent-style` following GNOME 47+ `-st-accent-color` (now the default).
- Dedicated indicator dot lane outside icon buttons across all themes, edges, and icon sizes (with matching spacer boxes on Trash and Show Applications).
- Keyboard focus ring using `-st-accent-color` matching GNOME Shell 51.
- Full `extended` panel CSS for Frosted Glass on `left` and `right` edges.
- Contact shadow, diagonal gloss, and specular lip crease on vertical 3D glass shelves.
- Live `changed::` sync for `Adw.ComboRow` controls in preferences and an `Adw.Toast` on Reset.
- Automated geometry verification script (`scripts/check-geometry.mjs`) run by `make check` and CI.
- Tag-triggered GitHub Release workflow (`.github/workflows/release.yml`) and bug report issue template.

### Changed
- Redesigned `classic` (**Adwaita Dark**) to match GNOME 51 `#dash` charcoal (`#38383b`), subtle hover/focus tiles, and pill tooltips (`.dash-label` style).
- Renamed `frosted` label to **Frosted Glass** with uniform hairline rim border and subtle focused tiles.
- Tightened spacing to macOS X Leopard proportions (`8 px` gap at normal sizes, `6 px` compact) with proportional corner radii and a taller icon-centered separator.
- Changed default `click-action` from `'focus-or-minimize'` to `'focus-or-cycle'` to match vanilla GNOME.
- Replaced Ubuntu orange (`#E95420`) with GNOME orange (`#ED5B00`).
- Omitted integer `version` from `metadata.json` so extensions.gnome.org manages submission versions cleanly, and dropped unused `gettext-domain`.

### Fixed
- Eliminated overflow and clipping on Adwaita Dark and Frosted Glass by deriving dock thickness, padding, corner radius, separator alignment, and dot lane from a single `_getLayoutMetrics()` source of truth.
- Removed the `St.ScrollView` wrapper around `_appsBox` so hover lift and zoom never clip.
- Computed icon auto-scaling iteratively against `_getLayoutMetrics()` to prevent overflow across the compact threshold (`< 36 px`), and included border widths in floating dock sizing.
- Fixed HiDPI `scale_factor` mismatches between `app.create_icon_texture()`, CSS sizing, and Cairo 3D shelf drawing.
- Fixed post-destroy GLib timer leaks when menus are open during rebuild/disable, disconnected all remaining actor/menu signals, and skipped full rebuilds when the ordered app list is unchanged.
- Switched `TrashMonitor` enumeration to asynchronous `next_files_async()` / `close_async()` with `Gio.Cancellable` and a `_destroyed` guard in `empty()`.
- Fixed primary monitor lookup in `_getOverviewDashReserveHeight()`, guarded `Intellihide` after destroy, clamped tooltip coordinates to monitor bounds, hid Overview on middle-click launch, and removed private `Main.overview._overview` access.

## [0.3.2] - 2026-12-30

### Fixed
- Avoided off-stage allocation warnings with live settings updates and defaulted to 3D Glass Shelf (Dark).
- Replaced multi-value `box-shadow` declarations with single-value rules supported by GNOME Shell St CSS.

## [0.3.0] - 2026-12-30

### Added
- Renamed extension to **GNOME Dock** (`gnome-dock@danilo-salerno.github.io`).
- Added 3D Glass Shelf (Dark) theme, true Overview dash replacement, and responsive icon auto-scaling.

## [0.1.0] - 2026-12-30

### Added
- Initial release with configurable edges, panel mode, intellihide, hover animation, live Trash shortcut, Show Applications button, multi-monitor support, and Libadwaita preferences.
