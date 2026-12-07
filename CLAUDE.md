# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AlgoSteps is the CS591 final project (Option 3, "Simulation Website Clone"): a clone of the layout,
navigation and interaction style of https://byte-sized-algorithms.vercel.app. It shows step-by-step
algorithm simulations on an isometric SVG stage. Current status, deadline and next steps are in
`docs/progress.md`. The plans used to match the original are in `docs/plans/`.

## Commands

Use **pnpm** (not npm or yarn).

```bash
pnpm install
pnpm dev            # Vite dev server
pnpm build          # tsc -b && vite build -> dist/
pnpm lint           # ESLint (flat config in eslint.config.js)
pnpm exec tsc -b    # type-check only
pnpm preview        # serve dist/
```

There is no test suite. A change is checked by running `tsc -b`, `pnpm lint` and `pnpm build`, then
looking at it in the browser next to the original (dark and light themes, wide and narrow widths).

## Architecture

React 19, TypeScript and Vite, with hand-written SVG and CSS. No router, UI library or animation
library.

- **Routing**: hash routes `#/<lesson-id>/<step>` (1-based step), read by `useHashRoute` and changed
  by `navigate()` in `src/lib/use-hash-route.ts`. `src/app.tsx` turns the route into a lesson and a
  step index, and renders `LazyLessonPage` if the lesson is built or `ComingSoonLesson` if not.
- **Code splitting**: each lesson module is its own chunk, loaded on first visit. `LazyLessonPage`
  (`src/pages/lazy-lesson-page.tsx`) wraps `LessonPage` in `React.lazy` + `Suspense`, shows the
  lesson header and an empty stage while loading, and prefetches the next lesson. `Finder` and
  `ComingSoonLesson` are lazy too; the finder loads every lesson (`useLoadedLessons`) to search step
  titles. `vite.config.ts` splits out `react` and the shared `lesson-kit` chunk. Plan:
  `docs/plans/code-splitting.md`.
- **Course model**: `src/lessons/catalogue.ts` holds the full outline (14 chapters, 86 lessons, with
  ids, step counts, titles and subtitles). Each chapter has a registry,
  `src/lessons/chapters/<chapter-id>.ts`, whose `LOADERS` map gives a dynamic `import()` per built
  lesson; `src/lessons/index.ts` joins them with the catalogue to produce `COURSE` (with `isBuilt`)
  and `loadLesson(id)`. The sidebar, finder, step counts and "Next lesson" links all come from
  `COURSE`, so a new lesson needs its module, its step count in the catalogue and one loader line in
  its chapter file. In dev, `loadLesson` logs an error if the two step counts differ.
  The step-by-step recipe for a lesson is `docs/plans/lesson-recipe.md`.
- **Lesson modules** (`src/lessons/<id>.tsx`, typed by `Lesson<Input, Frame>` in `types.ts`):
  `makeFrames(input)` runs the real algorithm and records a snapshot (frame) after each meaningful
  operation. Each entry in `steps` points at a frame index, has a `kind` (shown as the badge unless
  a custom `badge` text is given) and an optional note, and can name a side `panel` to outline. `Scene` draws the frame on the stage, `Side` draws
  `SidePanel` cards, and `activeLines(frame)` picks the pseudocode lines to highlight. Use
  `tourFrames` when the tour needs frames other than `makeFrames(input)`. The animation follows the
  frames, so put algorithm logic in `makeFrames` and not in the scene.
- **Shared lesson pieces**: each lesson defines `TOUR = makeFrames(DEFAULT_INPUT)` and
  `at = frameFinder(TOUR, id)`, and its steps use `frame: at(predicate)` or `TOUR.length - 1`,
  never hand-counted indexes (Big-O is the exception: its tour is a hand-written frame list).
  `frameFinder` throws if nothing matches. Side panels are built from `SidePanel`, `CellRow` and
  `StatRow`, with `countLabel` for plural badges.
- **Isometric drawing**: `src/lib/iso.ts` has the projection maths (`project`, and face transforms
  for text lying on blocks). `src/components/iso/` has the drawing pieces (`Stage`, `Block`, `Shelf`
  with the shared `SHELF` geometry, `Tag`, floor text, edges and arrows) and larger shared pieces:
  `BlockRow` (a row of values on a shelf), `GridBoard` (tables, boards, mazes) and `NodeGraph`
  (trees, heaps, graphs), with their layout maths in `layout.ts`. Lessons build their scenes from
  these.
- **Camera**: lessons do not set a viewBox. `Stage` measures where each step's scene settles (a
  hidden copy with motion off), fits it to the stage's shape and eases there
  (`src/lib/use-fitted-view.ts`), capped so small scenes keep the same tag and text size.
- **State**: theme, progress (completed lessons), recent lessons and language are hooks in
  `src/lib/`, stored in localStorage through `safe-storage.ts`, which never throws.
- **i18n**: `src/lib/i18n.ts` has interface strings for 21 languages. Arabic and Hebrew switch the
  page to right-to-left. Lesson content is English only, on purpose.
- **Styles**: `src/styles/index.css` imports one CSS file per area (`tokens.css` holds the
  dark/light design tokens, then layout, top-bar, sidebar, lesson, rail, overlays and scene).
- **Motion** must respect `prefers-reduced-motion`.

## Project rules

- Do not copy the original site's code, lesson text or art. All lesson content is written for this
  project. Keep our own name (AlgoSteps) and logo. The "designed by @DilumSanjaya" link is credit
  and stays.
- Each feature or change gets its own short-lived branch from `main`, named
  `<type>/AS-<n>-<short-description>` (e.g. `refactor/AS-2-shelf-row`). There is no ticket tracker:
  `AS-<n>` is a running number, one higher than the highest used in any branch or merge commit
  (`git log --all --oneline | grep -o 'AS-[0-9]*'`). Merge it back into `main` with `--no-ff` when
  done and delete it. Do not commit straight to `main`.
- Commits use `<type>(<scope>): <subject>` and must **not** have an AI co-author line.
- Prettier: 4-space indent, double quotes, width 100, trailing commas es5, `arrowParens: avoid`.
- Files are kebab-case. Names are not abbreviated, and booleans use the `is`/`has`/`can`/`should`
  prefixes.
- Imports are grouped as in the existing files: type imports first, then value imports, each group
  sorted by line length.
- Lesson files may export non-component values (ESLint `react-refresh` is turned off for
  `src/lessons/**`).
- New plans go in `docs/plans/`. Do not write the demo video script until the user accepts the
  clone, and deploy to Vercel only if the user explicitly says yes.
