# study

## where things go
anything new goes in `inbox/`, then a command files it. new notes start there by themselves.
- class notes: a note, pictures pasted into one, or rnote saved as `inbox/<topic>.rnote`. `/summarise` makes `school/<subject>/<topic>.md`, with the pictures and rnote in its `+/`
- onenote: `import notes` puts it in `onenote/`, then `/summarise`
- blurts and past paper working: rnote saved to `inbox/`, then `/mark`. working can then move to `school/mistakes/<subject>/+/`
- test questions: pictures pasted into the note `add test` makes, then `/transcribe`
- `/quiz` needs nothing. an answer you can't type: write it in `reply.rnote` at the vault root, save (ctrl+s) and send `r`. only what's new since the question is read, so old answers can stay
- quiz and mark replies open in `reply.md`

rnote: autosave on, no export. once an rnote moves, click it in obsidian so rnote saves to the new place.

## after a lesson
your notes into `inbox/`, `/summarise`, check it.
without claude: topic template, your notes under `## notes` (an rnote as `![[<topic>.rnote]]`, moved to the `+/` next to it), write the summary and cards, move it to `school/<subject>/` and add it to the subject hub's `## topics`.
new subject or topic group? make a hub from the `hub` template. it gets its own colour on the graph.

## every day
click `cards` on the `school` tile, pick `school`.

## tests
test back? `add test` on the `school` tile: subject, topic, score (`14/20`), date. it makes `<topic> test` in `school/mistakes/<subject>/` and opens it.
without the tile: a note there with `topic: "[[gas exchange]]"`, `score: 14/20`, `date: 16-12-2026`.

paste pictures of the questions into it, `/transcribe`. without claude: type them and crop diagrams with the snipping tool.
each wrong question gets the mistake template, no blank lines inside: the question, `?`, the mark scheme answer, one line on why you lost marks.

past paper working? `/mark` says the first step that went wrong.
without claude: check it against the mark scheme, a `## q` card for each mistake.

when it comes up, do it before flipping (rnote for long ones) and mark it. full marks: good or easy. lost marks: again.
missed a fact? add a card to the topic note too. never want it again? delete the `?`.

## before a test
1. the subject's deck, then its mistakes deck
2. `/quiz <subject>`. without claude: step 1 is the quiz
3. blurt in rnote, `/mark`. without claude: blurt next to the summary and tick it off by hand

## commands
type one in the claude box on `dashboard`. opens claude in windows terminal.
- `/summarise` notes or an rnote into a summary and cards. no name = pick from a list
- `/quiz <subject>` exam questions, marked. can save what you got wrong
- `/mark` a blurt as right, missing and wrong, or working: where it went wrong
- `/transcribe <note>` pictures into text, keeping cropped diagrams

## tracking
study time tracks itself while you're on school stuff in obsidian:
- reading or writing a note in `school/` (not this one or a hub), or adding a test
- reviewing flashcards
- each save of an `.rnote` in `school/` or `reply.rnote`, with obsidian open on the laptop
- a note or rnote in `inbox/` counts from when you wrote it once it moves to `school/`. `kanbans/+/` never counts
- `/quiz`, `/mark` or `/transcribe` from the claude box: every message counts, as `claude`

5 min idle ends a stretch; each is a line under `## study` in `dashboard/log.md`, naming what you did: `3 cards: gas exchange · rnote: cells · claude: quiz biology`. 30 min makes a streak day.
the names give each subject its time this week on `subjects`. focus with nothing opened and lines added by hand count, just not for a subject.
`focus` under the graph runs a timer that counts even away from obsidian, as `focus`. `stop` ends it early.
click a day to see its time. forgot to track? click `study` and add a line: `- 13-12-2026 16:00-17:00`

## cards
```
front :: back
front ::: back       both ways
front
?
back
```
