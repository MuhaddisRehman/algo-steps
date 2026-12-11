# Plan: code splitting with lazy-loaded functional components (AS-10)

## Context

The user asked to "apply code splitting and lazy functional components", then said "don't just fix
right now". So nothing gets committed until this plan is approved. Work is already drafted,
uncommitted, on branch `refactor/AS-10-code-splitting`. Main is untouched at 6ecb755.

The problem: all 86 lessons are bundled into a single JS file over 500 kB, and Vite warns about it.
Every visitor downloads every lesson's code before seeing one. The goal is to download only the
shell up front, then each lesson the first time it is opened, with no visible change in behaviour.

## Approach (already drafted; it gets reviewed, browser-tested, then committed)

1. **Lessons load on demand.** Each chapter registry (`src/lessons/chapters/*.ts`) exports
   `LOADERS: Record<id, () => import("../<id>")…>` instead of importing its lesson modules.
   `src/lessons/types.ts` gets `LessonLoader`.
2. **The course outline works without lesson code.**
    - `src/lessons/catalogue.ts` rows gain `stepCount` (the audited counts, 529 in total).
    - `src/lessons/index.ts` builds `COURSE` with `isBuilt` and adds `loadLesson(id)`: cached, it
      retries after a failed load, and in dev it logs an error if a module's step count differs from
      the catalogue's.
    - It also adds `loadAllLessons()`.
    - The sidebar and finder read `isBuilt` and `stepCount`.
3. **Lazy page.** `src/pages/lazy-lesson-page.tsx` gives each lesson one `React.lazy` component,
   wrapped in `<Suspense>`.
    - The fallback is the same frame as the lesson (header plus an empty stage), so the layout does
      not jump.
    - The next lesson is prefetched 1.5 s after the current one appears.
4. **Lazy overlays.** In `src/app.tsx`, `Finder` and `ComingSoonLesson` become `lazy()` imports.
    - `src/lib/use-loaded-lessons.ts` loads every lesson when the finder opens, so step-title search
      keeps working.
5. **Chunking.** `manualChunks` in `vite.config.ts` puts React in a `react` chunk, and the shared
   drawing pieces (iso components, side panels, frame-finder, graph and heap helpers) in
   `lesson-kit`. Lessons don't duplicate them.
    - Current output: react 223 kB, app 73 kB, lesson-kit 14.5 kB, lessons 1.4–7 kB each. No size
      warning.

**Trade-offs to accept:**

- Step counts are now stored twice: in the catalogue and in each module. The dev check reports any
  mismatch.
- Opening the finder downloads every lesson, but only once.
- The first visit to a lesson takes one small extra request. The skeleton covers it.

## Steps

1. Write this as `docs/plans/code-splitting.md` in the repo.
2. Review the diff once more, and run `pnpm dlx prettier@3 --check` on the changed files.
3. Browser test (see Verification). Fix anything found.
4. Update the CLAUDE.md architecture notes:
    - registries export `LOADERS`
    - `stepCount` lives in the catalogue
    - add `LazyLessonPage`
5. Update `docs/plans/lesson-recipe.md`: register a lesson as a loader line and add its
   `stepCount` to the catalogue.
6. Log the prompts in `docs/prompts.md` as entries 39 onward:
    - "apply code splitting and least functional components"
    - "don't just fix right now"
    - "/plan"
    - "ok"
7. Commit as `refactor(app): load lessons on demand with react lazy` with no co-author line, plus a
   docs commit. Merge into main with `--no-ff` and delete the branch.

## Verification

- `pnpm exec tsc -b`, `pnpm lint` (zero warnings) and `pnpm build` pass with no chunk-size
  warning.
- With `pnpm preview` and the Network panel open in Chrome:
    - the first load fetches only react, the app chunk, lesson-kit and the current lesson's chunk
    - "Next lesson" opens with no visible wait, because of the prefetch
    - a deep link like `#/edit-distance/3` opens on the right step
- The existing walk script visits all 86 lessons × every step: no console errors, `.stage` svg
  present, no step-count mismatch logged.
- Finder: searching a step title (for example "swap") finds results, and the footer shows "86
  lessons · 529 steps".
- Dark and light themes, wide and narrow widths: no layout jump while a lesson loads.
