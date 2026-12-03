@echo off
REM Typhoon yagona ilova: kerakli paketlarni o'rnatadi va kodni tekshiradi.
REM Natija: scripts\setup_log.txt (Claude o'qiydi)
cd /d %~dp0..\apps\customer-app
echo === expo install === > "%~dp0setup_log.txt"
call npx expo install expo-video expo-task-manager >> "%~dp0setup_log.txt" 2>&1
echo === tsc === >> "%~dp0setup_log.txt"
call npx tsc --noEmit >> "%~dp0setup_log.txt" 2>&1
echo TSC_EXIT=%ERRORLEVEL% >> "%~dp0setup_log.txt"
echo === TAYYOR === >> "%~dp0setup_log.txt"
echo.
echo TAYYOR. Oynani yopishingiz mumkin.
pause
