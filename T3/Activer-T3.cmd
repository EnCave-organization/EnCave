@echo off
rem Installe le workflow encave dans T3 Code. Sauvegarde la version en place avant de la remplacer.
setlocal DisableDelayedExpansion
set "ENCAVE_SOURCE=%~dp0"
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $h='6D7F95CC4707C097DE07EF57DFA9E58F9997BB67DABA15FCB1BCEE45532186B9'; $src=Join-Path $env:ENCAVE_SOURCE 'encave.ts.txt'; if ((Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash -ne $h) {throw 'Modele modifie. Verifiez le fichier avant activation.'}; $dir=$env:T3CODE_WORKFLOWS; if (!$dir) { $homeT3=$env:T3CODE_HOME; if (!$homeT3) {$homeT3=Join-Path $env:USERPROFILE '.t3'}; $dir=Join-Path $homeT3 'workflows' }; if ($dir.StartsWith('~\') -or $dir.StartsWith('~/')) {$dir=Join-Path $env:USERPROFILE $dir.Substring(2)}; if (![IO.Path]::IsPathRooted($dir)) {throw 'Indiquez un chemin T3 absolu.'}; [void][IO.Directory]::CreateDirectory($dir); $dest=Join-Path $dir 'encave.ts'; if (Test-Path -LiteralPath $dest) { if ((Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -eq $h) { Write-Host 'Workflow deja a jour dans' $dest; exit 0 }; $garde=Join-Path (Split-Path -Parent $dir) 'workflows-sauvegardes'; [void][IO.Directory]::CreateDirectory($garde); $copie=Join-Path $garde ('encave-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.ts'); [IO.File]::Copy($dest,$copie,$false); Write-Host 'Ancienne version sauvegardee dans' $copie }; [IO.File]::Copy($src,$dest,$true); Write-Host 'Workflow disponible dans' $dest"
if errorlevel 1 (
  echo Echec. Consultez le message ci-dessus.
  if not defined ENCAVE_SANS_PAUSE pause
  exit /b 1
)
if not defined ENCAVE_SANS_PAUSE pause
