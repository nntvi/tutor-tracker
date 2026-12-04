@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Tutor Tracker

cd /d "%~dp0" || goto folder_error
where node.exe >nul 2>&1 || goto install_node
where npm.cmd >nul 2>&1 || goto install_node

node.exe "scripts\open.mjs"
set "app_exit=%errorlevel%"
if "%app_exit%"=="0" exit /b 0
echo.
echo Tutor Tracker could not start. See the message above.
pause
exit /b %app_exit%

:install_node
echo Install Node.js 22.13 or later. Download the Windows LTS installer at:
echo https://nodejs.org/en/download
echo Open this file again after installing Node.js.
pause
exit /b 1

:folder_error
echo Could not open the Tutor Tracker folder.
pause
exit /b 1
