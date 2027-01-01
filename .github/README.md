# obsidian

my obsidian vault - yes nord theme

this branch uses codex, including the free plan

![the dashboard, with example notes](dashboard.png)

## install

```
git clone -b agents https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian
```

1. open the folder as a vault in obsidian
2. trust the author when it asks, or the plugins stay off
3. remotely save asks you to agree to its terms. agree if you want sync, or turn it off in settings
4. to lock the journal, set a password in settings, lock

make a folder in school for each subject and the rest follows

## codex

the vault works without it. for the commands:

1. install python, then run pip install pillow
2. install the codex app and sign in
3. open the vault's folder in it, trust the project and trust its hooks. the journal is only blocked once you have
4. leave its permissions on default, never full access

then type $summarise, $quiz, $mark or $transcribe, or use the codex box on the dashboard

## update

if your vault doesn't have that command yet, or it says not a git repository, open powershell in the vault's folder and run this once. then restart obsidian and run update vault

```
irm https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian/raw/branch/agents/.obsidian/plugins/dashboard/main.js -OutFile .obsidian/plugins/dashboard/main.js
```
