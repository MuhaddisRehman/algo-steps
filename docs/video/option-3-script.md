# Option 3 video script: AlgoSteps product video

Status: **draft, waiting for the user's approval.** No ElevenLabs credits are spent until it is
approved. The production plan is `docs/plans/product-video.md`.

Deliverable: a 3-minute product video narrated with ElevenLabs, alongside a live walkthrough of the
working site. File name: `muhaddis_mscs26002.mp4`. Live site: https://algo-steps.vercel.app.

How to use this script:

- Each **Narration** block is pasted into ElevenLabs as its own clip, exactly as written. Numbers
  and names are already in their spoken form ("Algo Steps", "Control K", "thirty-four").
- Times are targets. Each scene lasts as long as its clip plus 0.4 s before and 0.6 s after.
- Every fact below was checked against the code on 12 Dec 2026 (see the last section).

| #         | Scene                         | Target    | Budget  | Words   |
| --------- | ----------------------------- | --------- | ------- | ------- |
| 1         | Hook                          | 0:00–0:08 | 15      | 14      |
| 2         | Problem                       | 0:08–0:20 | 28      | 27      |
| 3         | Reveal                        | 0:20–0:34 | 32      | 31      |
| 4         | Pillar 1: step by step        | 0:34–1:24 | 115     | 115     |
| 5         | Pillar 2: one visual language | 1:24–1:54 | 70      | 70      |
| 6         | Pillar 3: built for everyone  | 1:54–2:22 | 65      | 64      |
| 7         | Under the hood                | 2:22–2:48 | 50      | 50      |
| 8         | End card                      | 2:48–3:00 | 15      | 15      |
| **Total** |                               | **3:00**  | **390** | **386** |

The narration is 2,167 characters, which sets the ElevenLabs credit cost.

---

## 1. Hook (0:00–0:08)

**On screen:** a fast montage of four live stage shots, cut on the music's beats: the Binary
Search target landing on thirty-four, a heap sift-up, breadth-first search lighting its first
ring, the Grid Paths table filling.

**Overlay and motion:** the title "Watch algorithms think." types in over the last shot, white
with "think" in coral.

**Narration:**

> What if you could watch an algorithm think, one small step at a time?

## 2. Problem (0:08–0:20)

**On screen:** our own Binary Search pseudocode, large, dimmed and blurred, drifting slowly.

**Overlay and motion:** kinetic type, one phrase per beat: "static diagrams", "walls of code",
"steps you have to imagine". Each phrase pushes the one before it up and out.

**Narration:**

> Most of us learned algorithms from static diagrams and walls of code. The hard part, what
> actually changes at each step, was left for us to imagine.

## 3. Reveal (0:20–0:34)

**On screen:** the AlgoSteps logo draws in coral on the dark background. From 0:26, a browser
frame slides up with the Big O Notation lesson running live.

**Overlay and motion:** lower third, "CS591 term project · a clone of Byte Sized Algorithms".

**Narration:**

> This is Algo Steps, my C S five ninety-one term project. It's a clone of Byte Sized Algorithms:
> an interactive course that teaches data structures and algorithms on an isometric stage.

## 4. Pillar 1: step by step (0:34–1:24)

**On screen:** Binary Search (`#/binary-search/1`) in the browser frame, all seven steps. The part
from "I click Next" to "thirty-four lands" is **one uncut take of about 20 s**: Next is clicked on
"Look in the middle", "Drop the left half", "Middle again", "Drop the right half" and "Found it".
At "click it to jump", the cursor clicks the timeline back to step 3, then forward to step 7, "Why
it is fast".

**Overlay and motion:**

- The camera eases in on the stage, then on the step card, the highlighted pseudocode line and the
  outlined side panel, each as the voice names it.
- Callout chips name each part: "Stage", "Step card", "Pseudocode", "Panel", "Timeline".
- A coral cursor ring marks every click.
- On "every frame comes from running the real algorithm", a small chip: `makeFrames(input)`.

**Narration:**

> Let's open Binary Search. On the left is the stage, where nine sorted numbers sit as blocks on a
> shelf, and the target, thirty-four, waits on its pad. On the right, the step card explains what
> is happening, the pseudocode lights up the line that runs, and the panel that matters gets an
> outline. I click Next. The search looks in the middle, finds twenty-eight, and drops the left
> half. Middle again: forty-two is too big, so the right half goes. Third look, and thirty-four
> lands. The timeline fills as I go, and I can click it to jump to any step. None of this is
> hand-animated: every frame comes from running the real algorithm.

## 5. Pillar 2: one visual language (1:24–1:54)

**On screen:** three lessons in a staggered split screen, then each one full screen in turn:

- Binary Heaps (`#/binary-heaps/4`, "Sift up")
- Breadth-First Search (`#/breadth-first-search/2` to `/3`, "The first ring", "The queue keeps the
  order")
- Grid Paths (`#/grid-paths/3` to `/5`, "Arrive from above or from the left" to "The far corner")

**Overlay and motion:** counters tick up over the footage on the last sentence: "14 chapters",
"86 lessons", "529 steps".

**Narration:**

> The same building blocks draw the whole course. A binary heap sifts a new value up until the
> smallest is back on top. Breadth-first search explores a graph in rings, with its queue keeping
> the order. Grid Paths fills a table cell by cell, each one adding the cell above and the cell to
> its left. That's fourteen chapters, eighty-six lessons and five hundred twenty-nine steps, built the
> same way.

## 6. Pillar 3: built for everyone (1:54–2:22)

**On screen:**

1. Control K opens the finder. "swap" is typed and the results list step titles such as "Swap it
   to the end" (Heap Sort). Escape closes it.
2. The language menu switches to العربية (Arabic). The sidebar moves to the right and the page
   reads right to left. It switches back to English.
3. A diagonal wipe from the dark theme to the light theme on the same lesson.

**Overlay and motion:** chips over the footage: "Control K", "21 languages", "dark and light",
"reduced motion respected".

**Narration:**

> Finding things is quick. Press Control K, type swap, and the finder searches every step title in
> the course. The interface speaks twenty-one languages, and Arabic and Hebrew flip the whole page
> right to left, while the lessons stay in English. There's a dark theme and a light one,
> remembered between visits, and if your system asks for reduced motion,
> the site respects it.

## 7. Under the hood (2:22–2:48)

**On screen:** live footage of a lesson stays in the background, darkened.

**Overlay and motion:**

- Tech chips in a row: "React 19", "TypeScript", "Vite", "hand-drawn SVG".
- A three-box diagram that draws left to right: `makeFrames` → `frame` → `Scene`.
- A chip on the last sentence: "each lesson loads in under 7 kB".

**Narration:**

> Under the hood, it's React nineteen, TypeScript and Vite, with every shape hand-drawn in SVG.
> Each lesson runs its algorithm once to record frames, and the scene simply draws the current
> frame. Lessons load on demand, under seven kilobytes each, and the next one is fetched before
> you need it.

## 8. End card (2:48–3:00)

**On screen:**

- https://algo-steps.vercel.app, large, with a QR code to it
- github.com/MuhaddisRehman/algo-steps beneath
- "Muhaddis Rehman · MSCS26002 · CS591"
- "Original design: Dilum Sanjaya"

**Overlay and motion:** the logo settles in the corner and the music resolves.

**Narration:**

> Algo Steps is live. Try it in your browser, and read the code on GitHub.

---

## Fact check (12 Dec 2026)

| Claim                                                    | Source                                                                                   |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Nine sorted numbers, target thirty-four                  | `DEFAULT_INPUT` in `src/lessons/binary-search.tsx`: `[4, 9, 15, 21, 28, 34, 42, 51, 60]` |
| Looks at 28, then 42, then finds 34 on the third look    | The lesson's `makeFrames`: middle index 4 (28), then 6 (42), then 5 (34)                 |
| The target waits on its pad                              | The binary search `Scene`: "on its pad the target sits behind the row"                   |
| Seven steps, ending on "Why it is fast"                  | Binary Search steps, and 7 in `catalogue.ts`                                             |
| The timeline can be clicked to jump                      | `onSelect(index)` in `src/components/step-timeline.tsx`                                  |
| Heap "Sift up", BFS "The first ring", Grid Paths' rule   | Step titles in `binary-heaps.tsx`, `breadth-first-search.tsx` and `grid-paths.tsx`       |
| 14 chapters, 86 lessons, 529 steps                       | `src/lessons/catalogue.ts`                                                               |
| Control K opens the finder, which searches step titles   | `src/app.tsx` (Ctrl or Cmd with K); the finder loads every lesson to search step titles  |
| "swap" finds step titles                                 | "Swap it to the end" (Heap Sort), "Swap it in" (BST Deletion, Top K), and more           |
| Twenty-one languages, Arabic and Hebrew right to left    | `LANGUAGES` in `src/lib/i18n.ts`: 21 entries, `isRtl` on `ar` and `he`                   |
| Reduced motion respected                                 | `prefers-reduced-motion` in `use-fitted-view.ts`, `layout.css` and `rail.css`            |
| React 19, TypeScript, Vite, hand-drawn SVG               | `package.json` and `src/components/iso/`                                                 |
| Frames recorded by running the algorithm once            | `TOUR = makeFrames(DEFAULT_INPUT)` in each lesson                                        |
| Lessons load on demand, under 7 kB each, next prefetched | `LOADERS`, the `LazyLessonPage` prefetch, and the 12 Dec build: lesson chunks 3.9–6.5 kB |
