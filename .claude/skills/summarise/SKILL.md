---
name: summarise
description: notes into a topic note with a summary and cards. use when the owner asks to summarise, process or make cards from notes, a onenote section or an rnote.
argument-hint: "[note, onenote section, rnote or subject]"
---

notes into a summary and cards. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. source: the matching note or `.rnote` in `inbox/`, `school/` or `notes/`, or a section in `onenote/`. no argument: list `inbox/` notes and rnotes, `school/` notes with no summary or cards, and `onenote/` sections with no topic note, newest first, and ask
2. read it, images too. handwriting becomes pngs in the scratchpad, then read every png printed
   - onenote ink `.svg`: `python .claude/skills/summarise/ink.py <svg> <png>`
   - `.rnote`: `python .claude/skills/summarise/rnote.py <rnote> <png>`
3. school goes in `school/<subject>/`, personal in `notes/`. check for an existing note first. unclear: ask
4. the note: `## notes` with the owner's notes exactly as written, then `## summary` and `## cards`
   - a onenote section has no notes (the raw copy stays in `onenote/`). an rnote is just `![[<name>.rnote]]`, never typed up
   - already has a summary or cards: add to them, no duplicates
   - biology, chemistry and physics: tables linking the ideas, a card for every concept. never practice questions or blank tables
5. file it
   - from `inbox/`: same name unless untitled or unclear (then the topic). move attachments and the rnote to the `+/` next to it, and an inbox note to `.trash/`. name taken: ask
   - in `school/` or `notes/`: update in place. onenote: a new note
   - add it to its hub's `## topics` in learning order. no hub yet: make one
   - in `## summary`, link the first mention of each related existing note, and link back from theirs where it fits
   - renamed: update links to the old name
6. reply: path, card count, anything marked `(check)`. an rnote moved: open it from obsidian once, so rnote saves to the new place
