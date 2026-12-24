# obsidian

my obsidian vault - yes nord theme

![the dashboard, with example notes](dashboard.png)

## install

```
git clone https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian
```

1. open the folder as a vault in obsidian
2. trust the author when it asks, or the plugins stay off
3. remotely save asks you to agree to its terms. agree if you want sync, or turn it off in settings
4. to lock the journal, set a password in settings, lock

make a folder in school for each subject and the rest follows

## update

if your vault doesn't have that command yet, or it says not a git repository, open powershell in the vault's folder and run this once. then restart obsidian and run update vault

```
irm https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian/raw/branch/main/.obsidian/plugins/dashboard/main.js -OutFile .obsidian/plugins/dashboard/main.js
```
