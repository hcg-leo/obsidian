### obsidian

my obsidian vault - pretty minimal and yes nord theme

```
.
├── .claude
│   ├── skills
│   │   ├── mark
│   │   │   └── SKILL.md
│   │   ├── quiz
│   │   │   └── SKILL.md
│   │   ├── summarise
│   │   │   ├── ink.py
│   │   │   ├── rnote.py
│   │   │   └── SKILL.md
│   │   └── transcribe
│   │       ├── crop.py
│   │       └── SKILL.md
│   ├── CLAUDE.md
│   └── settings.json
├── .github
│   ├── dashboard.png
│   └── README.md
├── .obsidian
│   ├── plugins
│   │   ├── dashboard
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── lock
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── obsidian-advanced-uri
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── obsidian-importer
│   │   │   ├── data.json
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── obsidian-kanban
│   │   │   ├── data.json
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── obsidian-spaced-repetition
│   │   │   ├── data.json
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   ├── obsidian-vimrc-support
│   │   │   ├── main.js
│   │   │   └── manifest.json
│   │   ├── remotely-save
│   │   │   ├── .gitignore
│   │   │   ├── main.js
│   │   │   ├── manifest.json
│   │   │   └── styles.css
│   │   └── various-complements
│   │       ├── data.json
│   │       ├── main.js
│   │       ├── manifest.json
│   │       └── styles.css
│   ├── snippets
│   │   ├── geist.css
│   │   └── nord.css
│   ├── app.json
│   ├── appearance.json
│   ├── community-plugins.json
│   ├── core-plugins.json
│   ├── daily-notes.json
│   ├── graph.json
│   ├── hotkeys.json
│   └── templates.json
├── dashboard
├── inbox
├── kanbans
│   ├── +
│   ├── media.md
│   └── tasks.md
├── notes
│   ├── journal
│   └── quotes.md
├── onenote
├── school
│   └── mistakes
├── templates
│   ├── hub.md
│   ├── journal.md
│   ├── mistake.md
│   ├── task.md
│   └── topic.md
├── .gitignore
├── .obsidian.vimrc
├── dashboard.md
├── LICENSE
├── reply.rnote
└── snapshot.bat
```

## install

```
git clone https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian
```

and open the folder as a vault in obsidian

## update

run update vault from the command palette (ctrl+r). it pulls the latest setup and reloads, and your notes stay as they are

if your vault doesn't have that command yet, run this once in its folder with powershell

```
$old = git rev-parse origin/main
git fetch
git rebase --autostash --onto origin/main $old
```

### features

![the dashboard in a fresh clone, with example notes](dashboard.png)

everything works by hand. claude only speeds it up

#### dashboard

- homepage (ctrl+backtick), and choose tiles picks what it shows
- quote of the day
- to-do list and calendar, both with an add box
- a box that opens claude code with what you type

#### study

- study graph and streak that tracks itself, with stats for each day
- focus timer, which checks you're still there on long sessions
- flashcards with spaced repetition, one deck per subject
- test averages as gcse grades, and how far they're up or down
- names the next topic to revise, going by tests, the calendar and what you've left longest
- friends' study graphs and a weekly leaderboard, with an invite from [my server](https://forgejo.hcg-leo.duckdns.org/hcg-leo/fedora-server). friends without obsidian can join in a browser

#### notes

- a folder per subject, with a hub listing its topics and mistakes
- graph colours for each hub
- templates for topics, hubs, mistakes, tasks and the journal
- kanban boards for tasks and media
- word completion as you type
- rnote drawings inside notes, redrawn when you save
- onenote import with import notes

#### claude commands

- /summarise notes into a summary and flashcards
- /quiz exam-style questions from your notes and mistakes
- /mark marks a blurt or your working
- /transcribe types up pictures and keeps the diagrams

#### private and safe

- journal locked by password, with a word graph. claude is blocked from reading it
- a local history of the whole vault, saved before each claude message
- notes stay out of git, so the repo is only the setup
- sync to your phone with remotely save
