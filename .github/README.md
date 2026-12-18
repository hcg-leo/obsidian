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
│   ├── mistake.md
│   ├── task.md
│   └── topic.md
├── dashboard.md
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

### sync

set up webdav from [fedora-server](https://forgejo.hcg-leo.duckdns.org/hcg-leo/fedora-server) first, the plugin config is there too

the vault syncs between the laptop and the iphone over the same webdav, remotely-save does it both ways. .obsidian/ is part of the sync, so settings, plugins and the theme match on both

### claude

optional since everything works manually but claude is quicker

type a command in the claude tile on the dashboard:
- /summarise - notes into a summary and flashcards
- /quiz \<subject\> - exam questions, marked
- /mark - a blurt as right, missing and wrong
- /transcribe \<note\> - pictures into text

### folders

- inbox/ - new notes land here
- school/\<subject\>/ - one note per topic: class notes, then a summary and flashcards. each folder is a deck
- school/mistakes/\<subject\>/ - one note per test, the wrong questions as cards
- notes/ - personal stuff, journal and quotes
- kanbans/ - task and media boards
- templates/ - topic, mistake and task
- onenote/ - raw onenote imports
- dashboard/ - the calendar and study log behind the homepage

### dashboard

dashboard.md is just the homepage

- quotes - a quote a day from notes/quotes.md
- tasks - the to-do list from the tasks board
- calendar - what's coming up
- school - study graph, streak, focus timer, cards due and test averages
- claude - opens claude code with what you type

### studying

the whole loop is in school/study.md, study time tracks itself into dashboard/log.md

### sandbox

open sandbox vault wipes sandbox/ and opens it as a throwaway vault with these settings, to try things out

### snapshots

snapshot.bat saves the whole vault to .snapshots/ before and after every claude turn, or run it yourself

```
git --git-dir=.snapshots log --oneline -- <file>         find a snapshot
git --git-dir=.snapshots restore -s <commit> -- <file>   bring a file back
```
