# Flat surface style and soft window background

Status: approved 2026-12-19. Mockups: https://claude.ai/artifact/As8BzUCnyYsdebYaPmqZTq

## Why

The theme outlines the sidebar, page, address field and selected tab. The Zen
changelog screenshot that prompted this looks sleeker because the page is the
one bright surface and almost nothing has an outline.

## Settings

| Setting | Pref | Default |
|---|---|---|
| Surface style: Cards / Flat | `mod.zencard.surface` (`cards`, `flat`) | Cards |
| Soft window background | `mod.zencard.softbackground` | Off |

With both at their defaults, nothing changes from before.

### Flat

- Sidebar: no border or background; sits on the window frame.
- Page: a subtle 1px border, no shadow. The gaps stay Zen's own setting.
- Top toolbar layout: the toolbar sits on the window frame like the sidebar, and
  the page is a sheet of its own. In Cards the toolbar is a solid card, like the
  sidebar (since Dec 25; 0.9.0 left it bare in both styles).
- Selected tab ("Soft fill"): the page color with the same subtle border. The
  selected Essential and space take the page color without one. The other
  active tab styles keep their own look.
- Address field in the sidebar, Essentials and the space switcher's track: one
  quiet fill, no borders.
- The same palette as Cards. A wider step between frame and page was tried and
  dropped: the two styles should share their colors.
- Compact mode: whatever floats over the page stays a solid card.

### Soft window background

Works with both styles and only changes the window's background; cards and the
page stay solid.

- Windows 11 and macOS: the blurred desktop through the frame color at 85%, in
  both styles. Lighter tints (50% in Cards, 45% in Flat) were tried on a real
  desktop and let too much of the wallpaper's color through.
- Linux, both styles, with `zen.widget.linux.transparency` on: the same. It's
  only blurred if something like a KWin add-on does it, but at 85% Flat's tabs
  stay readable without blur too, so there's no separate setting for it.
- Linux, both styles: a soft 1px rim around the see-through window, except when
  it's maximized, tiled or full screen. Windows and macOS draw their own edge.
- Elsewhere, and with reduced transparency: a vertical gradient of the frame
  color, 4 levels lighter at the top and 4 darker at the bottom. Zen 1.27.1b
  has no KWin blur protocol of its own.

## Not included

Bold folder names, dimmed subdomains, accent-colored gradients, grain and
private windows.

## Approaches

1. **A setting beside Cards (chosen):** nobody's setup changes on update, at the
   cost of a second set of surface values to maintain.
2. Replace Cards with Flat: less CSS, but changes every install.
3. Only drop some outlines: smallest change, but looks unfinished.
