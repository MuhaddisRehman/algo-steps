# Plan: pixel-level visual parity with Byte Sized Algorithms

Feedback 7 Dec: "the header design doesn't match". The earlier pass matched features and layout but
not sizes, weights, colours or fonts. This pass compares each part of the page against the original
one at a time. It uses the computed styles measured in Chrome and the original's built stylesheet as
the reference for numbers (sizes, colours, spacing). The code, lesson text and art stay our own.

Method for every section: measure the original (`getComputedStyle` + bounding boxes), change ours,
then measure ours with the same script and screenshot both at the same window size. A section is
done only when the numbers agree.

## 0. Foundations (everything else depends on these)

- Fonts: Inter Variable (UI) and JetBrains Mono Variable (code), self-hosted via
  `@fontsource-variable/*`. Body 15px / 1.4, font-feature-settings `cv11, ss03, calt`, antialiased.
- Colour tokens for dark and light: page, paper, paper-raised, paper-sunk(-strong), line,
  line-soft, line-strong, ink 1–4, coral + deep + 50–300 + ink, code colours, hover, veil, stage,
  grid line. Dark is the default.
- Radii: card 14, control 8, chip 7. Shadows: card, control, coral, pop.
- Film-grain overlay (`body::after`, SVG noise, soft-light in dark).
- Icon base: stroke 1.9, round caps, 1.25em box.
- App grid: header row + workspace; min-width 1260 / min-height 860 on desktop.

## 1. Header (top bar): the part the user flagged

- 64px tall, 1px bottom line, padding 0 16 0 20. No menu button on desktop (it only shows ≤1260px).
- Brand: 32px dark rounded tile with a white line-art logo + "Algo" in 19px/780, "Steps" in a
  coral `mark` pill (dark ink on coral in dark mode). Gap 11.
- Nav: starts `clamp(28px, 22vw - 225px, 200px)` after the brand, gap `clamp(2px, .5vw, 12px)`.
  Items 39px tall, 14.8px/650, icon 19px, gap 10, radius 8. Active item coral with coral shadow.
- Tools (right): search box 40px, flex-basis 330, 1px line-strong border, paper-raised fill,
  14.5px hint, kbd chip; language button 40px with globe, "EN" and caret; theme button 40×40;
  credit = 34px tile with an X glyph + two lines ("designed by" 10.5px, handle 12.5px/700 in a
  coral mark).
- Responsive: kbd hidden ≤1480, credit text hidden ≤1340, icon-only nav + menu button ≤1260,
  nav hidden ≤900, compact search ≤640.

## 2. Workspace grid

- Columns `clamp(262px, 14.2vw, 276px) | 1fr | clamp(400px, 23.5vw, 440px)`, gap 14,
  padding 12 12 10 10.

## 3. Sidebar

- Head 42px: book icon, "Course" 16px/750, "86 lessons" 12px ink-3.
- Chapter rows 35px, caret 11.5px, folder 15.5px (coral when current), title 13.8px/560,
  count 12px ink-3. Smooth open/close (grid-template-rows 0fr→1fr).
- Lesson rows 33px min, 13.8px/500, file icon 12.5px; tree guide lines (vertical + elbow ticks);
  active row coral-100 fill, 620 weight; soon rows ink-4.
- Progress pill at the bottom: 46px card, "Progress" 700, 6px meter, count.

## 4. Lesson header

- h1 38px/800, letter-spacing −0.03em. Trail on the right: chapter number badge (ink tile),
  chapter name 14.5px/650, "LESSON 1 OF 4" 10.8px, then the small stairs thumbnail.

## 5. Stage

- Card with stage fill, radial vignette, 1px grid lines, inner margin 10 8.

## 6. Step timeline

- Padding 12 16 13; head "IN THIS LESSON" + key hints + "Step 1 of 7".
- Items min 104px; 30px number circles (1.5px border); 1.5px connecting line at 14.5px that
  fills coral up to the active step (half gradient on the active one); label 12.8px, active 680.
- Scroll arrows + fade masks when the steps overflow.

## 7. Step card (right rail)

- Padding 15 18 16 19. Head: "STEP 1 / 7" eyebrow + kind chip-tag (22px, 10.5px/700).
- Title 21px/780; body 14.2px/440, line 21px, gap 9.
- Note: coral-50 fill, coral-200 border, radius 10, 28px icon tile, eyebrow 10.5px, text 13.3px.
- Nav: Back btn (40px) + primary btn flex 1 with label left and arrow right.
- Page transitions: leaving page slides out 30px (0.15s), new page slides in after 0.11s.

## 8. Pseudocode panel

- Head 51px: coral code icon 19px + "Pseudocode" 17.5px/750.
- Code block: code-bg, JetBrains Mono 12.3px/470, line 19.8px; gutter 31px + 23px gap;
  non-active lines dim to 0.42; active lines coral left border + coral tint.

## 9. Side cards

- Card title 17.5px/750; chips 28px (13.5px/600); stat rows 34px with coral-100 active fill and
  coral chips; notes 13px ink-2. Binary-search card: cells 38px, count 22px/780, trail chips.
  Highlighted card: coral border + 3px coral-100 ring.

## 10. Overlays

- Finder: veil + 5px blur, panel 740px, field 58px, section labels 11px/680 caps, rows 54px with
  34px tiles, footer 42px. Language menu: 560px panel, two columns, 46px rows, 32px badges.
- Toast: 42px ink pill at top 74px, coral 26px icon circle, slide/scale in.

## 11. Light theme + responsive

- Check every section again in light mode, then at 1200, 860 and 390px widths.

## Order

0 → 1 (commit) → 2–4 (commit) → 5–7 (commit) → 8–9 (commit) → 10–11 (commit). Each commit
follows the repo convention with no AI co-author line.

## Status (7 Dec)

Sections 0–11 done and checked against the original by measured sizes and side-by-side
screenshots, in dark and light, at 1568, 1100 and 420px. Known, deliberate differences: our own
name and logo, our own lesson text and scenes (block shapes stay ours; colours, hatching and tags
follow the original's palette), and 71 "coming soon" lessons shown in muted text.
