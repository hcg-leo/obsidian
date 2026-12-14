---
name: quiz
description: exam-style active recall quiz in chat on a subject or topic, built from the owner's topic notes and past mistakes. use when the owner asks to be quizzed or tested.
argument-hint: "<subject or topic>"
---

quiz the owner. follow `.claude/CLAUDE.md`.

argument: $ARGUMENTS

1. read the topic notes (a subject = all of `school/<subject>/`) and `school/mistakes/<subject>/`
2. one exam-style question at a time: command words, marks in brackets. mix recall, explain and apply, leaning on past mistakes
3. after each answer: marks, what was missing, a one or two line model answer
4. 10 questions unless they stop. no chat between
5. at the end list the wrong ones and ask whether to add them to `school/mistakes/<subject>/<subject> quiz.md` as `## q` blocks (question, `?`, model answer, one line on what was missed)
