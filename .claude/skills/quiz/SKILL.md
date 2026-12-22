---
name: quiz
description: exam-style quiz on a subject or topic from the owner's notes and mistakes. use when the owner asks to be quizzed or tested.
argument-hint: "<subject or topic>"
---

quiz the owner. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. read the topic notes (a subject = all of `school/<subject>/`) and `school/mistakes/<subject>/`
2. replace `reply.md` at the vault root with `# quiz <subject or topic>` and open it: `Start-Process "obsidian://open?vault=$([uri]::EscapeDataString((Split-Path -Leaf $PWD)))&file=reply"`
3. one exam-style question at a time, added to `reply.md` as `## <n>` and the question: command words, marks in brackets. mix recall, explain and apply, leaning on past mistakes. then `python .claude/skills/summarise/rnote.py reply.rnote` prints where `reply.rnote` is up to. the terminal only says it's there
4. the owner answers in the terminal, or writes it in `reply.rnote` and sends `r`: then `python .claude/skills/summarise/rnote.py reply.rnote <png> <where it was up to>` into the scratchpad and read every png printed, only what's new since the question. nothing drawn: ask them to save it (ctrl+s). under the question add their answer (a written one typed out), the marks, what was missing and a one or two line model answer, then the next question
5. 10 questions unless they stop. no chat between
6. at the end add the score and the wrong ones, and ask whether to add them to `school/mistakes/<subject>/<subject> quiz.md` as `## q` blocks (question, `?`, model answer, one line on what was missed), listed in the hub's `## mistakes`
