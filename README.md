# Another Zen Card

A solid theme for [Zen Browser](https://zen-browser.app).

- **Fixed palettes** instead of the workspace gradient: no transparency, blur, grain or gradients unless you turn on the see-through background
- **Two styles**: Cards floats everything as round islands on the window (Essentials, tabs, the sidebar's footer, the top toolbar and the page), each with a thin border; Flat puts the sidebar straight on the window, so the page is the one bright surface
- **Quick buttons above your tabs**: the sidebar has three buttons, for a new tab, reopening a closed tab and compact mode, and Customize Toolbar can change them: drag in any other button, extensions included. The space's name sits right above its tabs with an arrow for its menu. Collapsed, the buttons stack; right-click them for the space's menu (the script adds the buttons)
- **See-through background** (optional): the blurred desktop shows through on Windows 11 and macOS, in the gaps around the cards, or behind the whole sidebar and toolbar in Flat. On Linux it needs a little setup (below). Everywhere else you get a subtle gradient. The cards and the page stay solid
- **Page card**: the page is a card; the top toolbar matches the sidebar, as an island of its own in Cards and straight on the window in Flat
- **Panel sidebar**: in Cards the sidebar is three islands beside the page (one when collapsed, or floating in compact mode), with a quiet space label, a segmented space switcher and plain line icons in the footer
- **Matching menus**: every right-click menu has the same roomy rows and an icon beside each command, from Zen's own icon set.
- **Quick animations**: menus, panels, dialogs, notifications and the address bar's results grow in, checkmarks pop, and buttons give when pressed. They follow your system's reduced motion setting and can be turned off (the script makes menus animate every time instead of only the first; on macOS menus and panels keep the system's own)
- **Smooth sidebar**: opening or closing the sidebar (compact mode) fades it in place while the page and toolbar glide into the space (needs the script).
- **Three address bars** for the top toolbar: Plain (just the domain in the middle, no box, brightening on hover), Boxed (the same in an outlined box) and Full width (the box across the whole toolbar, with the full address). The domain-only part uses the script
- **Slim Library**: one floating card over the page, with your window showing around it. The sections are a narrow rail of small icons, and history, downloads and routes are one-line lists with room for their titles. Hover an icon for its name, or a row for its full title, address and date (tooltips and the short site names use the script).
- **Type right in the address field**: click it and it shows the full address, ready to edit, without moving, growing or covering the page; suggestions drop down below it like a menu. In the sidebar-only layout, where the field is narrow, a wider card opens over it. When the field is hidden (a hidden sidebar, fullscreen), the card opens at the top middle of the window (this part uses the script).
- **Window buttons as dots**: minimize, maximize and close become three small dots. They stay at the right end of the top toolbar, whether the sidebar is open or closed; in the sidebar-only layout they start the sidebar's top row (Windows and Linux, sidebar on the left; that move uses the script)
- **Customize Toolbar in your layout**: in the sidebar-only layout, Customize shows the toolbar where Zen puts it, in the sidebar; with the sidebar collapsed, the sidebar stays narrow (the script)
- **Little window**: the small window Zen opens for links follows the window style too, with the same gaps, page card and quiet buttons
- **Compact mode**: whatever Zen hides (the sidebar, the toolbar or both) comes back as a floating card lined up with the page card, fading in with a short slide; a faint mark at the window's edge shows where the hidden sidebar is, and the address bar no longer takes focus at startup (the script)
- **Four active tab styles**, all see-through so they suit the see-through background: Soft (gray), Accent (accent tint), Bright (frosted) and Accent bar (Soft with a small accent bar)
- **Ghost tabs**: tabs that aren't loaded yet are faded and grey
- **Settings in a tab** (optional): the Settings button opens the full settings page in a tab instead of Zen's settings window (the script)
- Optional serif or mono interface font
- **Zen's settings window** is solid on every system, in the theme's colors, with the same buttons, fields and toggles as the settings pages
- **Settings pages** (about:preferences, about:addons, about:config...) use the same palette. The Custom palette falls back to Warm graphite there

Private windows keep Zen's own look.

## Palettes

Each palette has a dark and a light version. By default the theme follows Zen's light/dark setting (the sun, moon and auto buttons in Zen's theme panel); the **Light or dark** setting can force dark or light instead.

| Palette | Dark | Light |
|---|---|---|
| Warm graphite (default) | `#1f1e1d` / `#e8e6dc`, accent `#d97757` | `#efede6` / `#1f1e1d`, accent `#c96442` |
| Neutral ink | `#141414` / `#e6e6e6`, accent `#6aa6ff` | `#ececec` / `#1a1a1a`, accent `#2f6fdb` |
| Cool slate | `#14171b` / `#e3e7ec`, accent `#5fd4a4` | `#e7ebef` / `#15181c`, accent `#168a5e` |
| Custom | your own hex codes, with its own light switch | |

## Install

1. Install [Sine](https://github.com/CosmoCreeper/Sine).
2. Some features use a small script (marked below), and Sine only runs scripts from mods outside its store when you allow it: open Sine's settings and turn on **installing JS from unofficial sources**. Without it the theme still works, without those features.
3. In Sine's install box, enter `TaouMou/another-zen-card` and click **Install**, then restart Zen.
4. The theme works in both of Zen's layouts. For the centered address bar, use the **Sidebar and top toolbar** layout (or set `zen.view.use-single-toolbar` to `false` in `about:config`).

To show the desktop on Linux, set `zen.widget.linux.transparency` to `true` in `about:config`, restart Zen and turn on the see-through background. Zen doesn't ask for blur on Linux, so the desktop looks sharp unless something else blurs it, such as a KWin add-on with force blur.

The theme replaces the colors from Zen's theme picker, so changes made there won't show while it's on.

## Settings

| Setting | Default |
|---|---|
| Palette | Warm graphite |
| Light or dark | Auto (follows Zen) |
| Custom palette: Background, Text, Accent | Warm graphite's colors |
| Custom palette: Light palette (replaces Light or dark) | Off |
| Style | Cards |
| See-through background | Off |
| Active tab | Soft |
| Address bar | Plain (domain only, no box) |
| Font | System |
| Keep unloaded tabs bright | Off |
| Open settings in a tab | Off |
| Turn off animations | Off |

For a separate Extensions button in the toolbar (instead of extensions inside the address bar's site panel), set `zen.theme.hide-unified-extensions-button` to `false` in `about:config` and restart Zen. The theme styles both panels.

## Works well with

- [Another Zen Load Bar](https://github.com/TaouMou/another-zen-load-bar): turn off its custom color to follow this theme's accent.
- [Zen Folder Tree Connectors](https://github.com/JustAdumbPrsn/ZenFolderTreeConnectors): tree lines in folders.

## License

MIT
