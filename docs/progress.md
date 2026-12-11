# Progress

CS591 final project, due **Sun 13 Dec 2026, 23:59**. File naming: `muhaddis_mscs26002`.

- Option 3: this site, a clone of https://byte-sized-algorithms.vercel.app, plus a 3-minute
  ElevenLabs-narrated demo video.
- Option 1: a proposal PDF (`muhaddis_mscs26002.pdf`, expanded from
  `CS591/Assignments/03Assignment/task2-proposal.html`) plus its own 3-minute video.

## Plans

- [`plans/clone-parity.md`](plans/clone-parity.md) covers matching the content and features:
  catalogue, lesson model, shell, 21 languages, one lesson per chapter. **Done.**
- [`plans/visual-parity.md`](plans/visual-parity.md) covers matching the look section by section:
  tokens, top bar, sidebar, lesson head, stage, timeline, rail, overlays, scene, light theme and
  responsive layout. **Done.**
- [`plans/full-course.md`](plans/full-course.md) covers building every lesson (86 lessons, 529
  steps, matching the original's step counts, badges, notes and panels), with
  [`plans/lesson-recipe.md`](plans/lesson-recipe.md) as the recipe. **Done.**

## Done (as of 7 Dec 2026; all 86 lessons built)

| Commit  | What                                                                                                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 666afc4 | Shell: course outline (14 chapters, 86 lessons), finder, language menu                                                                                                                  |
| 64346d1 | One built lesson per chapter (15 total); the other 71 are "coming soon"                                                                                                                 |
| 07bc425 | Step card keeps the same height on every step                                                                                                                                           |
| 25ff2a3 | Top bar: sizes, fonts and colours match the original                                                                                                                                    |
| edfbb44 | Workspace, sidebar, lesson column and rail match the original                                                                                                                           |
| 81ec10e | Finder, language menu and toast match the original                                                                                                                                      |
| df63a6f | Scene palette, hatching and tag style match the original                                                                                                                                |
| 056c20d | Lesson-header staircase thumbnail: one step per chapter lesson, the current lesson in coral with a marker, finished lessons in blush                                                    |
| AS-4    | Chapter registries, custom step badges, shared scene pieces (BlockRow, GridBoard, NodeGraph)                                                                                            |
| AS-5    | Chapters 01–03: 17 new lessons; Two Pointers matched to the original's 6 steps                                                                                                          |
| AS-6    | Chapters 04–06: 17 new lessons; Balanced Brackets, Hash Tables and BSTs matched                                                                                                         |
| AS-7    | Chapters 07, 08, 10: 19 new lessons; Binary Heaps, BFS and Interval Scheduling matched                                                                                                  |
| AS-8    | Chapters 09, 11–14: 16 new lessons; Binary Search, Simple Sorts, Subsets, Grid Paths, Bits & Masks and P vs NP matched                                                                  |
| AS-3    | Stage camera fits each step's scene to the stage's shape and eases between steps, as the original does; Big-O labels and n tag no longer hidden; Binary Search target rests on its base |

Checks run: `pnpm exec tsc -b`, `pnpm lint` and `pnpm build` pass. Compared with the original in
Chrome by measured sizes and side-by-side screenshots, in dark and light themes, at 1568, 1100 and
420px wide.

Deliberate differences from the original:

- our own name (AlgoSteps) and logo
- our own lesson text, code and block shapes
- "designed by @DilumSanjaya" as credit
- P vs NP keeps its subset-sum example (the original uses a delivery round); a few lessons use
  their own example data
- the interface is translated, but lesson content stays in English

## Next

1. **User review of the clone.** Fix any further differences the user points out. _(current step)_
2. After the user accepts the clone:
    1. Option 3: write the demo video script, generate the ElevenLabs narration, record and edit
       the 3-minute video.
    2. Option 1: write the proposal PDF, then its 3-minute video.
3. Optional, only with the user's explicit yes: deploy to Vercel.

## Rules for this project

- No video script until the clone is accepted.
- Do not copy the original's code, text or art.
- Use pnpm.
- Commit format `<type>(<scope>): <subject>`, with no AI co-author line.
- Prettier: 4 spaces, double quotes, width 100.
- Plans live in `docs/plans/`.
