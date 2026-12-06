# Plan: make AlgoSteps match Byte Sized Algorithms

## Context

This is the CS591 final project, Option 3 ("Simulation Website Clone"), due **Sun 13 Dec 2026, 23:59**.
The repo is `~/Documents/university/MSCS/CS591/Assignments/05FinalProject/algo-steps`, pushed to
https://github.com/MuhaddisRehman/algo-steps. It currently has 6 lessons, and each one ends in a lab
step and a quiz.

The user says the clone is not the same as https://byte-sized-algorithms.vercel.app and wants it to
match before any video script is written.

**What the audit of the original found (7 Dec):**

- **Pages:** only Learn works. Practice, Cheatsheets, Challenges and Progress just show a toast saying
  "X is coming soon."
- **Course size:** 14 chapters, 86 lessons, 633 steps. Each lesson has 5–8 steps and no inputs, labs
  or quizzes. The last step's button reads "Next lesson: <title>".
- **Top bar:**
    - logo, plus tabs with icons: Learn, Practice, Cheatsheets, Challenges, Progress
    - a search button ("Search topics, algorithms… Ctrl K") that opens a finder window. The finder
      lists recent lessons, then every lesson grouped by chapter, each with a one-line subtitle and its
      step count. It highlights the matching text and shows keyboard hints and "86 lessons · 633 steps".
    - an "EN ▾" language menu with 21 languages in 2 columns. Choosing one translates the whole site.
    - a theme toggle, and a "designed by @DilumSanjaya" link
- **Sidebar:**
    - "Course · 86 lessons" heading
    - folder icons on chapters (the open chapter's folder is orange) and file icons on lessons
    - per-chapter counts like "0/4"
    - a "Progress 0/86" bar at the bottom
    - a "Course contents" button that collapses the sidebar
- **Lesson header:** title on the left; on the right a chapter chip, "LESSON 1 OF 8" and a small 3D
  thumbnail.
- **Step card:**
    - "STEP n / N", a type badge (CONCEPT, PROBLEM, COST, …) and the step title
    - the body, plus a note box with an icon and a label (NOTICE, NEEDS, SCALE)
    - Back and "Next: <title>" buttons
- **Side panels:** each has a title with an icon and an optional count badge (for example "3 LOOKS").
  A panel gets an orange outline on the step it relates to.
- **Timeline:** numbered dots joined by a line that fills orange up to the current step.
- **Binary Search panel:** "9 left, and it is the one" plus a history chip row ("9 → 4 → 1"). When
  the value is found, the target block lands on top of the found block.

**What the user chose:**

1. Build **one lesson per chapter**: the 6 existing lessons plus 9 new ones. The other 71 lessons
   appear in the sidebar and the finder and open a "coming soon" lesson page.
2. **Remove the extras** so it matches exactly: no lab or quiz steps; Practice, Cheatsheets,
   Challenges and Progress show "coming soon" toasts.
3. A **full 21-language menu**. Interface labels get translated; lesson content stays in English
   (the user accepted this trade-off).

**Limits that stay in place:**

- All lesson text, subtitles and code are written by us. Nothing is copied from the original, which
  is a paid product.
- The name stays **AlgoSteps** with our own logo, so the public repo does not use their brand.
- The "designed by" slot links to the original designer as credit for the design that was cloned.

## Approach

### 1. Course catalogue: 14 chapters, 86 lessons

- New `src/lessons/catalogue.ts`:
    - the 14 chapters with the original's order and numbering: 01 Foundations … 14 Hard Problems
    - all 86 lessons as `{ id, title, subtitle, chapterId }`, with ids and titles following the
      original's list (gathered in the audit) and subtitles written by us
- `src/lessons/index.ts` maps a lesson id to its built lesson module. A lesson with no module counts
  as "coming soon".
- Move the existing lessons to their real chapters:
    - Two Pointers → 02 Arrays & Strings
    - Balanced Brackets → 04 Stacks & Queues (title "Balanced Brackets")
    - Bubble Sort → 09 Sorting & Searching, renamed "Simple Sorts" (`simple-sorts`). It adds a short
      insertion-sort comparison step so the name fits.
    - Binary Search → 09 Sorting & Searching
- Delete `src/lessons/chapters.ts`; the catalogue replaces it.

### 2. Lesson model: tour only

- `src/lessons/types.ts`:
    - drop `Lab`, `quiz`, `describe`, `defaultInput` (lab only) and `QuizQuestion`
    - keep `makeFrames`, `tourFrames`, `steps`, `activeLines`, `Scene` and `Side`
    - add `step: number` to `SimulationProps`, so scenes and panels can react to the step
    - widen `StepKind` to the original's badge set: concept, problem, step, result, cost, idea, warning
    - the note `tone` drives the note icon
- `Side` returns one or more `<SidePanel title icon badge isHighlighted>` cards. A new component in
  `src/components/side-panel.tsx` replaces the single wrapper card in `lesson-page.tsx`.
- Delete `player.tsx` and `quiz-panel.tsx`, and the Lab and quiz functions in each lesson file.

### 3. Shell parity

- **`top-bar.tsx`:**
    - icon tabs (inline SVG icons)
    - Practice, Cheatsheets, Challenges and Progress become buttons that show a toast
    - a search button that opens the finder, also opened by Ctrl/⌘+K
    - the language menu
    - the theme toggle
    - the "designed by" credit
- **New `components/finder.tsx`:**
    - a modal that fades in, with a text box at the top
    - a "Recent" group (last 3 opened lessons, kept in localStorage), then every chapter's lessons
    - each row shows title, subtitle, chapter and either "N steps" or "soon"
    - the matching text is highlighted
    - ↑ ↓ to move, Enter to open, Esc to close
    - a footer with "86 lessons · N steps"
- **New `components/toast.tsx`:** a small pill at the top centre that disappears after 2.5 s.
- **`course-sidebar.tsx`:**
    - folder and file SVG icons, with the open chapter's folder in orange
    - "Course · 86 lessons" heading and "0/N" counts
    - the collapse button ("Course contents") in the top bar
    - "soon" lessons in a muted style
- **`lesson-page.tsx`:**
    - header with chapter chip, "LESSON i OF n" and a small 3D thumbnail drawn with the existing `Block`
    - the last step's button reads "Next lesson: <title>"
    - reaching the last step marks the lesson complete
    - remove the lab and quiz handling
- **`step-timeline.tsx`:** a connecting line that fills orange up to the current step.
- **`step-card.tsx`:** a note icon for each tone, type badge colours, and a cut-off "Next lesson: …"
  label like the original.
- **New `pages/coming-soon-lesson.tsx`:** the normal lesson layout with a plain stage (an empty shelf
  with a "coming soon" tag), the chapter info, and a Next lesson button.
- **Remove** `pages/practice-page.tsx`, `pages/progress-page.tsx` and `pages/cheatsheet-page.tsx`,
  and their routes in `app.tsx`.

### 4. Twenty-one languages, interface only

- New `src/lib/i18n.ts` holds the `LANGUAGES` list in the original's order and the `MESSAGES` text
  table:
    - English, Spanish, Portuguese, French, Italian, German, Dutch, Polish, Turkish, Indonesian,
      Vietnamese, Greek, Ukrainian, Russian, Simplified Chinese, Traditional Chinese, Japanese,
      Korean, Hindi, Arabic and Hebrew. That is the original's full list of 21 (counted in its menu on
      7 Dec; "22" earlier was a miscount).
    - each entry has a code, native name and English name
    - about 35 interface strings per language: tabs, "Course", "lessons", "Progress", the search hint,
      "Step", "In this lesson", "to step", Back, Next, "Next lesson", "Lesson x of y", type badges,
      note labels, "Pseudocode", the coming-soon toasts and the finder's text
- New `src/lib/use-language.ts`: a React context plus localStorage, and a `t(key, values)` helper.
  It sets `<html lang>`, and `dir="rtl"` for Arabic and Hebrew. Our RTL handling is limited to text
  alignment, because the original's RTL behaviour was not checked.
- New `components/language-menu.tsx`: a two-column dropdown with a code badge, native name and
  English name, and a check mark on the active language.
- Lesson content and the chapter and lesson titles stay in English, as agreed.

### 5. Nine new lessons, one per remaining chapter

Each follows the existing pattern: `makeFrames` runs the real algorithm, `steps` are 5–8 tour steps,
and `Scene` is built from `Block`, `Shelf`, `Tag`, `FloorText` and `FloorEdge`.

| Chapter                | Lesson (id)                                 | Scene                                                                      |
| ---------------------- | ------------------------------------------- | -------------------------------------------------------------------------- |
| 03 Linked Lists        | Singly Linked Lists (`linked-lists`)        | node blocks with pointer arrows; walk, insert at the head, delete          |
| 05 Hashing             | Hash Tables (`hash-tables`)                 | keys hashed into bucket columns; one collision; a lookup                   |
| 06 Trees               | Binary Search Trees (`binary-search-trees`) | node platforms in a tree; insert path, search path                         |
| 07 Heaps               | Binary Heaps (`binary-heaps`)               | tree view plus array shelf; push and sift up; pop and sift down            |
| 10 Greedy              | Interval Scheduling (`interval-scheduling`) | interval bars on a timeline; sort by end, pick or skip                     |
| 11 Backtracking        | Subsets (`subsets`)                         | include/exclude decision tree growing level by level                       |
| 12 Dynamic Programming | Grid Paths (`grid-paths`)                   | an isometric grid table filled cell by cell (from top + from left)         |
| 13 Bit Manipulation    | Bits & Masks (`bits-and-masks`)             | 8 bit blocks; set, clear and test with masks; AND, OR, shift               |
| 14 Hard Problems       | P vs NP (`p-vs-np`)                         | subset-sum: checking an answer is quick, finding one is slow; growth panel |

- Add a `FloorArrow` component (`components/iso/floor-arrow.tsx`, a floor edge with an arrowhead) for
  linked lists and trees.
- Each lesson gets matching pseudocode and side panels with counters.

### 6. Motion and finish

- Reuse the existing motion: drop-in (`.iso-enter`), tweened sizes (`use-animated-number.ts`), fade-in,
  sliding step text, number ticks and chip pop-ins.
- Add the finder's fade-in and an orange outline pulse when a side panel gets highlighted.
- The README lists all 14 chapters, the built lessons, credit to the original, and what is
  intentionally different (name, our own lesson text, translated interface only).
- Copy this plan to `docs/plans/clone-parity.md` in the repo.

## Order of work (stop for a check after each)

1. Catalogue and model changes, remove extras, shell parity (sections 1–3). Compare screenshots
   side by side with the original.
2. Language support (section 4).
3. New lessons, 3 at a time (section 5), checking each in the browser.
4. Polish, README, lint, build, commit and push with the user's commit convention and no AI
   co-author line.

## Verification

- `pnpm exec tsc -b`, `pnpm lint` and `pnpm build` all pass.
- In Chrome, side by side with the original:
    - top bar, sidebar, lesson header, step card, panels and timeline at 1553×784 and at phone width
    - every coming-soon tab shows its toast
    - Ctrl+K opens the finder, typing "sort" filters it, and arrow keys plus Enter open a lesson
    - choosing Español translates the interface, Arabic sets RTL, and switching back to English works
    - all 15 built lessons step through from 1 to N with the right pseudocode lines, and the last
      step goes to the next lesson
    - a coming-soon lesson page renders
    - the sidebar and "Progress x/86" counts update after finishing a lesson
- Reset any localStorage the test leaves behind.
