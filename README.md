# Another Zen Card

A solid theme for [Zen Browser](https://zen-browser.app).

- **Fixed palettes** instead of the workspace gradient: no transparency, blur, grain or gradients unless you turn on the soft window background
- **Two surface styles**: Cards outlines the sidebar and the page; Flat puts the sidebar straight on the window, so the page is the one bright surface
- **Soft window background** (optional): the blurred desktop shows through on Windows 11 and macOS, in the gaps around the cards, or behind the whole sidebar in Flat. On Linux it needs a little setup (below). Everywhere else you get a subtle gradient. The cards and the page stay solid
- **One card**: the top toolbar and the page share one outlined card
- **Panel sidebar**: the sidebar is its own outlined card beside the page, with a quiet space label, a segmented space switcher and plain line icons in the footer
- **Centered address bar**: just the domain in the middle of the toolbar, with no box until you hover or type (the domain-only part uses the script). A boxed version and Zen's full-width bar are also available
- **Window buttons in the sidebar**: minimize, maximize and close become three small dots at the start of the sidebar's top row, or stacked at the top of a collapsed sidebar (Windows and Linux, sidebar on the left; uses the script)
- **Customize Toolbar in your layout**: in the sidebar-only layout, Customize shows the toolbar where Zen puts it, in the sidebar; with the sidebar collapsed, the sidebar stays narrow (the script)
- **Compact mode**: whatever Zen hides (the sidebar, the toolbar or both) comes back as a floating card lined up with the page card, fading in with a short slide; a faint mark at the window's edge shows where the hidden sidebar is, and the address bar no longer takes focus at startup (the script)
- **Six active tab styles**: soft fill with a thin border, outline, accent tint, inverted, text only, accent dot
- **Ghost tabs**: tabs that aren't loaded yet are faded and grey
- Optional serif or mono interface font
- **Settings pages** (about:preferences, about:addons, about:config...) use the same palette. The Custom palette falls back to Warm graphite there

Private windows keep Zen's own look.

## Palettes

Each palette has a dark and a light version. By default the theme follows Zen's light/dark setting (the sun, moon and auto buttons in Zen's theme panel); the **Mode** setting can force dark or light instead.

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
4. For the full card look, switch Zen to the **Sidebar and top toolbar** layout (or set `zen.view.use-single-toolbar` to `false` in `about:config`). In the sidebar-only layout, the page alone becomes the card.

In the Flat surface style, the built-in palettes use a slightly deeper background, so the page stands out without outlines around the sidebar.

To show the desktop on Linux, set `zen.widget.linux.transparency` to `true` in `about:config`, restart Zen and turn on the soft window background. Zen doesn't ask for blur on Linux, so the desktop looks sharp unless something else blurs it, such as a KWin add-on with force blur. If yours does, turn on "My desktop blurs Zen's window" and Flat's sidebar shows the desktop too; without it, Flat keeps the gradient.

The theme replaces the colors from Zen's theme picker, so changes made there won't show while it's on.

## Settings

| Setting | Default |
|---|---|
| Palette | Warm graphite |
| Mode | Follow Zen's light/dark setting |
| Custom background, text and accent colors | Warm graphite's colors |
| Custom palette is light (Custom ignores Mode) | Off |
| Surface style | Cards |
| Soft window background | Off |
| My desktop blurs Zen's window (Linux) | Off |
| Active tab style | Soft fill |
| Address bar style | Centered, no background (domain only) |
| Interface font | System |
| Don't fade tabs that aren't loaded yet | Off |

For a separate Extensions button in the toolbar (instead of extensions inside the address bar's site panel), set `zen.theme.hide-unified-extensions-button` to `false` in `about:config` and restart Zen. The theme styles both panels.

## Works well with

- [Another Zen Load Bar](https://github.com/TaouMou/another-zen-load-bar): turn off its custom color to follow this theme's accent.
- [Zen Folder Tree Connectors](https://github.com/JustAdumbPrsn/ZenFolderTreeConnectors): tree lines in folders.

## License

MIT
