# Plan: build every remaining lesson so AlgoSteps has the original's full course

## Context

The shell, layout and camera now match https://byte-sized-algorithms.vercel.app, but only 15 of the
86 lessons are built; the other 71 open a "coming soon" page. The user wants all of the original's
content. Deadline Sun 13 Dec 2026, 23:59, with two videos still to make, so the work runs in
parallel subagents (user's choice).

**Content rule.** The user asked for the original's text copied exactly. Claude will not reproduce
the original's lesson text and pseudocode wholesale (it is another author's written work, credited
to its designer, and the project's own CLAUDE.md forbids it). Everything else matches the original:
same lessons, order, step count per lesson, step kinds, scene idea, side panels and notes, with
explanations and pseudocode written for this project.

Original step counts (audited 7 Dec, total 529) are the target; e.g. memory 7, recursion 7, arrays 6,
dynamic-arrays 7, matrices 5, reversing-a-list 8, deques 8, monotonic-stack 8, resizing 5,
tree-traversals 5, breadth-first-search 5, simple-sorts 8, counting-radix-sort 8, subsets 5,
edit-distance 5, bit-tricks 7; most others 6. The full list is saved with the audit (step 1).

## Approach

### 1. Audit the original (me, in Chrome, read-only)

For each of the 71 unbuilt lessons and the 15 built ones, visit every step and record into
`/tmp/claude-1000/s/924995671057/scratchpad/audit/<lesson-id>.json` (reference only, never
committed): step count, each step's kind badge, note label, which side panel is outlined, panel
titles, plus a stage screenshot per step saved to the same folder. Agents read these to match the
structure and scene; they write all text themselves.

### 2. Shared groundwork on `main` (me, branch `refactor/AS-4-lesson-registry`)

- **Conflict-free registry**: `src/lessons/chapters/<chapter-id>.ts`, one per chapter, each exporting
  its `LESSONS: AnyLesson[]` in course order. `src/lessons/index.ts` builds `BUILT` from the 14
  chapter files, so each agent only edits its own chapter file plus new lesson files.
- **Shared scene pieces** pulled out of existing lessons so agents reuse them instead of
  re-inventing:
    - tree layout + node/edge drawing from `binary-search-trees.tsx` / `binary-heaps.tsx` →
      `src/components/iso/tree.tsx` (layout by heap index or by parent map)
    - graph positions/edges from `breadth-first-search.tsx` → `src/components/iso/graph.tsx`
    - array row of blocks on a `Shelf` (two-pointers, binary-search, simple-sorts) →
      `src/components/iso/block-row.tsx`
    - grid/table of cells (grid-paths) → `src/components/iso/grid-board.tsx`, for DP tables,
      matrices, n-queens and maze
- Reuse as-is: `Block`, `Shelf`/`SHELF`, `Tag`, `FloorText`, `FloorEdge`, `FloorArrow`, `Stage`
  (auto camera), `SidePanel`, `CellRow`, `StatRow`, `countLabel`, `frameFinder`.
- Write `docs/plans/full-course.md` (this plan) and a short lesson recipe
  `docs/plans/lesson-recipe.md`: file layout, `TOUR`/`at` pattern, step kinds, naming, prettier,
  import order, no hand-counted frame indexes, motion respects reduced motion.
- tsc, lint, build; merge `--no-ff`.

### 3. Four parallel agents (worktrees), ~17 lessons each

| Agent | Chapters                                                                 | New lessons |
| ----- | ------------------------------------------------------------------------ | ----------- |
| A     | 01 Foundations, 02 Arrays & Strings, 03 Linked Lists                     | 17          |
| B     | 04 Stacks & Queues, 05 Hashing, 06 Trees                                 | 17          |
| C     | 07 Heaps, 08 Graphs, 10 Greedy                                           | 17          |
| D     | 09 Sorting & Searching, 11 Backtracking, 12 Dynamic Programming, 13 Bits | 17          |

Each agent, on its own branch `feat/AS-<n>-<chapters>` in an isolated worktree:

- builds each lesson as `src/lessons/<id>.tsx` following the recipe: real algorithm in
  `makeFrames`, steps matching the audited count/kinds/panels, own text and pseudocode;
- also brings the already-built lessons in its chapters to the original's step count;
- registers lessons only in its chapter files; one commit per lesson
  (`feat(lessons): add <title>`), no AI co-author line; never merges or pushes;
- runs `pnpm exec tsc -b`, `pnpm lint`, `pnpm build` before finishing and reports anything skipped.

### 4. Review and merge (me)

Per agent branch: read the diff, run the checks, open every new lesson in Chrome next to the
original (dark/light), fix issues, then merge `--no-ff` and delete the branch. Then update
`docs/progress.md` and the prompt log (`docs/prompts.md`, including this turn's prompts).

## Verification

- `pnpm exec tsc -b`, `pnpm lint`, `pnpm build` pass on `main` after each merge.
- A Chrome script walks every lesson and every step on localhost and reports console errors or
  missing stages (`frameFinder` throws on a bad step, so a broken lesson fails loudly).
- Finder footer reads "86 lessons · 529 steps", like the original; no lesson shows "coming soon".
- Spot-check each chapter side by side with the original at 1568 px, dark and light.
