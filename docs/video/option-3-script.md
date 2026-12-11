# Option 3 video script: AlgoSteps demo

Deliverable: a 3-minute demo and overview video, narrated with ElevenLabs, with a live walkthrough
of the working site. File name: `muhaddis_mscs26002.mp4`.

How to use this script:

- The **Narration** lines are the text to paste into ElevenLabs, section by section, so each clip
  can be lined up with its part of the recording. There are about 430 words, which is close to
  three minutes at a calm pace (about 145 words a minute).
- The **On screen** lines say what to record. Record at 1920 × 1080 in Chrome with the dev server
  or `pnpm preview` running, dark theme, sidebar open, zoom at 100%.
- Times are targets. If a clip runs long, trim the pause after it rather than speeding the voice
  up.

---

## 1. Opening (0:00 – 0:20)

**On screen:** the AlgoSteps home lesson, Big-O Notation step 1. Slowly hover across the top bar,
the sidebar and the stage.

**Narration:**

> This is AlgoSteps, my CS591 term project for option three, a simulation website clone. It
> rebuilds the layout, navigation and interaction style of Byte Sized Algorithms, a site that
> teaches data structures and algorithms one small step at a time, on an isometric stage.

## 2. The course (0:20 – 0:45)

**On screen:** scroll the sidebar from chapter 01 to chapter 14, open and close one chapter
folder, then point at the progress bar.

**Narration:**

> The whole course is here: fourteen chapters and eighty-six lessons, from Big-O and arrays to
> graphs, dynamic programming and P versus NP. That is five hundred and twenty-nine steps, with the
> same step counts as the original. The sidebar keeps track of finished lessons and shows progress
> per chapter, and the step count next to each lesson tells you how long its tour is.

## 3. A lesson, step by step (0:45 – 1:30)

**On screen:** open Binary Search (`#/binary-search/1`). Click Next through every step slowly.
Pause on the step where the range halves, and on the last step where the target lands.

**Narration:**

> Each lesson is a short tour. On the left is the stage, where the data is drawn as 3D blocks. On
> the right is the step card, the pseudocode and the side panels. As I click Next, the search range
> halves, the matching line of pseudocode lights up, and the panel that matters for this step gets
> an outline. The timeline at the top fills in as I go, and the camera moves to fit each scene.
>
> Every frame comes from actually running the algorithm, so the animation can never drift away
> from what the code does. I can also click any point on the timeline to jump straight to that
> step, or go back to see the previous state again.

## 4. More simulations (1:30 – 2:05)

**On screen:** open three lessons through the finder and click through two or three steps of
each: Binary Heaps (sift-up), Breadth-First Search (the queue and layers), Grid Paths (the table
filling in).

**Narration:**

> The same building blocks draw every kind of structure. Here a heap sifts a new value up to its
> place. Here breadth-first search spreads out from the start, one layer at a time, using a queue.
> And here dynamic programming fills a table of route counts, each cell built from the one above
> and the one to the left. On the last step of each lesson, the Next button becomes a link to the
> next lesson, so the whole course can be followed as one path.

## 5. Finding things and settings (2:05 – 2:35)

**On screen:** press Ctrl K, type "swap", move with the arrow keys, press Enter. Then open the
language menu and pick Arabic to show right-to-left, switch back to English, and toggle the light
theme.

**Narration:**

> Pressing Control K opens the finder. It searches lesson names and even step titles, and works
> from the keyboard. The interface is translated into twenty-one languages, and Arabic and Hebrew
> flip the whole page right to left. There is also a light theme, and all motion turns off for
> people who ask for reduced motion.

## 6. How it is built (2:35 – 3:00)

**On screen:** the GitHub repository page, then the README's "How it works" section, then back to
the site on the last step of a lesson.

**Narration:**

> AlgoSteps is built with React, TypeScript and Vite, with hand-drawn SVG and no animation
> libraries. Each lesson loads only when you open it, so the first visit stays small. The full
> source, setup steps and the plans I followed are on GitHub, along with a log of every prompt I
> gave my AI coding agent while building it. Thanks for watching.

---

## Checklist before exporting

- Length between 2:50 and 3:00.
- The narration matches what is on screen in every section.
- The file is named `muhaddis_mscs26002.mp4`.
- The GitHub link in Google Classroom points to the public repository, and its `main` has been
  pushed.
