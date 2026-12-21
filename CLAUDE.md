# Another Zen Card

A solid theme for Zen Browser (see-through only with the optional soft window background), installed through the Sine mod manager. Repo: `TaouMou/another-zen-card`. Built against Zen 1.24b (Oct 2026).

## Files

- `chrome.css`: the whole theme (palettes, card, address bar, tab styles, fonts)
- `card-tint.uc.js`: chrome script (named after the site tint it used to draw, which was dropped in Nov 2026 for its load-time cost and its look on pictures; renaming it would leave the old file in installed copies) that makes the address bar show only the domain, cross-fades the Library, and moves the window buttons to the start of the sidebar's top row, or stacks them at the top of a collapsed sidebar (`#titlebar`), outside compact mode. Zen otherwise puts them at the end of `#nav-bar`, or in a strip above the page in the sidebar-only layout (`#zen-appcontent-navbar-container`), and puts them back on every layout rebuild. That row refuses drops in Customize Toolbar, so it holds only the window buttons (plus what Zen puts there in the sidebar-only layout). With `mod.zencard.settingstab` on, it wraps `openPreferences()` so calls without a section open `about:preferences` in a tab (Zen 1.25+ opens its own settings window, `ZenSettings.handleOpenPreferences`, with no pref for it). It also shows Customize Toolbar in the current layout: in the sidebar-only layout it moves `#nav-bar` into the sidebar under the top row while customizing (`[zc-customize-layout="single"]`), and with the sidebar collapsed it undoes Zen's forced expansion. Every handler and observer callback is wrapped in `timed("<feature>", fn)`, which adds an "Another Zen Card: <feature>" marker to the Firefox Profiler; wrap new ones the same way
- `preferences.json`: the settings Sine shows
- `theme.json`: Sine's manifest

## How Sine treats this mod

- Mod CSS is loaded as a **user sheet**. Zen's own rules are author rules, so every override of Zen needs `!important`; a normal declaration loses even to a less specific Zen rule.
- **Dropdown** settings are read with `@media -moz-pref("mod.zencard.palette", "ink")` (string comparison; allowed because user-origin sheets get chrome rules). Sine also writes them as attributes on `.sine-theme-strings`, but **don't match those with `:root:has()`**: it makes Firefox re-check the whole window when elements are added, which delayed the first context menu after startup. **String** settings become `--mod-zencard-*` variables on `:root`. **Checkboxes** are read with `@media -moz-pref("...")`.
- `-moz-pref` works the same in `content.css`, where Sine's attributes and variables don't reach. Light/dark uses one media query in both files: `mod.zencard.mode`, else Zen's `zen.view.window.scheme` (0 dark, 1 light, 2 auto with `-moz-system-dark-theme`).
- Write CSS so the state before Sine has saved any pref is the intended default (checkbox names are phrased so "off" is the default; dropdown defaults are the selectors' fallback).
- Scripts only run for mods outside Sine's store when `sine.allow-unsafe-js` is on. The CSS must still look right without the script.
- Sine updates a mod only when `updatedAt` in `theme.json` is newer than the installed copy. **On every push, set `updatedAt` to the current UTC time as a full ISO timestamp** and bump `version`.

## Surface styles

- `mod.zencard.surface` is `cards` (default) or `flat`. What differs is in the "Surface roles" variables (`--zc-dock`, `--zc-selected`, `--zc-field`, `--zc-toolbar-line`...); use those in rules for the docked sidebar, selected items and quiet fields, and the palette directly for anything that looks the same in both. Both styles use the same palette.
- Floating cards (compact mode) are the page color in both styles, so Flat's page-colored selection is switched back to the Cards colors on the floating `#navigator-toolbox`.
- `mod.zencard.softbackground` only changes the window's background; cards stay solid. It shows the desktop where Zen can blur it (`-moz-windows-mica`, macOS). Zen 1.27.1b has no KWin blur protocol, so on Linux the desktop shows through sharp, and only with `zen.widget.linux.transparency` on (Zen makes the window see-through under that pref). A KWin force-blur add-on can blur it. The frame color covers it at 85% in both styles, so Flat's tabs stay readable either way. On Windows Zen already asks for Acrylic, the taskbar's material (its default for Firefox's `widget.windows.mica.toplevel-backdrop` is 2), which is lighter than the taskbar, so there the frame covers 65% (measured to match the taskbar's brightness). Everything else gets a gradient of the frame color.

## Zen structure the theme relies on

- Window: `#zen-main-app-wrapper`, `.zen-browser-generic-background` (`#zen-browser-background`, `#zen-toolbar-background`), Zen sets `--zen-main-browser-background*` inline on those.
- Top toolbar layout: `#zen-appcontent-wrapper` > `#zen-appcontent-navbar-wrapper` (> `#zen-appcontent-navbar-container` > `#nav-bar`) and `#zen-tabbox-wrapper` > `#tabbrowser-tabbox` > `#tabbrowser-tabpanels` > `.browserSidebarContainer`.
- Root attributes: `zen-single-toolbar`, `zen-compact-mode`, `zen-right-side`, `zen-private-window`, `inDOMFullscreen`, `popup-window`.
- Selected tab colors come from variables on `zen-workspace`; tabs are `.tabbrowser-tab > .tab-stack > .tab-background`; unloaded tabs have `[pending="true"]`.
- Address bar: `#urlbar` with `.urlbar-background` (a class, not an id), `[breakout-extend]` while open, `[focused="true"]`; the site-data button is `#zen-site-data-icon-button`. Zen trims the shown URL through `gURLBar._zenTrimURL`.
- Compact mode: prefs `zen.view.compact.hide-tabbar` (default on) and `zen.view.compact.hide-toolbar` (default off); both on is "hide both". The sidebar floats when hide-tabbar or `zen.view.use-single-toolbar` is on; its panel is `#zen-toolbar-background` inside `#titlebar`, and hover states are `[zen-has-hover]`, `[zen-compact-mode-active]`... on `#navigator-toolbox`. With hide-toolbar, `#zen-appcontent-navbar-wrapper` stays in the layout (a gap's height, the toolbar's on hover) and has `contain: paint`. Zen's Library script (`moz-src/zen/library/ZenLibrary.mjs`, in the top-level `C:\Program Files\Zen Browser\omni.ja`) slides the floating sidebar with an inline `transform` in compact mode, and fades it with an inline `opacity` otherwise.
- Page pixels: `browser.drawSnapshot(0, 0, 0, 0, scale, "transparent", true)` captures the visible viewport (returns `false` on failure).

Zen's source (`zen-browser/desktop`) is the reference: check selectors there before relying on them.

## Pitfalls already hit

- `browser.drawSnapshot` flushes the page's layout first; on a page still loading, that starts layout before its stylesheets arrive and the page shows unstyled for a moment. Don't snapshot pages from the chrome while `browser.webProgress.isLoadingDocument` (the removed site tint ran into this).
- Variables like `--toolbar-field-color` resolve on `:root`, so recoloring part of the toolbar means redeclaring them there.
- With `layout.css.corner-shape.enabled`, Zen gives every element squircle corners; anything along a card edge needs `corner-shape: round`, and children inside a 1px border need `radius - 1px`.
- Firefox's own styles aren't in Zen's repo. The installed build is the reference: `C:\Program Files\Zen Browser\browser\omni.ja` is a zip (Windows theme at `chrome/browser/skin/classic/browser/browser.css`, Zen's at `chrome/browser/content/browser/zen-styles/`). Example: window buttons draw their glyph as a font character in `::before`, not as an icon.
- In the sidebar-only layout, hovering the strip above the page sets `[has-toolbar-hovered]` on `#tabbrowser-tabpanels`, and Zen pulls `.browserContainer` up with a negative `margin-top` (only with `zen.view.hide-window-controls`).
- Extension popups anchor to the anchor of CustomizableUI's addons area, which Zen's build registers as `zen-site-data-icon-button` (the address bar's site button), not to the `addon-webext-overflowbutton` attribute (that one is only for extensions overflowing the toolbar). `card-tint.uc.js` re-registers the area with `unified-extensions-button` when `zen.theme.hide-unified-extensions-button` is off.
- Firefox's `moz-*` components (moz-select, moz-button, moz-toggle...) redeclare the design tokens on `:host`, so tokens set only on `:root` never reach them. The Components blocks set the tokens on the components themselves (every element in `content.css`).
- `::part()` rules in the mod's sheets never apply (user sheets). The sheets' rules do match inside components' shadow trees, so target the inner element directly (`.toggle-button`, `.menupopup-arrowscrollbox`, the panel's `slot[part="content"]`, `input[type="checkbox"]` inside `moz-checkbox`). A selector can't see past the shadow root, so these can't start with `:root:not([zen-private-window])`; key them on a variable the theme sets only outside private windows instead.
- Zen gives `#nav-bar` (and `#navigator-toolbox`) `position: inherit`: positioning its parent absolutely makes the toolbar absolute too, and it shrinks to its buttons.
- Customize Toolbar: Firefox animates drags with per-item `transform` shifts measured from each palette item's box (`DragPositionManager.sys.mjs`, top-level `omni.ja`), skipping only `[hidden]` items, and the palette items' own `transition` carries that slide. Zen hides Firefox View with `display: none`, which measures as (0, 0); `card-tint.uc.js` marks such wrappers `hidden` before each drag. Items placed in Zen's tab strip (hidden while customizing) end up wrapped twice in the palette (`wrapper-wrapper-...`) and show without icon or box; the theme hides them. Dragging one into a toolbar saved its inner wrapper id (`wrapper-ai-window-toggle`) as a placement, an invisible node that made Firefox refuse every drop into that toolbar; the script removes `wrapper-*` placements at startup.
- Firefox gives `.titlebar-buttonbox-container` `order: 1000` (last in whatever holds it) and Zen gives it `height: 100%`. With the sidebar collapsed, `#titlebar` is a grid whose auto rows share the spare height, so an extra child there needs its own `grid-template-rows`.
- Firefox won't start a tab drag on `.tab-close-button` (the tab's dragstart handler stops it). The collapsed sidebar shows that button over the icon, so with the script it lets the mouse through and `card-tint.uc.js` closes the tab on a click there.
- Collapsed tabs and the new-tab button are sized by Firefox's `--tab-collapsed-background-width` (48px), separately from Zen's `--tab-min-width`, which sets the sidebar's width.
- Customize Toolbar: Zen's `_preCustomize` (`ZenVerticalTabsManager.mjs`) switches every window to the expanded sidebar plus a top toolbar, without compact mode, and drops `zen-single-toolbar` from `:root`, so rules keyed on that attribute stop applying while customizing; `_postCustomize` rebuilds the real layout on `aftercustomization`. The script works on `customizationready` (after Zen's async rearranging) and puts things back on `customizationending`. Moving `#nav-bar` uses `moveBefore`, as Zen does. Firefox hides `.titlebar-buttonbox-container` in a `#nav-bar` directly inside `#navigator-toolbox` (window buttons only in the first toolbar), gives empty areas `min-width: 100px` while customizing, and `#nav-bar-customization-target` clips what overflows it.
- `#zen-sidebar-splitter` is absolutely positioned and takes no space; the gap between sidebar and page comes from margins.
- Moving this folder with the app dropped the `.git` folders; reconnect with `git init`, `git remote add`, `git fetch` and `git reset origin/main` (keeps files).

## Working with the user

- Commit locally and **push only when the user says so**; they batch several changes into one Sine update.
- Show mockups before building anything visual.
- Private windows keep Zen's own look.
- The user wants **one unified set of components across Zen** (buttons, fields, dropdowns, checkboxes, toggles, boxes, dialogs, menus, panels), not per-screen fixes. Extend the "Components" sections (Firefox design tokens such as `--button-*`, `--input-*`, `--select-*`, `--checkbox-*`, `--toggle-*`, `--box-*`, `--card-*`) in both `chrome.css` and `content.css` first, and only add element rules for what ignores the tokens. Corners are plain round everywhere (`corner-shape: round`).
- Related mod: `TaouMou/another-zen-load-bar` (loading bar; its default color follows `--zen-primary-color`, which this theme sets to the accent).
