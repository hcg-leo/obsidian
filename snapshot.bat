@echo off
cd /d "%~dp0"
set "msg=%*"
if "%msg%"=="" set "msg=manual"
if not exist .snapshots (
  git init -q --bare .snapshots
  git --git-dir=.snapshots config core.bare false
  git --git-dir=.snapshots config core.worktree ..
  git --git-dir=.snapshots config core.autocrlf false
  git --git-dir=.snapshots config user.name snapshot
  git --git-dir=.snapshots config user.email snapshot@localhost
)
git --git-dir=.snapshots add -A -f -- . ":(exclude).snapshots" ":(exclude).obsidian/workspace*.json" >nul 2>&1
git --git-dir=.snapshots diff --cached --quiet || git --git-dir=.snapshots commit -q -m "%msg%" >nul 2>&1
