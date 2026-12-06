# AlgoSteps

Interactive, step-by-step simulations of data structures and algorithms. Every lesson walks through an
algorithm one step at a time on an isometric 3D stage, highlights the matching line of pseudocode, and
ends with a hands-on lab and a short quiz.

Built as the **Simulation Website Clone** term project (Option 3) for CS591 _Tools and Techniques for
Data Science_. It is a from-scratch clone of the layout and interaction style of
[Byte Sized Algorithms](https://byte-sized-algorithms.vercel.app/), designed by Dilum Sanjaya. No code,
artwork or lesson text was copied: the original's source is not public, and everything here is
written for this project.

## Features

- **Guided tour** for each algorithm: 5–8 explained steps, each tied to a real state of the algorithm.
- **Isometric simulation stage** drawn in SVG. Blocks drop into place, slide when values move or
  swap, lift off and fade when they are ruled out, and platforms grow as the input grows.
- **Live pseudocode**: the line being executed is highlighted at every step.
- **Lab mode**: change the input (target, array preset, start node, bracket text), then play, pause or
  scrub through the run frame by frame.
- **Quiz** at the end of each lesson; finishing it marks the lesson complete.
- **Progress tracking** saved in the browser (`localStorage`).
- **Practice** page with every quiz in one place, and a **Progress** page per chapter.
- Panels fade in, step text slides in the direction you move, and counters tick as they change.
- **Cheatsheet** page with best, average and worst cost for every algorithm and a growth table.
- Lesson search, dark and light themes, keyboard navigation (← / →), and a responsive layout for
  small screens.

## Lessons

| Chapter         | Lesson               | What the simulation shows                                |
| --------------- | -------------------- | -------------------------------------------------------- |
| Foundations     | Big-O Notation       | Step counts of O(1), O(log n), O(n), O(n²) as n grows    |
| Searching       | Binary Search        | The search range halving, with low / mid / high          |
| Searching       | Two Pointers         | Pair-sum search walking inward from both ends            |
| Sorting         | Bubble Sort          | Neighbour comparisons, swaps and the sorted tail growing |
| Stacks & Queues | Balanced Brackets    | Push and pop on a stack while reading the text           |
| Graphs          | Breadth-First Search | The queue, layers of distance and the shortest-path tree |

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
Pages without any server.

## How it works

Every lesson is a single object (see `src/lessons/types.ts`):

1. `makeFrames(input)` runs the real algorithm and records a **frame** (a snapshot of its state)
   after every meaningful operation: a comparison, a swap, a push, a node visit.
2. The guided tour's `steps` each point at one frame and add an explanation.
3. `Scene` draws a frame on the isometric stage, `Side` draws the side panel, and `activeLines`
   says which pseudocode lines that frame corresponds to.
4. In lab mode the same `makeFrames` runs on the learner's own input, and the player steps through
   the frames.

Because the frames come from running the algorithm, the animation cannot drift from what the
algorithm actually does.

The isometric drawing lives in `src/lib/iso.ts` (projection maths) and `src/components/iso/` (blocks,
floor text, edges, tags). Block positions animate with CSS transforms, block sizes with a small
tween (`src/lib/use-animated-number.ts`), and new blocks play a staggered drop-in. Motion is turned
off for users who ask for reduced motion.

## Project structure

```
src/
  app.tsx                 routing between lessons and the cheatsheet
  components/             shell: top bar, sidebar, step card, timeline, player, quiz
    iso/                  isometric SVG primitives: stage, block, tag, floor text, edges
  lessons/                one file per lesson, plus chapter list and shared types
  lib/                    projection maths, hash routing, theme and progress hooks
  pages/                  lesson page and cheatsheet page
  styles/global.css       design tokens (dark and light) and all styles
```

## Adding a lesson

1. Create `src/lessons/<name>.tsx` exporting a `Lesson<Input, Frame>` object.
2. Add it to the `LESSONS` array in `src/lessons/index.ts`.

The sidebar, search, cheatsheet, timeline, lab and quiz all pick it up automatically.

## Tech stack

React 19, TypeScript, Vite, hand-written SVG and CSS. No UI or animation libraries.
