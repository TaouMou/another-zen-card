---
name: zen-card-design
description: Design method and measurable checks for the Another Zen Card theme. Use when designing or restyling any part of it, choosing or changing a palette color, or reviewing why something in it looks off.
---

# Designing for Another Zen Card

The theme is **quiet**: the page is what the user came for, and the browser around it should be easy to read and otherwise unnoticed. Judge every choice by that.

Some of design can be measured and some is the user's taste. Settle the measurable part yourself, and bring only taste to the user.

`CLAUDE.md` holds the working rules (mockup first, one set of components, layouts to cover, testing). This skill covers what happens between the request and the edit.

## Steps

### 1. Pin the feel

Restate the request as the part of the window, what the user does there, and the feel in words that exclude something: "denser than the tab list", "as calm as the settings pages". "Clean" and "modern" exclude nothing. When the request leaves the feel open and the options would look clearly different, ask one question.

Done when you could reject a mockup by pointing at this sentence.

### 2. Look at what exists

Find the current rules, the comments beside them, and the closest component the theme already styles. List each color, radius, gap and duration the part uses, and the `--zc-*` variable behind it.

Done when every value has a variable or a stated reason to be on its own.

### 3. Mock it up

Show the current look beside the proposal, using the real palette values. For a new part or an open question of taste, show two or three proposals that differ in **one named thing** (density, emphasis, edges), so the user's pick tells you something. Include the states the part has: hover, selected, focused, disabled, open. Show one dark and one light palette, and both Cards and Flat when the part uses the surface roles.

Give your recommendation and its reason in a sentence. Report any rule below that a proposal misses.

Done when the user has picked one.

### 4. Build it

Change the variable or the shared component before adding an element rule. When a new value is needed, add a variable named for its role, with a comment saying why.

### 5. Check it

Run the palette check from the repo folder, before and after any color change:

```
python .claude/skills/zen-card-design/scripts/check_palette.py
```

It also tries colors that aren't in the CSS yet: `--frame`, `--text` and `--accent` together (plus `--light`), or `--muted 65`.

The palettes already miss some marks. Report the ones your change adds, removes or touches; changing the others is a visible change, so it needs its own mockup. The script only knows the declared colors, so measure any other pair (text on a tab's tint, on the soft background, under an `opacity`) from the rendered result.

Then go through the rules below one by one for the part you changed. Done when each is met, or its miss has been reported to the user.

## Measurable rules

**Contrast** (WCAG 2.2 AA)
- Text people need to read, muted text included: 4.5:1 on every surface it can sit on. Large text, from 24px or 18.67px bold: 3:1.
- Whatever identifies a control or its state (an icon, a checkmark, a focus ring, the only edge of a field): 3:1 against what's next to it.
- Exempt: disabled controls, and lines or fills that only decorate.

**State**
- Neighboring surfaces here are only about 1.1:1 apart, which is right for layers but too faint to be the only sign of a state. Pair a selected fill with a second cue, such as stronger text, an outline or the accent.
- Keyboard focus stays visible and looks different from hover.

**Color**
- Each variable keeps to its role: `--zc-line` for lines, `--zc-muted` for text and icons. A missing role gets a new variable.
- The accent marks what is selected, active or the main action. One filled or tinted main action per dialog.
- Warning, critical and success stay at least 15 degrees of OKLCH hue from the accent. Where a palette can't, add an icon or a label, which color-blind users need in any case.
- To fix contrast, change lightness and keep the hue.

**Layers**
- Dark palettes: what sits higher is lighter. Shadows are hard to see there, so the surface and its line do the work.
- Light palettes: surfaces step towards white, in steps too small to separate parts alone, so lines matter more.
- A menu or panel differs from what it opens over by its fill or its line.

**Shape and space**
- Reuse the gaps and radii already in the file. Inside a rounded box, inner radius = outer radius minus the padding between them, and never below 0.
- Space inside a group is smaller than space between groups.
- Things that line up in one layout should line up in the others; compare edges in pixels.

**Motion**
- Only to show what changed. Reuse the `--zc-float-*` timings, or stay between 100 and 200ms, with going out faster than coming in.
- Honor `prefers-reduced-motion`.

## Taste

These belong to the user: warmth, density, how round, how much accent, which layout is nicer. Offer options and a recommendation. Once the user picks, use that choice everywhere the same component appears. If it's a lasting preference that the code can't show, propose a line for `CLAUDE.md`.

## When something looks off

Check in this order, and stop at the first that explains it:

1. **Alignment**: edges or text baselines a pixel or two apart.
2. **Spacing**: gaps inside a group as large as those around it.
3. **Emphasis**: two things competing, or the wrong one leading. Blur a screenshot; what still stands out should be what matters.
4. **Contrast**: measure it.
5. **Consistency**: the same component styled differently elsewhere in Zen.

Name the cause and show the fix as a mockup.
