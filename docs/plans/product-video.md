# Plan: a professional 3-minute product video for AlgoSteps (AS-15)

Status: **planned, not started.** Approved on 11 Dec 2026 to be written down only. Nothing in
the steps below has run yet: no HyperFrames project, narration, music, capture or render.

## Context

The clone was accepted and `main` is pushed. The last Option 3 deliverable is "a 3-minute video
narrated using ElevenLabs describing your project alongside a live walkthrough of its working
features". The file must be named `muhaddis_mscs26002.mp4`.

The user, speaking as a senior product marketing manager, wants a polished launch-style showcase,
not a plain screen recording. That means the site's own animations, motion graphics and a
narration. The user's choices:

- **Composition and rendering:** HyperFrames (HeyGen's HTML-and-GSAP video framework), using the
  local CLI so every option is available.
- **Footage:** captured automatically.
- **Audio:** an ElevenLabs voice-over plus a quiet ElevenLabs music bed. Using their credits is
  approved.

The current `docs/video/option-3-script.md` is a plain tour script with timings that don't fit in
3:00. It gets replaced.

## Story (marketing arc, 3:00, about 390 words of narration)

| #   | Scene                         | Time      | What the viewer sees                                                                                                                                                                                                        | What the voice says (gist)                                                                         |
| --- | ----------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | Hook                          | 0:00–0:08 | Fast montage of four real stage animations, cut to the music: Binary Search target landing, heap sift-up, BFS layers, DP grid filling. Title "Watch algorithms think."                                                      | "What if you could watch an algorithm think?"                                                      |
| 2   | Problem                       | 0:08–0:22 | Kinetic type over a dimmed, blurred code wall: "static diagrams", "walls of code", "steps you have to imagine".                                                                                                             | Learning algorithms from static pictures is hard.                                                  |
| 3   | Reveal                        | 0:22–0:38 | AlgoSteps logo draws in coral. A browser-frame mock-up slides up with the Big-O lesson. Lower third: "CS591 term project · a clone of Byte Sized Algorithms".                                                               | Introduces AlgoSteps and what it clones.                                                           |
| 4   | Pillar 1: step by step        | 0:38–1:25 | Binary Search tour in the browser frame. The camera eases in on the stage, then on the step card, the highlighted pseudocode line and the outlined panel. Callout chips name each part, and a cursor ring marks the clicks. | Stage, step card, pseudocode, panels, timeline. Every frame comes from running the real algorithm. |
| 5   | Pillar 2: one visual language | 1:25–1:55 | Three lessons in a staggered split screen that then goes full-screen one by one: Binary Heaps, BFS, Grid Paths.                                                                                                             | The same building blocks draw heaps, graphs and DP tables.                                         |
| 6   | Pillar 3: built for everyone  | 1:55–2:15 | Ctrl K finder search for "swap". A language switch to Arabic flips the page right-to-left. A diagonal wipe from dark theme to light. A "reduced motion respected" chip.                                                     | Finder, 21 languages, themes, accessibility.                                                       |
| 7   | Proof                         | 2:15–2:35 | Counters tick up: 14 chapters · 86 lessons · 529 steps · 21 languages. Chip: "each lesson loads in 1–7 kB".                                                                                                                 | Scale and performance.                                                                             |
| 8   | Under the hood                | 2:35–2:50 | Tech chips (React 19, TypeScript, Vite, hand-drawn SVG) and a three-box diagram: makeFrames → frame → Scene.                                                                                                                | How it is built.                                                                                   |
| 9   | End card                      | 2:50–3:00 | GitHub URL, "Muhaddis Rehman · MSCS26002 · CS591", "Original design: Dilum Sanjaya". The music resolves.                                                                                                                    | Call to action: try it, read the code.                                                             |

**Look:**

- Colours come from the site's `src/styles/tokens.css`: coral `#e2705a`, the dark background and
  its matching ink colour. The type pairs with the site's fonts.
- Captions are burned in, two lines at most, in the lower third, with the current word in coral.
- 1920×1080 at 30 fps.

## Steps

### 1. Script (in the repository, branch `docs/AS-15-product-video`)

- **`docs/video/option-3-script.md`:** rewrite it as the storyboard above. For each scene: the
  narration text ready to paste, the on-screen action, the motion-graphics notes and a word budget
  at 145 words a minute.
- **`docs/video/option-3-plan.md`:** the production plan, covering the pipeline, the files,
  re-takes and the checklist.
- **`docs/progress.md`:** point Next at these files.
- **`docs/prompts.md`:** add entries 48 onward, with exact times from the session .jsonl:
    - the `/plan` prompt
    - the "senior product marketing manager" feedback
    - the two answers ("automated but use HyperFrames", "Voice + music")
    - the plan approval
- Commit with no AI co-author line, merge with `--no-ff`, delete the branch. Don't push without
  the user's yes.

### 2. Video project (outside the site repository)

- Put the project in `05FinalProject/algo-steps-video/`, so the public site repository stays
  clean.
- Create it with `npx hyperframes init algo-steps-video`. The machine already has Node 26,
  FFmpeg 9 and Chrome.
- Run `npx hyperframes doctor`.
- Read `npx hyperframes --help`, `capture --help`, `tts --help` and `transcribe --help`.
- Look at the catalogue blocks, using `npx hyperframes add` only for what fits: Product Demo,
  Cursors, captions and transitions.

### 3. Narration first, because its timing drives the edit

- Pick a calm, warm, professional English voice from `creative_list_voices`, and name it to the
  user.
- Generate scene 1 with `creative_generate_speech` and let the user listen to it, so one clip is
  approved before credits go on the other eight.
- Then generate scenes 2–9 with the same voice and settings.
- Measure each clip with `ffprobe` and get word timings for the captions (`hyperframes transcribe`
  or `creative_transcribe_audio`).
- If the total runs past about 2:52, shorten the text and regenerate only that scene.

### 4. Music

- Generate one instrumental of about 3:05 with ElevenLabs music: minimal, warm tech, soft piano
  and pulses, about 100 bpm, building at 0:38 and resolving at 2:50.
- Set it at about 0.12 `data-volume`, with fades, so it sits well under the voice.

### 5. Automated footage

- Serve the site with `pnpm build && pnpm preview`, in a clean browser profile with dark theme and
  the sidebar open.
- Capture the shots with `npx hyperframes capture`, if `--help` shows it can record a scripted
  interaction.
- If it can't, use a small Puppeteer script in the video project (HyperFrames already depends on
  Puppeteer) with `page.screencast()`:
    - viewport 1920×1080 at deviceScaleFactor 2, so zoom-ins stay sharp
    - one file per shot: `binary-search`, `binary-heaps`, `breadth-first-search`, `grid-paths`,
      `finder`, `rtl`, `theme`
    - fixed waits between clicks, sized to each scene's narration
- Lesson ids get checked against `src/lessons/catalogue.ts`.
- Re-taking a shot is one command.

### 6. Compose

- Write `index.html` with one nested composition per scene (`data-composition-src`), timed with
  `data-start`/`data-duration` from the narration lengths.
- Animate with GSAP timelines registered on `window.__timelines`, never with wall-clock time.
- Use `<video muted>` for the footage and `<audio>` for the voice and music.
- Do the camera zooms as GSAP scale/translate tweens on the footage inside the browser frame.
- Run `npx hyperframes lint` and `npx hyperframes check`, and use `snapshot --at` to review key
  frames.

### 7. Render and review

- Render a draft first: `npx hyperframes render --quality draft`. The user reviews it, and fixes
  go in.
- Then render the final:
  `npx hyperframes render --output muhaddis_mscs26002.mp4 --fps 30`, at the default high quality.
- Check with `ffprobe`: duration 2:55–3:00, 1920×1080, H.264 plus AAC.

## Verification

- The script's word count per scene is within budget, about 390 in total.
- `hyperframes lint` and `check` pass, and snapshots at each scene start show the right content.
- The draft is watched in full: the narration matches the picture in every scene, the captions are
  in sync, the music never covers the voice, and the zooms land on the part being named.
- The final file passes the ffprobe checks above and is named correctly.
- The site repository: Prettier passes on `docs`, and `git status` is clean after the merge.

## Open items to flag to the user

- Both of the user's options must be named `muhaddis_mscs26002.mp4` under the brief's rule. Ask
  their teacher whether Classroom keeps the two options separate.
- HyperFrames' capture and caption details were only partly documented online. Step 2 checks the
  CLI help before relying on them.
