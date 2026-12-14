# vault rules

personal obsidian vault for school (igcse) and personal learning. minimal and clutter free. everything works offline without claude: claude only speeds up what the owner can already do by hand.

each command lives in `.claude/skills/<name>/SKILL.md`.

## folders
- `inbox/` new notes and anything with no home yet
- `school/<subject>/` hub `<subject>.md` plus one note per topic. a folder is a flashcard deck. the folders are the subjects: make, rename or remove one and everything follows. a rename takes its hub, `mistakes/` folder and graph colour with it, a missing hub is made when it's needed, and a removed subject's `mistakes/` folder is kept but not counted
- `school/mistakes/<subject>/` one note per test or paper, its own deck
- `notes/` personal, flat: own learning (a topic grouped by a hub like `git.md`, not a subfolder), `journal/`, `quotes.md` (`- quote - author` per line)
- `templates/` `topic`, `hub`, `mistake`, `journal`, `task` (kanban notes from cards, which go in `kanbans/+/`)
- `kanbans/` boards `tasks.md` and `media.md`
- `dashboard/` hidden data: `calendar.md` (`- dd-mm-yyyy what` in date order) and `log.md` (study time under `## study`: `- dd-mm-yyyy hh:mm-hh:mm 1h05m · what`. lines can be added by hand, never change old ones, overlapping times count once. once joined to `friends`, the plugin ends its own lines with a code like `%%1a2b3c4d%%`, which stops matching if the line is changed) and `friends.json` (the last copy of friends' study times)
- `onenote/` raw onenote imports. read-only: never link to it or write into it
- attachments go in a `+/` folder next to the note

## hubs
a hub groups a topic: the `hub` template, tagged `hub`, with a `## topics` list of `- [[topic]]` in learning order, every topic in it. a subject hub also has a `## mistakes` list of its mistake notes, oldest first: `add test` adds each new one, and any made another way goes in by hand. a subject hub is named after its folder, a `notes/` hub after the word its notes start with (`git.md`, `git rebase.md`). the plugin gives each new hub a graph colour group, which can be changed or removed in the graph settings

## dashboard
`dashboard.md` is the homepage (``ctrl+` ``), always in reading view, and opens on startup if no tabs are open; other notes open in editing view. each code block is a tile, by name only. the plugin is `.obsidian/plugins/dashboard/`, with paths and settings fixed in `main.js`. the `choose tiles` command hides tiles (kept in its `data.json`). `update vault` (desktop) pulls the latest setup from the repo and reloads, keeping local changes where they clash. a vault from the zip has no `.git`, so the first update clones the repo into it and starts from the version closest to its files. the link `obsidian://sync` starts a sync (`/transcribe` uses it), and old `advanced-uri` links to it still work.
- `quotes` quote of the day. click it to open `notes/quotes.md`
- `tasks` the `to-do` list of `kanbans/tasks.md`, with an add box. ticking one moves its card to `completed`, unticking moves it back
- `calendar` what's coming up, the next 3 days in the accent colour, with an add box. click an event to change it, clear its text to delete it
- `school` the study graph and streak (30 min a day, click a day for its stats: subjects, how it was tracked, cards, from `stats` in `main.js`), focus timer with an optional subject for studying on paper (over 30 min it asks `still studying?` 20 min after the last yes or note work, and 10 min later stops at that point), `cards` due and new (click to review), and `subjects`: test averages coloured by rough gcse grade, green for a 9, yellow for an 8, orange for a 7, else red, each test with its grade (9 from 80%, 8 from 70%, 7 from 60%, 6 from 50%, 5 from 40%, 4 from 30%), with `add test`. each subject shows its time this week from the names in `log.md`, and clicking one lists its tests and how far it's up or down since the time before. `revise` names a topic (`revise` in `main.js`): not looked at in the last 3 days, lowest test score under a 9 first, else the one left longest. a calendar event within 14 days (matched by name, start of the name or initials) keeps it to that subject. no topics yet: the subject with the least time this week
- `friends` a leaderboard of names with their day streak and counted time today and this week. click a name for their study graph, this week by subject and how it was tracked (click a day for that day), cards reviewed, weeks won and all time. an invite pasted in the box joins (`https://server/?key=...`, or the older `https://name:password@server`). each vault uploads its times when `log.md` changes and every 5 minutes while studying, and gets everyone's every 5 minutes. only minutes, subject names, how they were tracked and the number of cards reviewed are shared, never topics, scores or anything else
  - the competition is each week's counted time, monday to sunday. the line under the names says who won the last one. time `in notes` and `on the timer` counts, `typed in` (a line without a matching code) and anything before joining doesn't
  - the server is `study/study.py` in the `fedora-server` repo: only today and yesterday can change, and time counts no faster than the clock, at most 2h at once. it sends back what counts, so change its rules there, not in the plugin
  - people without obsidian open the same invite in a browser: a page with a 30 min timer the server runs itself, and the leaderboard. it's for them only, someone who uploads from obsidian just sees the leaderboard
- `journal` laid out like the study graph: words written in `notes/journal/` (headings not counted, click a day for its words) and the streak, then a `write` button for today's entry. it only reads
- `claude` opens claude code in windows terminal with what's typed (windows only). the commands show in the box

the `lock` plugin asks for the password to open `notes/journal/`, and locks again once no journal note is open

the plugin draws `.rnote` files itself, in a tab or embedded with `![[name.rnote]]`, and redraws when rnote saves. a click opens it in rnote (desktop). the embed uses `embedRegistry`, which isn't official

the importer is off at startup (it's slow to load): the plugin's `import notes` command loads it and opens it

## topic notes
- `## notes` (or everything above `## summary` in older notes) is the owner's class notes: never change it
- `## summary` a short reminder to reread: at most 150 words, tables included. one line per fact, bullets not paragraphs. plain words, key facts only, only what the source covers. tables and mermaid are fine, no walls of callouts. a few key words in `==...==`, sparingly
- `## cards` one fact per card, short answers, no highlights

## mistake notes
properties `topic` (a link), `score` (`14/20` or `70%`) and `date` (`dd-mm-yyyy`); any with a `score` counts on `subjects`. one `## q` block per wrong question, and the block is the card: question, `?`, the mark scheme answer (or the owner's with the class corrections, completed from the notes or own knowledge), then one line on why marks were lost. data in a list, never a table. `/transcribe` types up pasted pictures, keeping only cropped diagrams

## cards
- `front :: back`, both ways `front ::: back`
- multi-line: front, `?` alone on a line, back. a blank line ends a card, so none inside one
- headings directly above a card join its front
- never edit, move or delete `<!--SR:...-->` comments; each stays on the line after its card
- ignored: `templates/`, `onenote/`, `kanbans/` and the vault root

## writing
- the source is the school's notes and checklists. don't guess the spec; flag anything extra once with `(check)`
- lowercase names and headings, short sentences, the owner's style
- links use names only, so names are unique: plain topic names (`gas exchange.md`), the subject added only on a clash (`productivity econ.md`)
- maths in `$...$`
- readmes and anything else written for people: no inline backticks, write names and commands as plain words. code blocks only for commands to copy
- replies to read (`/quiz`, `/mark`) go in `reply.md` at the vault root, replacing it, with one line in the terminal. `reply.rnote` beside it is where the owner writes `/quiz` answers they can't type: read it, never replace or clear it

## study tracking
the `study` graph tracks studying by itself (`main.js`). anything new and study related must be tracked too: update the plugin in the same change. never track personal stuff (`notes/`, journal, media, `kanbans/`)

## code
- no comments unless asked
- only what's used day to day. no settings or options for what's already set
- the look: nord, geist mono at one size (geist for note text), no shadows, rounding or animation. the theme is `.obsidian/snippets/nord.css`, the fonts are embedded in `geist.css` so they work on the phone (set no fonts in the appearance settings); plugin css uses its variables only

## git
- the repo is the vault's setup for anyone to clone, never its notes: `.gitignore` lists the notes and private files, so anything new in the setup (skills, scripts, plugins, templates, settings) shows as untracked: track it as soon as it's made. a new folder for notes goes in `.gitignore`. never commit unless the owner asks
- every change to this file, adding or removing, goes into the init commit, never a commit of its own: put the new version in the init commit and rebuild every commit after it with the same messages, authors and dates. the next push then needs `--force-with-lease`
- the boards, `notes/quotes.md`, `reply.rnote` and the importer `data.json` are tracked as empty starters with `skip-worktree`, so the owner's copies never get committed
- plugin `data.json` stays out unless it's plain settings: `remotely-save`, `lock` and `dashboard` (the friends invite) hold secrets
- `.snapshots/` is the private history of the whole vault: `snapshot.bat` saves it before each message, and `snapshot <git command>` runs git on it (`snapshot log`, `snapshot diff`, `snapshot restore -s <save> -- <file>`). bring back anything lost from it, never commit to it or rewrite it

## never
- read `notes/journal/`, even when asked: it's private. `.claude/settings.json` blocks it and `.snapshots/` hides its diffs. never get round that (a search of the whole vault, `.trash/`, `snapshot show`)
- touch `kanbans/` or `.obsidian/` unless asked
