---
name: transcribe
description: pictures in a note into typed text, keeping cropped diagrams. use when the owner asks to transcribe, type up or convert pictures, photos or screenshots.
argument-hint: "[note]"
effort: low
---

pictures into text. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

0. sync to get what the phone added, in powershell: `Start-Process "obsidian://sync?vault=$([uri]::EscapeDataString((Split-Path -Leaf $PWD)))"; Start-Sleep 5`. a picture still missing: wait a few seconds and look again
1. the note named, or else `school/` notes embedding a picture (`png`, `jpg`, `jpeg`, `webp`), newest first. several: ask
2. replace each embed with its text, in place
   - words exactly as written. unreadable: the best guess from the context and the vault's notes
   - keep units, symbols and marks like `[3]`
3. mistake note: the pictures can be anywhere, in any order, with or without `## q` and `?`. rebuild the body under the properties as one `## q` block per question part that lost marks, in paper order
   - every block is reviewed alone and shuffled, so it must be answerable by itself: repeat in it every stem, method, equation, value (also ones found in earlier parts), diagram, graph and table it uses, even if another block has them
   - something it needs isn't pictured: write what the answer shows of it, and say so in the reply
   - check each block as if it's the only one seen
   - the question above the `?`. under it the mark scheme answer, or else the owner's answer with the class corrections applied. corrections are in another colour, on and around the answer: crossings out, words added with `^`, replacements, notes in the margin
   - a correction saying why marks were lost (like `not s for speed`) is the block's last line
   - leave out ticks, mark point numbers and scores. the score by the marks (`2` by `(4)`) says which parts lost marks
   - a question and its answer can share a picture or be in separate ones: match them by question number
   - full marks: leave it out. no mark scheme, or the corrections don't make a full answer: complete it from the vault's notes on the topic, else own knowledge. no reason from the marker: write the last line from what the answer missed
   - keep anything the owner typed, in its block. drop empty blocks
4. diagrams, graphs and results tables: crop just that part into the same `+/` as `<note> <n>.png` and embed it there
   - `python .claude/skills/transcribe/crop.py <picture> <out.png> x0 y0 x1 y1`, edges as fractions (0 to 1)
   - view the crop, redo it if it cuts anything or keeps text, margins or page edges
5. delete each original once nothing in the vault embeds it
6. reply: one line per picture, and which answers were completed
