# Plan: a professional 3-minute product video for AlgoSteps

Status: **step 1 drafted, waiting for approval.** Written on 11 Dec 2026 (AS-15). Revised after
an audit (AS-16). The script was written on 12 Dec (AS-20) in `docs/video/option-3-script.md`.
Steps 2–8 have not run yet.

## Context

The clone was accepted and `main` is pushed to the public repository. What remains is the
Option 3 video, the only deliverable we are working on. The brief asks for "a 3-minute video
narrated using ElevenLabs describing your project alongside a live walkthrough of its working
features", named `muhaddis_mscs26002.mp4`. It is due **Sun 13 Dec 2026, 23:59**.

The user, speaking as a senior product marketing manager, wants a polished launch-style showcase
rather than a plain screen recording. The user's choices:

- **Composition and rendering:** HyperFrames (HeyGen's HTML-and-GSAP video framework), using the
  local CLI.
- **Footage:** captured automatically.
- **Audio:** an ElevenLabs voice-over plus an ElevenLabs music bed. Spending ElevenLabs credits is
  approved.

The earlier `docs/video/option-3-script.md` is a plain tour script whose timings don't fit in 3:00.
Step 1 replaces it.

## Ground rules

- **Mostly live.** Real AlgoSteps footage is on screen for at least 70% of the running time. Facts
  and figures appear as overlays on the footage, not as separate full-screen slides. Scene 4
  contains one continuous take of about 20 s with no cuts, so the walkthrough is visibly live.
- **Narration sets the timing.** Each scene lasts as long as its narration plus 0.4 s before and
  0.6 s after. The times in the table are targets.
- **Only our own material.** No footage of the original site. The "code" in the problem scene is
  our own pseudocode. The Dilum Sanjaya credit stays on the end card.
- **Every claim is checked against the site before it is narrated.** Facts to use:
    - 14 chapters, 86 lessons, 529 steps, 21 languages
    - each lesson chunk is under 7 kB (3.9–6.5 kB in the 12 Dec build)
    - the timeline can be clicked to jump to a step
    - Arabic and Hebrew switch the page to right-to-left
    - reduced motion is respected (`use-fitted-view.ts` and the block transitions)

## Story (3:00, about 390 words of narration at 145 words a minute)

| #   | Scene                         | Target    | Words | What the viewer sees                                                                                                                                                                                             | What the voice says (gist)                                                                                   |
| --- | ----------------------------- | --------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Hook                          | 0:00–0:08 | 15    | Fast montage of four real stage animations, cut to the music: Binary Search target landing, heap sift-up, BFS layers, DP grid filling. Title "Watch algorithms think."                                           | "What if you could watch an algorithm think?"                                                                |
| 2   | Problem                       | 0:08–0:20 | 28    | Kinetic type over our own pseudocode, dimmed and blurred: "static diagrams", "walls of code", "steps you have to imagine".                                                                                       | Learning algorithms from static pictures is hard.                                                            |
| 3   | Reveal                        | 0:20–0:34 | 32    | AlgoSteps logo draws in coral. A browser-frame mock-up slides up with the Big O lesson running. Lower third: "CS591 term project · a clone of Byte Sized Algorithms".                                            | Introduces AlgoSteps and what it clones.                                                                     |
| 4   | Pillar 1: step by step        | 0:34–1:24 | 115   | Binary Search tour in the browser frame. The camera eases in on the stage, then on the step card, the highlighted pseudocode line and the outlined panel. Callout chips and a cursor ring. One uncut ~20 s take. | Stage, step card, pseudocode, panels, clickable timeline. Every frame comes from running the real algorithm. |
| 5   | Pillar 2: one visual language | 1:24–1:54 | 70    | Binary Heaps, BFS and Grid Paths: a staggered split screen, then each one full screen. Overlay counters: 14 chapters · 86 lessons · 529 steps.                                                                   | The same building blocks draw heaps, graphs and DP tables, across the whole course.                          |
| 6   | Pillar 3: built for everyone  | 1:54–2:22 | 65    | Control K finder search for "swap". Arabic flips the page right-to-left. Diagonal wipe from dark to light theme. Overlay chips: "21 languages", "reduced motion respected".                                      | Finder, languages, themes, accessibility.                                                                    |
| 7   | Under the hood                | 2:22–2:48 | 50    | Live footage stays in the background. Tech chips (React 19, TypeScript, Vite, hand-drawn SVG), a three-box diagram (makeFrames → frame → Scene) and a chip "each lesson loads in under 7 kB".                    | How it is built and why it stays fast.                                                                       |
| 8   | End card                      | 2:48–3:00 | 15    | Live Vercel URL with a QR code to it, the GitHub URL beneath, "Muhaddis Rehman · MSCS26002 · CS591", "Original design: Dilum Sanjaya". The music resolves.                                                       | Try it live, read the code.                                                                                  |

The live share: scene 1 (montage), scene 3 from 0:26, and scenes 4–7 show real footage. That is
about 2:30 of 3:00, which is 83%.

**Spoken forms in the narration text:**

- "Big O" (not Big-O)
- "Control K" (not Ctrl K)
- "eighty-six", "five hundred twenty-nine", "twenty-one"
- "Algo Steps", if the voice runs the name together
- "B F S" written as "breadth-first search"

**Look:**

- **Colours:** coral `#e2705a` and the dark background and ink colours from
  `src/styles/tokens.css`.
- **Fonts:** Inter and JetBrains Mono, copied into the video project as local font files so
  rendering never falls back to another font.
- **Captions:** burned in, at most two lines, in the lower third, with the current word in coral.
  An `.srt` file is exported as well.
- **Format:** 1920×1080 at 30 fps.

## Schedule

| When          | Work                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| Fri 11 Dec    | Script written and approved. Credits checked. Voice sample approved. All narration.     |
| Sat 12 Dec    | HyperFrames set up. Footage captured. Music. First full draft (`draft-01`) to the user. |
| Sun 13 Dec AM | Fixes from review. Final render. Delivery checks.                                       |
| Sun 13 Dec PM | Buffer. The user uploads to Google Classroom.                                           |

**Fallback:** if HyperFrames hasn't produced a first draft within 3 hours of starting step 6,
switch to a plain cut. ffmpeg joins the footage, the mixed audio and simple title cards (drawn as
PNGs), and the captions are burned in with the `subtitles` filter. A plain video delivered on time
beats a polished one delivered late.

## Steps

### 1. Script (site repository, on its own branch)

- Rewrite `docs/video/option-3-script.md` as the storyboard above. For each scene give:
    - the final narration text, written in its spoken form
    - its word budget
    - the on-screen action
    - the overlay and motion notes
- Check the word count per scene with a short Python check.
- Get the user's approval of the script before any credits are spent.

### 2. Credits and voice

- Check the balance with `account_get_usage`.
    - The narration is about 2,400 characters, which is roughly 2,400 credits.
    - A 3-minute music track costs more.
    - Keep about 30% spare for retakes.
- Pick a calm, warm, professional English voice from `creative_list_voices` and name it to the
  user.
- Generate scene 1 only (`creative_generate_speech`, one take). Once the user approves it,
  generate scenes 2–8 with the same voice and settings.

### 3. Narration timing

- Measure each clip with `ffprobe`.
- Get word timings for the captions (`hyperframes transcribe` or `creative_transcribe_audio`).
- If the total runs past about 2:52, shorten that scene's text and regenerate only that scene.

### 4. Video project (outside the site repository)

- `05FinalProject/algo-steps-video/`, with a local git repository for rollback. It is never pushed.
- Create it with `npx hyperframes init`. The machine has Node 26, FFmpeg 9 and Chrome.
- Run `npx hyperframes doctor`.
- Read the CLI help for `capture`, `tts`, `transcribe` and `add`.
- Add catalogue blocks only where they fit: captions, cursors, transitions.
- Folders:
    - `assets/narration/`
    - `assets/music/`
    - `assets/footage/`
    - `assets/fonts/`
    - `renders/`

### 5. Automated footage

- Serve the built site with `pnpm build && pnpm preview`.
- Before each take, set the site's storage:
    - `algo-steps.theme` = `"dark"`
    - `algo-steps.language` = `"en"`
    - `algo-steps.completed` = a few early lessons, so the progress bar isn't empty
    - `algo-steps.recent` = a sensible list for the finder
- Open each lesson once first, so no take catches a lesson loading or the camera settling.
- Capture with `npx hyperframes capture` if its help shows it can record scripted clicks. If it
  can't, use a Puppeteer script with `page.screencast()`:
    - 1920×1080 viewport at deviceScaleFactor 1.5. That keeps zoom-ins sharp without the frame
      drops a 4K capture causes.
    - One file per shot: `binary-search`, `binary-heaps`, `breadth-first-search`, `grid-paths`,
      `big-o`, `finder`, `rtl`, `theme`.
    - Waits between clicks are sized to each scene's narration.
    - Each click's position and time is written to `<shot>.clicks.json`, so the cursor ring can be
      drawn over the footage. Headless Chrome shows no pointer.
- Check each take's real frame rate with `ffprobe`, and redo any take below 29 fps. If headless
  capture can't hold 30 fps, record those shots in a visible Chrome window with OBS (installed)
  instead.
- Check the lesson ids against `src/lessons/catalogue.ts`.
- Re-taking a shot is one command.

### 6. Music and audio mix

- Generate one instrumental of about 3:10 with ElevenLabs music: minimal, warm tech, soft piano
  and pulses, about 100 bpm. Don't count on it changing at exact times. Cut it and fade it to fit
  the edit.
- Mix with ffmpeg before the audio goes into the composition:
    - put the narration clips at their scene start times
    - lower the music under the voice (`sidechaincompress`), with the music bed at about -22 dB
      under speech
    - finish with `loudnorm` to -14 LUFS integrated and -1 dBTP true peak
- HyperFrames then plays this single mixed track.

### 7. Compose

- `index.html`, with one nested composition per scene (`data-composition-src`). Scene times are
  worked out from the narration lengths.
- GSAP timelines registered on `window.__timelines`. Never use wall-clock time or unseeded
  randomness.
- `<video muted>` for the footage and one `<audio>` for the mixed track.
- Camera zooms are GSAP scale and translate tweens on the footage inside the browser frame.
- The cursor ring is drawn from `clicks.json`.
- Overlay figures (counters, chips) sit on the live footage.
- Run `npx hyperframes lint` and `check`, then `snapshot --at` the start and middle of each
  scene. I look at the snapshots before any draft goes to the user.

### 8. Render, review and deliver

- Drafts: `npx hyperframes render --quality draft --output renders/draft-NN.mp4`. Each draft gets a
  short note of what changed. The user reviews `draft-01`.
- Final: `npx hyperframes render --output renders/muhaddis_mscs26002.mp4 --fps 30` at high quality.
  Aim for under 200 MB (CRF 18–20) and export the `.srt` beside it.

## Verification

- **Script:** each scene is within its word budget, about 390 words in total. Every fact matches
  the site.
- **Footage:** every take is at least 29 fps by `ffprobe`. Nothing loads or settles on camera.
- **Audio:** the mix measures -14 LUFS (±1) and is no higher than -1 dBTP. The music never covers
  the voice.
- **Composition:** `hyperframes lint` and `check` pass. The snapshots show the right content in
  every scene.
- **Draft, watched in full:**
    - the narration matches the picture
    - the captions are in sync
    - zooms land on the part being named
    - live footage covers at least 70% of the video
- **Final file:**
    - `ffprobe` shows 2:55–3:00, 1920×1080, H.264 and AAC, under 200 MB
    - the file is named `muhaddis_mscs26002.mp4`

## Open items

- **The live link for the end card.** Deployed by the user on 12 Dec 2026 at
  https://algo-steps.vercel.app (also set as the GitHub repository's homepage). The QR code points
  at that URL. Before step 7, check again that it opens a lesson, such as `/#/binary-search/1`.
  Footage is still captured from the local `pnpm preview` build, so takes don't depend on the
  network.
- **HyperFrames details.** Capture and captions were only partly documented online. Step 4 reads
  the CLI help before relying on them, and the fallback covers a failure.
