@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title So gia su

cd /d "%~dp0" || goto folder_error
where node.exe >nul 2>&1 || goto install_node
where npm.cmd >nul 2>&1 || goto install_node

node.exe "scripts\open.mjs"
set "app_exit=%errorlevel%"
if "%app_exit%"=="0" exit /b 0
echo.
echo Khong mo duoc So gia su. Xem thong bao phia tren.
pause
exit /b %app_exit%

:install_node
echo Can cai Node.js 22.13 tro len. Tai ban LTS cho Windows tai:
echo https://nodejs.org/en/download
echo Sau khi cai xong, mo lai file nay.
pause
exit /b 1

:folder_error
echo Khong mo duoc thu muc cua So gia su.
pause
exit /b 1
