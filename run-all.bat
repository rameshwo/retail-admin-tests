@echo off
cd /d "%~dp0"
if not exist node_modules call npm install && call npx playwright install
if not exist .env copy .env.example .env && echo Fill in .env then run this again. && notepad .env && pause && exit /b
call npm run all
call npm run report
pause
