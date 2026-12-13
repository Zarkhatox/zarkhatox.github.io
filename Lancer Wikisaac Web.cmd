@echo off
title Wikisaac Web
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js est necessaire pour lancer Wikisaac Web.
    echo Installez-le depuis https://nodejs.org/ puis relancez ce fichier.
    echo.
    pause
    exit /b 1
)
powershell.exe -NoProfile -Command "try { $script = Join-Path (Get-Location).Path 'serve_web.js'; Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList @(('\"' + $script + '\"'), '--open') -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -ErrorAction Stop } catch { Write-Error $_; exit 1 }"
if errorlevel 1 (
    echo.
    echo Le serveur n'a pas pu demarrer.
    pause
)
