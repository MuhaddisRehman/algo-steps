# AlgoSteps

Interactive, step-by-step simulations of data structures and algorithms. Each lesson walks
through an algorithm one step at a time on an isometric 3D stage, highlights the matching
pseudocode line, and points at the side panel that matters for that step.

Built as the **Simulation Website Clone** term project (Option 3) for CS591 _Tools and Techniques
for Data Science_. It clones the layout, navigation and interaction style of
[Byte Sized Algorithms](https://byte-sized-algorithms.vercel.app/), designed by
[Dilum Sanjaya](https://x.com/DilumSanjaya), who is credited in the top bar.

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
- **One lesson per chapter is built** (15 in total). The other 71 appear in the outline and the finder
  and open a "coming soon" page in the same layout.
- **Translations cover the interface only.** Lesson content stays in English.

## Built lessons

| Chapter                | Lesson               | What the simulation shows                                   |
| ---------------------- | -------------------- | ----------------------------------------------------------- |
| 01 Foundations         | Big-O Notation       | Step counts of O(1), O(log n), O(n), O(n²) as n grows       |
| 02 Arrays & Strings    | Two Pointers         | Pair-sum search walking inward from both ends               |
| 03 Linked Lists        | Singly Linked Lists  | Walking links, adding at the head, unlinking a node         |
| 04 Stacks & Queues     | Balanced Brackets    | Push and pop on a stack while reading the text              |
| 05 Hashing             | Hash Tables          | Keys hashed into buckets, a collision, a lookup             |
| 06 Trees               | Binary Search Trees  | Insert paths, the finished tree, a search in three compares |
| 07 Heaps               | Binary Heaps         | Push with sift-up, pop with sift-down, the array view       |
| 08 Graphs              | Breadth-First Search | The queue, layers of distance and the shortest-path tree    |
| 09 Sorting & Searching | Binary Search        | The search range halving until the target lands             |
| 09 Sorting & Searching | Simple Sorts         | Neighbour comparisons, swaps and the sorted tail growing    |
| 10 Greedy Algorithms   | Interval Scheduling  | Sort by finish time, then keep or skip each meeting         |
| 11 Backtracking        | Subsets              | The take-or-leave decision tree explored depth-first        |
| 12 Dynamic Programming | Grid Paths           | A table of route counts filled from above and from the left |
| 13 Bit Manipulation    | Bits & Masks         | Setting, clearing and testing bits with masks, and shifting |
| 14 Hard Problems       | P vs NP              | Checking a subset-sum answer versus searching for one       |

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

The course outline is in `src/lessons/catalogue.ts`, and `src/lessons/index.ts` joins it with the
built lessons. The isometric drawing is in `src/lib/iso.ts` (projection maths) and
`src/components/iso/` (blocks, shelves, tags, floor text, edges and arrows). Interface strings for
all 21 languages are in `src/lib/i18n.ts`.

## Project structure

```
src/
  app.tsx                 routing, finder, toasts, language provider
  components/             top bar, sidebar, finder, language menu, step card, timeline, panels
    iso/                  isometric SVG primitives
  lessons/                course catalogue, one file per built lesson, shared types
  lib/                    projection maths, routing, theme, progress, recent lessons, i18n
  pages/                  lesson page and coming-soon page
  styles/                 index.css imports tokens.css (dark and light) and one file per area
docs/plans/               the plan used to match the original
```

## Adding a lesson

1. Create `src/lessons/<id>.tsx` exporting a `Lesson<Input, Frame>` whose `id` matches an entry in
   `catalogue.ts`.
2. Add it to the `BUILT` array in `src/lessons/index.ts`.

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
