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

### features

![the dashboard in a fresh clone, with example notes](dashboard.png)

- dashboard homepage (ctrl+\`) with tasks, calendar, quotes and a claude box
- study graph and streak that tracks itself, with a focus timer and stats for each day
- friends' study graphs and a weekly leaderboard, with an invite from [my server](https://forgejo.hcg-leo.duckdns.org/hcg-leo/fedora-server)
- test averages as gcse grades, and what to revise next
- rnote drawings inside notes
- claude commands: `/summarise`, `/quiz`, `/mark`, `/transcribe`
- a journal locked by password, with a word graph
