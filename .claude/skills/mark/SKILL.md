---
name: mark
description: mark a blurt, practice answer or rnote working against the owner's notes. use when the owner asks to mark, check or grade a blurt, an answer or working.
argument-hint: "[topic or paper]"
---

mark a blurt or working. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. the source: pasted text, or the newest image, pdf or `.rnote` in `inbox/`. an rnote: `python .claude/skills/summarise/rnote.py <rnote> <png>` into the scratchpad, then read every png printed. unclear: ask
2. a blurt: read the topic note's summary and cards, then three short lists: right, missing, wrong
3. working: find the question (a picture in it, the paper's mistake note, or ask) and the mark scheme if there is one. then the first step that went wrong, why, and the fix. don't redo the whole question unless asked
4. replace `reply.md` at the vault root with it under `# mark <subject or topic>`, open it with `Start-Process "obsidian://open?vault=$([uri]::EscapeDataString((Split-Path -Leaf $PWD)))&file=reply"`, and say one line in the terminal
5. a blurt: ask whether to add cards for what was missing or wrong to `## cards`, then whether to delete it from `inbox/`
6. working: ask whether to move it to `school/mistakes/<subject>/+/` and embed it at the top of the paper's mistake note, under the properties (no note yet: make one from the `mistake` template)
