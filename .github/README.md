### obsidian

my obsidian vault - pretty minimal and yes nord theme
> everything is configured for me so it wont really work out the box like that 

```
.
├── .claude
│   ├── CLAUDE.md
│   ├── settings.json
│   └── skills
│       ├── mark
│       ├── quiz
│       ├── summarise
│       │   ├── ink.py
│       │   └── rnote.py
│       └── transcribe
├── .github
│   └── README.md
├── .obsidian
│   ├── plugins
│   │   ├── dashboard
│   │   ├── lock
│   │   ├── obsidian-advanced-uri
│   │   ├── obsidian-importer
│   │   ├── obsidian-kanban
│   │   ├── obsidian-spaced-repetition
│   │   ├── remotely-save
│   │   └── various-complements
│   └── snippets
│       └── nord.css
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
│   ├── mistakes
│   └── study.md
├── templates
│   ├── hub.md
│   ├── journal.md
│   ├── mistake.md
│   ├── task.md
│   └── topic.md
├── dashboard.md
├── reply.rnote
├── snapshot.bat
├── .gitignore
└── LICENSE
```

## pre-install

### fonts

install [geist and geist mono](https://github.com/vercel/geist-font)

## install

```
git clone https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian
```

then open the folder as a vault in obsidian

## snapshots

`snapshot.bat` saves the whole vault into `.snapshots/` (a second git repo) before each claude message. run it by hand to save now. anything after it runs git on the snapshots:

```
snapshot log                                   every save
snapshot log -- "school/biology/cells.md"      saves that changed a note
snapshot diff <save>                           what changed since a save
snapshot restore -s <save> -- "<file>"         bring a file back
```

the journal is saved too, but its diffs only say `Binary files differ`, so claude never sees it. `restore` still brings it back
