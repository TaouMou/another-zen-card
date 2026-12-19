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
| My desktop blurs Zen's window (Linux) | `mod.zencard.desktopblur` | Off |

With both at their defaults, nothing changes from before.

### Flat

- Sidebar: no border or background; sits on the window frame.
- Page: a subtle 1px border, no shadow. The gaps stay Zen's own setting.
- Top toolbar layout: toolbar and page are one sheet, without the line between.
- Selected tab ("Soft fill"): the page color with the same subtle border. The
  selected Essential and space take the page color without one. The other
  active tab styles keep their own look.
- Address field in the sidebar, Essentials and the space switcher's track: one
  quiet fill, no borders.
- A wider step between frame and page. Custom keeps its frame color.
- Compact mode: whatever floats over the page stays a solid card.

### Soft window background

Works with both styles and only changes the window's background; cards and the
page stay solid.

- Windows 11 and macOS: the blurred desktop through a tint. Cards uses 50% of the
  frame color. Flat uses 45%, white in light mode and the frame color in dark, so
  the desktop colors the whole sidebar (revised the same day: 72% of the frame
  color hid it). In Flat the selected tab and the fields are see-through fills
  and the window dots are stronger.
- Linux, Flat, with `zen.widget.linux.transparency` and the "my desktop blurs
  Zen's window" setting on: the same.
- Linux, Cards, with `zen.widget.linux.transparency` on: the desktop through
  the same 50% tint, not blurred. Nothing sits on the background in Cards, so it
  stays readable.
- Linux, both styles: a soft 1px rim around the see-through window, except when
  it's maximized, tiled or full screen. Windows and macOS draw their own edge.
- Elsewhere, and with reduced transparency: a vertical gradient of the frame
  color, 4 levels lighter at the top and 4 darker at the bottom. Zen 1.27.1b
  has no KWin blur protocol, and the desktop showing through sharp behind
  Flat's tabs was rejected.

## Not included

Bold folder names, dimmed subdomains, accent-colored gradients, grain and
private windows.

## Approaches

1. **A setting beside Cards (chosen):** nobody's setup changes on update, at the
   cost of a second set of surface values to maintain.
2. Replace Cards with Flat: less CSS, but changes every install.
3. Only drop some outlines: smallest change, but looks unfinished.
