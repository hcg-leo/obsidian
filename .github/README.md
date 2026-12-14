### obsidian

my obsidian vault - pretty minimal and yes nord theme

```
.
├── .claude
│   ├── CLAUDE.md
│   ├── settings.json
│   └── skills
│       ├── mark
│       ├── quiz
│       ├── summarise
│       └── transcribe
├── .obsidian
│   ├── plugins
│   │   ├── dashboard
│   │   ├── lock
│   │   ├── obsidian-importer
│   │   ├── obsidian-kanban
│   │   ├── obsidian-spaced-repetition
│   │   ├── remotely-save
│   │   └── various-complements
│   └── snippets
│       └── nord.css
├── kanbans
│   ├── media.md
│   └── tasks.md
├── notes
│   └── quotes.md
├── school
│   └── study.md
├── templates
│   ├── mistake.md
│   ├── task.md
│   └── topic.md
├── dashboard.md
├── snapshot.bat
├── .gitignore
└── LICENSE
```

## install

just open the cloned repo in obsidian and configure sync and lock 

## snapshots

```
git --git-dir=.snapshots log --oneline -- <file>         find a snapshot
git --git-dir=.snapshots restore -s <commit> -- <file>   bring a file back
```
