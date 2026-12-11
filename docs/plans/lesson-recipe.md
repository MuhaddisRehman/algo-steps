# Lesson recipe

How to add one lesson to AlgoSteps so it matches the rest of the course. Read `CLAUDE.md` first;
this file only covers lesson modules.

## Where things go

1. `src/lessons/<lesson-id>.tsx`: the lesson module. The id must match `src/lessons/catalogue.ts`.
2. `src/lessons/chapters/<chapter-id>.ts`: add a loader line to `LOADERS` in course order (the
   order in `catalogue.ts`), such as
   `"two-pointers": () => import("../two-pointers").then(module => module.twoPointers),`.
3. `src/lessons/catalogue.ts`: set the lesson's step count in its row (the second field). It must
   equal `steps.length`; in dev a mismatch is logged when the lesson loads. Nothing else needs
   registering: the sidebar, finder, step counts and "Next lesson" links all read `COURSE`.

## Shape of a lesson file

Copy the layout of `src/lessons/two-pointers.tsx` (small) or `binary-heaps.tsx` (larger):

```
type Input = { ... };              // what the algorithm runs on
type Phase = "start" | ...;        // what kind of moment a frame shows
type Frame = { ...; phase: Phase }; // a plain snapshot, copied (never shared) arrays

function makeFrames(input: Input): Frame[] { /* run the real algorithm, push a frame per move */ }
function Scene({ input, frame }: SimulationProps<Input, Frame>) { return <Stage ...>...</Stage>; }
function Side({ input, frame, panel }: SimulationProps<Input, Frame>) { return <SidePanel .../>; }

const DEFAULT_INPUT: Input = { ... };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "<lesson-id>");

export const camelCaseId: Lesson<Input, Frame> = {
    id, pseudocode, input: DEFAULT_INPUT, makeFrames, steps: [...], activeLines, Scene, Side,
};
```

- **Algorithm in `makeFrames`**, never in `Scene`. The scene only draws the frame it is given.
- **Steps point at frames with `at(frame => ...)`** or `TOUR.length - 1`, never a hand-counted
  number. `frameFinder` throws if nothing matches, so a broken step fails on page load.
- **Step count, order, badge and note** follow the audit of the original for that lesson. Each step
  has `title`, `short` (two or three words for the timeline), `kind`
  (`concept | problem | step | result | cost | idea | warning`), `body`, and optionally:
    - `badge`: the badge text when it is not just the kind, such as `"Insert · 1 of 3"` or
      `"Store"`;
    - `note`: `{ label, text, tone }` with tone `notice` (default), `warn`, `scale` or `idea`.
      Labels are short and upper-case in the original style, such as `NOTICE`, `WATCH OUT`,
      `COST`, `KEY IDEA`, `PICTURE IT`;
    - `panel`: the id of a side panel to outline, matched in `Side` by
      `isHighlighted={panel === "<id>"}`.
- **Text is our own.** Explain the idea in plain, short sentences (one or two paragraphs per
  step). Do not copy the original's wording or pseudocode. Use `<strong>` for the key term and
  `<code>` for variable names.
- **Pseudocode**: 5 to 12 short lines, 4-space indents, lowercase Python-like style.
  `activeLines(frame)` returns 1-based line numbers for the frame's phase.
- **Side panels**: one to three `SidePanel` cards built from `CellRow`, `StatRow` and short
  `<p className="muted">` lines; use `countLabel(n, "swap")` for plural badges.

## Drawing the scene

Never set a viewBox: `Stage` fits the camera to each step. Use the shared pieces in
`src/components/iso/`:

| Piece                                                                               | Use it for                                                                                    |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `BlockRow` (+ `slotX`, `onShelf` from `layout.ts`)                                  | arrays, strings, windows, stacks laid flat, sorting passes                                    |
| `GridBoard` (+ `cellAt`)                                                            | DP tables, matrices, boards, mazes, bitsets                                                   |
| `NodeGraph` with `heapPosition`, `binaryTreeLayout`, `treeLayout` or `circleLayout` | heaps, trees, tries, recursion trees, graphs (`isDirected`, edge `label` for weights)         |
| `Block`                                                                             | anything else: a stack is blocks with growing `z`, a linked list is blocks with `FloorArrow`s |
| `Tag`                                                                               | a label pinned to a point, `isAccent` for the step's main message                             |
| `FloorText`, `FloorEdge`, `FloorArrow`, `Shelf`                                     | floor labels, lines, pointers, platforms                                                      |

Block tones: `plain`, `hot` (being changed), `tint` (in range or on the path), `good` (done or
found), `dark` (being compared), `faded` (ruled out), `ghost` (empty slot, dashed). Keep scenes to
roughly 4 to 30 blocks so labels stay readable.

## Style rules

- Prettier: 4 spaces, double quotes, width 100, es5 trailing commas, `arrowParens: avoid`.
- Imports: type imports first, then value imports, each group sorted by line length (shortest
  first), as in the existing lessons.
- Names: no abbreviations (`index` not `i` outside tiny loops, `previous` not `prev`), booleans
  start with `is`, `has`, `can` or `should`, files are kebab-case, the export is the camelCase id.
- No new dependencies. Motion comes from `Block`/`Tag` transitions, which already respect
  `prefers-reduced-motion`.

## Before committing

`pnpm exec tsc -b`, `pnpm lint` (no warnings) and `pnpm build` must pass. Open
`http://localhost:5173/#/<lesson-id>/1` and click through every step in dark and light themes.
Commit one lesson per commit: `feat(lessons): add <lesson title>`, with no AI co-author line.
