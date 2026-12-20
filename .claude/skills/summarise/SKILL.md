---
name: summarise
description: turn notes into a finished topic note, with the owner's notes at the top, then a short summary and simple flashcards, filed in the right folder. works on a typed note in inbox/, school/ or notes/, or an imported onenote section. use when the owner asks to summarise, process or make cards from notes.
argument-hint: "[note, onenote section or subject]"
---

notes into a summary and cards. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. source: the matching note in `inbox/`, `school/` or `notes/`, or a section in `onenote/`. no argument: list `inbox/` notes, `school/` notes with no summary or cards, and `onenote/` sections with no topic note, newest first, and ask
2. read it, images too. onenote handwriting is `.svg` ink: `python .claude/skills/summarise/ink.py <svg> <png>` into the scratchpad, then read the png
3. school goes in `school/<subject>/`, personal in `notes/`. check for an existing note first. unclear: ask
4. the note
   - top: `## notes` and the owner's notes under it exactly as written. a onenote section has none (the raw copy stays in `onenote/`)
   - `## summary` short and plain, only what the source covers. one or two `==...==` per part, a few words each
   - biology, chemistry and physics: tables linking the ideas, a card for every concept. never practice questions or blank tables
   - `## cards` one fact each, short answers
   - already has a summary or cards: add to them, no duplicates, never touch `<!--SR:...-->`
5. file it
   - from `inbox/`: write it to its folder, same name unless untitled or unclear (then the topic). move attachments from `inbox/+/` to the `+/` next to it, then the original to `.trash/`. name taken: ask
   - in `school/` or `notes/`: update in place
   - onenote: a new note in its folder
   - add it to its hub's `## topics` list if it isn't there, in learning order. no hub yet: make one from the `hub` template, tagged `hub`
   - wikilinks: in `## summary`, link the first mention of each related existing note as `[[name]]` (names only, never `onenote/`), and add a link back from those notes' summaries where it fits. never link to notes that don't exist, never touch `## notes`
   - renamed? update links to the old name
6. reply: path, card count, anything unreadable (marked `(check)`)
