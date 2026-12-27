# Another Zen Card

A solid theme for Zen Browser, installed through the Sine mod manager. Repo: `TaouMou/another-zen-card`.

- `chrome.css`: the browser window (palettes, card, address bar, tabs, components), plus Zen's settings window at the end
- `content.css`: settings pages and browser dialogs
- `card-tint.uc.js`: chrome script for what CSS can't do (the name is historical; renaming it would leave the old file in installed copies)
- `preferences.json`: the settings Sine shows
- `theme.json`: Sine's manifest

Each rule or feature is explained in a comment beside its code; read that before changing it.

## Working with the user

- **Test before suggesting a push.** A check in a headless copy isn't enough for anything visible: the change must first be seen working in the user's own browser, by them or in a screenshot. Until then, end by helping them try it locally (Testing, below), not by offering a release.
- Commit locally, and **push only when the user says so**; they batch several changes into one Sine update.
- **Show a mockup first, for changes as well as new things.** Before editing how anything looks, show the current look beside the proposed one and wait for the user's OK. A fix that only restores the intended look needs no mockup.
- Private windows keep Zen's own look.
- The user wants **one unified set of components across Zen** (buttons, fields, dropdowns, toggles, dialogs, menus, panels), not per-screen fixes. Extend the "Components" sections (Firefox design tokens such as `--button-*`, `--input-*`) in both `chrome.css` and `content.css` first; add element rules only for what ignores the tokens. Corners are plain round everywhere.
- With the top toolbar, the user wants to type in the existing address field, not see a new one appear: opening it must not move or recolor anything.

## Keeping this file useful

Don't log changes here. Why a rule exists goes in a comment beside it; what changed goes in the commit message. Add a line only if it would help with *different* future work and can't be seen from the code (a platform rule, a testing trap, a user preference). Prefer correcting or replacing a line to adding one.

## Releasing

Sine updates a mod only when `updatedAt` in `theme.json` is newer than the installed copy. On every push, set it to the current UTC time as a full ISO timestamp and bump `version`.

## How Sine loads the mod

- Mod CSS is a **user sheet** and Zen's rules are author rules, so every override of Zen needs `!important`.
- Read dropdowns with `@media -moz-pref("mod.zencard.palette", "ink")` and checkboxes with `@media -moz-pref("...")`; this also works in `content.css`. Don't match Sine's attributes with `:root:has()`: it slows the whole window. String settings become `--mod-zencard-*` variables on `:root`, in `chrome.css` only.
- With no pref saved yet, the CSS must give the intended default (name checkboxes so that "off" is the default).
- Scripts only run with `sine.allow-unsafe-js` on, so the CSS must look right without the script.
- `::part()` rules never apply. Rules do match inside components' shadow trees, so target the inner element directly (`.toggle-button`). Those selectors can't start from `:root`; key them on a variable set only outside private windows.
- Firefox's `moz-*` components redeclare design tokens on `:host`, so set tokens on the components themselves, not only on `:root`.

## Conventions

- Surfaces (`mod.zencard.surface`: `cards` or `flat`): use the "Surface roles" variables (`--zc-dock`, `--zc-selected`, `--zc-field`...) for whatever differs between the two, and the palette directly for the rest.
- `mod.zencard.softbackground` makes the window see-through on Windows and macOS (on Linux only with `zen.widget.linux.transparency`), so anything Zen draws under the window's background shows through there.
- In the script, wrap every handler and observer callback in `timed("<feature>", fn)`, which names it in the Firefox Profiler.
- Never use a transform on an ancestor of `#urlbar`: it traps the floating address bar. Use offsets.
- Variables like `--toolbar-field-color` resolve on `:root`; to recolor part of the toolbar, redeclare them there.
- `#nav-bar` and `#navigator-toolbox` have `position: inherit`, so positioning a parent changes them too.

## Finding how Zen works

Check selectors in Zen's source before relying on them. The installed build is the reference, as it also has Firefox's own styles: `C:\Program Files\Zen Browser\browser\omni.ja` is a zip (Zen's styles in `chrome/browser/content/browser/zen-styles/`, Firefox's in `chrome/browser/skin/classic/browser/`, some Zen scripts in `modules/zen/`), and the top-level `omni.ja` holds the rest. Zen's repo is `zen-browser/desktop`.

State lives in attributes:

- `:root`: `zen-single-toolbar` (sidebar-only layout), `zen-compact-mode`, `zen-right-side`, `zen-private-window`, `inDOMFullscreen`, `popup-window`, `zen-little-window`, `customizing`. While customizing, Zen drops `zen-single-toolbar`; the script sets `zc-customize-layout` instead.
- `#urlbar`: `[breakout-extend]` while open, `[zen-floating-urlbar="true"]` when floating, `[focused]` (empty, not `="true"`). It opens about 60ms after the click.
- Compact mode prefs: `zen.view.compact.hide-tabbar` (default on) and `zen.view.compact.hide-toolbar` (default off); both on hides both.

A visual change usually has to hold in: top toolbar and sidebar-only layouts, compact mode, collapsed sidebar, Cards and Flat, light and dark, soft background on.

## Testing

- **In the user's browser:** Sine runs the copy in `chrome\sine-mods\2bf83ae5-3622-4522-9174-fe2d6825a333\` in their profile, not this folder. To try a change before a push, copy the changed files there (ask first), then have them restart Zen.
- **In a test copy:** never launch a test instance from the installed Zen folder, as a waiting update gets installed under the user's open browser. Copy the folder, add `distribution/policies.json` with `DisableAppUpdate`, replace `config.js` (it loads Sine) with an empty file rather than deleting it (Zen won't start without it), and use a throwaway profile with `--headless --no-remote --marionette --remote-allow-system-access` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1`. Load the CSS through the style sheet service as a `USER_SHEET`.
- Headless shows computed styles, not how a see-through window looks. An unfocused window loses the see-through, so take screenshots with Zen focused.
- For in-between steps when something opens, sample its box and colors every frame.
- Linux, real popups: use a nested `kwin_wayland --virtual` (a copy with that exact name) under `dbus-run-session --config-file`, with a bus config that has no service folders; otherwise KDE's portal helper crashes and the user gets a notice each time.
- A window from `ZenSettings.open()` first holds a blank document that already reads as `complete`; wait for `gZenSettingsWindow`.
- Don't call `browser.drawSnapshot` on a page that is still loading: it forces layout early and the page flashes unstyled.

## Tried and dropped

- Site tint (Nov 2026): slowed page loads and looked bad on pictures.
- Blurred menus (Dec 2026): Zen can't ask for blur on Linux, and a patched KWin blur didn't work on the user's desktop. Menus stay solid.
