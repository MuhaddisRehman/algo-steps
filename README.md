# AlgoSteps

Interactive, step-by-step simulations of data structures and algorithms. Each lesson walks
through an algorithm one step at a time on an isometric 3D stage, highlights the matching
pseudocode line, and points at the side panel that matters for that step.

Built as the **Simulation Website Clone** term project (Option 3) for CS591 _Tools and Techniques
for Data Science_. It clones the layout, navigation and interaction style of
[Byte Sized Algorithms](https://byte-sized-algorithms.vercel.app/), designed by
[Dilum Sanjaya](https://x.com/DilumSanjaya), who is credited in the top bar.

**Live site:** https://algo-steps.vercel.app

## What matches the original

- **Course outline**: the same 14 chapters and 86 lesson titles, in the same order, with the same
  URLs (`#/binary-search/3`). The sidebar has folders per chapter, done counts and a progress bar,
  and the menu button collapses it.
- **Lesson layout**: a header with the chapter chip, "Lesson x of y" and a small 3D thumbnail; the
  stage in the centre; a step timeline whose line fills in as you go; and on the right, the step
  card, the pseudocode and the lesson's side panels.
- **Step card**: step counter, a type badge (Concept, Problem, Step, Result, Cost, Idea, Watch out),
  notes with icons, and Back / Next buttons. On the last step the button becomes
  "Next lesson: …".
- **Side panels** have count badges ("3 looks") and get an orange outline on the step they belong
  to.
- **Top bar**: Learn, plus Practice, Cheatsheets, Challenges and Progress, which show a
  "coming soon" message as they do on the original. There is also a search button, a language menu,
  a theme toggle and the designer credit.
- **Finder** (Ctrl/⌘ K): recent lessons, every lesson grouped by chapter with its step count,
  highlighted matches, and keyboard navigation (↑ ↓ Enter Esc).
- **Language menu** with the same 21 languages. Choosing Arabic or Hebrew switches the page to
  right-to-left.
- **Motion**: blocks drop in, slide, lift and fade; sizes tween; step text slides in the direction
  you move; counters tick; panels fade in; and the binary-search target lands on the block it
  finds. Motion is turned off for users who ask for reduced motion.

## What is intentionally different

- **Name and logo** are our own (AlgoSteps), so the public repository does not use their brand.
- **All lesson text, subtitles, artwork and code were written for this project.** The original is a
  paid product and its source is not public, so nothing was copied.
- **Some lessons use their own example data**, such as P vs NP, which checks a subset-sum answer
  where the original plans a delivery round.
- **Translations cover the interface only.** Lesson content stays in English.

## Lessons

All 86 lessons of the original's course are built, 529 steps in total, with the same step count,
step types, notes and side panels per lesson as the original.

| Chapter                | Lessons | Steps | Examples                                                  |
| ---------------------- | ------- | ----- | --------------------------------------------------------- |
| 01 Foundations         | 4       | 28    | Big-O, memory and pointers, recursion, divide and conquer |
| 02 Arrays & Strings    | 10      | 60    | two pointers, sliding window, prefix sums, KMP search     |
| 03 Linked Lists        | 6       | 40    | fast and slow pointers, reversing a list, LRU cache       |
| 04 Stacks & Queues     | 7       | 46    | balanced brackets, deques, monotonic stack and queue      |
| 05 Hashing             | 5       | 29    | hash tables, collision handling, Bloom filters            |
| 06 Trees               | 8       | 47    | binary search trees, traversals, tries, segment trees     |
| 07 Heaps               | 6       | 36    | binary heaps, top-k problems, median of a stream          |
| 08 Graphs              | 13      | 75    | BFS, DFS, topological sort, shortest paths, union-find    |
| 09 Sorting & Searching | 8       | 54    | binary search, merge sort, quick sort, radix sort         |
| 10 Greedy Algorithms   | 3       | 18    | interval scheduling, Huffman coding                       |
| 11 Backtracking        | 4       | 24    | subsets, permutations, N-Queens, solving a maze           |
| 12 Dynamic Programming | 8       | 47    | memoization, knapsack, edit distance, LIS                 |
| 13 Bit Manipulation    | 3       | 19    | bits and masks, bit tricks, bitsets                       |
| 14 Hard Problems       | 1       | 6     | P vs NP                                                   |

## Setup

Requirements: [Node.js](https://nodejs.org/) 20 or newer and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev        # start the dev server, then open the printed localhost URL
```

Other scripts:

```bash
pnpm build      # type-check and build a static site into dist/
pnpm preview    # serve the production build locally
pnpm lint       # run ESLint
```

The build output in `dist/` is a plain static site and can be hosted on Vercel, Netlify or GitHub
Pages without a server.

## How it works

Each lesson is one object (see `src/lessons/types.ts`):

1. `makeFrames(input)` runs the real algorithm and records a **frame**, a snapshot of its state,
   after every meaningful operation: a comparison, a swap, a push, a node visit.
2. Each of the tour's `steps` points at one frame, adds an explanation, and can name a side panel
   to highlight.
3. `Scene` draws a frame on the isometric stage, `Side` draws the side panels, and `activeLines`
   says which pseudocode lines that frame belongs to.

Because the frames come from actually running the algorithm, the animation cannot drift from what
the algorithm does.

The course outline is in `src/lessons/catalogue.ts` (chapters, lesson titles and step counts).
Each chapter has a registry in `src/lessons/chapters/` that loads its lessons on demand, and
`src/lessons/index.ts` joins them with the outline.

**Code splitting:** every lesson is its own small chunk (1–7 kB), fetched the first time it is
opened, and the next lesson is prefetched in the background. The first visit only downloads React,
the app shell and the shared drawing code. The isometric drawing is in `src/lib/iso.ts` (projection maths) and
`src/components/iso/` (blocks, shelves, tags, floor text, edges and arrows). Interface strings for
all 21 languages are in `src/lib/i18n.ts`.

## Project structure

```
src/
  app.tsx                 routing, finder, toasts, language provider
  components/             top bar, sidebar, finder, language menu, step card, timeline, panels
    iso/                  isometric SVG primitives
  lessons/                course catalogue, one file per lesson, shared types
    chapters/             one registry per chapter with a lazy loader per lesson
  lib/                    projection maths, routing, theme, progress, recent lessons, i18n
  pages/                  lesson page, its lazy-loading wrapper and the coming-soon page
  styles/                 index.css imports tokens.css (dark and light) and one file per area
docs/plans/               the plans used to match the original, and the lesson recipe
docs/prompts.md           every prompt used to build the project with Claude Code
```

## Adding a lesson

The full recipe is `docs/plans/lesson-recipe.md`. In short:

1. Create `src/lessons/<id>.tsx` exporting a `Lesson<Input, Frame>` whose `id` matches an entry in
   `catalogue.ts`.
2. Add a loader line for it to its chapter file in `src/lessons/chapters/`.
3. Set its step count in its `catalogue.ts` row (in dev, a mismatch is logged).

Shared pieces for the lesson file:

- `const at = frameFinder(TOUR, "<id>")` (`src/lessons/frame-finder.ts`): steps pick their frame
  by what it shows (`frame: at(frame => frame.phase === "found")`), not by counting.
- `CellRow` (`src/components/cell-row.tsx`): a row of value cells with live, hot, good and dead
  states.
- `StatRow` (`src/components/stat-row.tsx`): a label, optional hint and value chip.
- `countLabel(n, "look")` (`src/lib/count-label.ts`): badges like "1 look" and "3 looks".

The sidebar, finder, step counts and "Next lesson" links pick it up automatically.

## Tech stack

React 19, TypeScript, Vite, hand-written SVG and CSS. No UI or animation libraries.
