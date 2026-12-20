@echo off
cd /d "%~dp0"
set git=git --git-dir=.snapshots --work-tree=. -c core.autocrlf=false -c user.name=snapshot -c user.email=snapshot -c "log.date=format:%%d-%%m-%%Y %%H:%%M" -c "format.pretty=%%h %%cd"
if not exist .snapshots git init -q --bare .snapshots
if not exist .snapshots\info\attributes echo notes/journal/** -diff> .snapshots\info\attributes
if not "%~1"=="" (
  %git% %*
  exit /b
)
%git% add -A -f -- . ":!.snapshots" ":!sandbox" ":!.obsidian/workspace*.json"
%git% diff --cached --quiet || %git% commit -q -m save
