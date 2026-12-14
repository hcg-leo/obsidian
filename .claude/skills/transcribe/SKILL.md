---
name: transcribe
description: turn pictures in a note into typed text, keeping only the diagram cropped out and deleting the original picture. usually photos or screenshots of wrong test questions in school/mistakes/. use when the owner asks to transcribe, type up or convert pictures, photos or screenshots.
argument-hint: "[note]"
effort: low
---

pictures into text. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. the note named, or else `school/` notes embedding a picture (`png`, `jpg`, `jpeg`, `webp`), newest first. several: ask
2. replace each embed with its text, in place
   - words exactly as written. unreadable: `(check)`
   - maths in `$...$`, keep units, symbols and marks like `[3]`
   - data in a list, never a table
   - mistake note: the picture is the question, above the `?`. several questions: one `## q` each
   - mark scheme or corrections go under the `?`. none: leave it blank. never write an answer
3. diagrams, graphs and results tables: crop just that part into the same `+/` as `<note> <n>.png` and embed it there
   - `python .claude/skills/transcribe/crop.py <picture> <out.png> x0 y0 x1 y1`, edges as fractions (0 to 1)
   - view the crop, redo it if it cuts anything or keeps text, margins or page edges
4. no blank lines inside a card, never touch `<!--SR:...-->`
5. delete each original once nothing in the vault embeds it
6. reply: one line per picture, and anything marked `(check)`
