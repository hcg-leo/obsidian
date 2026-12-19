# study

## after a lesson
import or type your notes, `/summarise`, check it.
without claude: topic template, your notes under `## notes`, write the summary and cards, move it to `school/<subject>/` and add it to the subject hub's `## topics`.
new subject or topic group? make a hub from the `hub` template. it gets its own colour on the graph.

## every day
click `cards` on the `school` tile, pick `school`.

## tests
test back? `add test` on the `school` tile: subject, topic, score (`14/20`), date. it makes `<topic> test` in `school/mistakes/<subject>/` and opens it.
without the tile: a note there with `topic: "[[gas exchange]]"`, `score: 14/20`, `date: 16-12-2026`.

pictures of the questions? `/transcribe`. without claude: type them and crop diagrams with the snipping tool.
each wrong question gets the mistake template, no blank lines inside: the question, `?`, the mark scheme answer, one line on why you lost marks.

when it comes up, do it before flipping (rnote for long ones) and mark it. full marks: good or easy. lost marks: again.
missed a fact? add a card to the topic note too. never want it again? delete the `?`.

## before a test
1. the subject's deck, then its mistakes deck
2. `/quiz <subject>`
3. blurt in rnote, export to `inbox/`, `/mark`

## commands
type one in the claude box on `dashboard`. opens claude in windows terminal.
- `/summarise` notes into a summary and cards. no name = pick from a list
- `/quiz <subject>` exam questions, marked. can save what you got wrong
- `/mark` a blurt as right, missing and wrong
- `/transcribe <note>` pictures into text, keeping cropped diagrams

## tracking
study time tracks itself while you're on school stuff in obsidian:
- reading or writing a note in `school/` (not this one or a hub), or adding a test
- reviewing flashcards
- a note in `inbox/` counts from when you wrote it once it moves to `school/`. `kanbans/+/` never counts
- `/quiz`, `/mark` or `/transcribe` from the claude box: every message counts, as `claude`

5 min idle ends a stretch; each is a line under `## study` in `dashboard/log.md`. 30 min makes a streak day.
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
