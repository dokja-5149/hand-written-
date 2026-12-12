@echo off
setlocal
cd /d "%~dp0"
set "PENROOM_DIR=%LOCALAPPDATA%\Penroom"
if not exist "index.html" goto failed
if not exist "pdf-modules.js" goto failed
if not exist "penroom.ico" goto failed
if not exist "%PENROOM_DIR%" mkdir "%PENROOM_DIR%"
if errorlevel 1 goto failed
robocopy "." "%PENROOM_DIR%" index.html *.js studio.css penroom*.png penroom.ico app.webmanifest PDFJS-LICENSE.txt /R:1 /W:1 /NFL /NDL /NJH /NJS
if errorlevel 8 goto failed
powershell.exe -NoProfile -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$browsers=@((Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'), (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'), (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'), (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'));" ^
  "$browser=$browsers | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1;" ^
  "if (!$browser) {throw 'Penroom requires Microsoft Edge or Chrome.'};" ^
  "$file=Join-Path $env:PENROOM_DIR 'index.html';" ^
  "$shell=New-Object -ComObject WScript.Shell;" ^
  "foreach ($folder in 'DesktopDirectory','Programs') {" ^
  "$link=$shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath($folder)) 'Penroom.lnk'));" ^
  "$link.TargetPath=$browser; $link.Arguments='--app='+([Uri]$file).AbsoluteUri;" ^
  "$link.IconLocation=Join-Path $env:PENROOM_DIR 'penroom.ico'; $link.Save() };" ^
  "Start-Process -FilePath $browser -ArgumentList $link.Arguments"
if errorlevel 1 goto failed
echo Installed Penroom on your desktop and Start menu.
exit /b 0
:failed
echo Installation failed. Extract the entire repository ZIP and run the installer again.
pause
exit /b 1
