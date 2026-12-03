@echo off
REM Typhoon yagona ilova (mijoz + haydovchi) APK build
cd /d %~dp0..\apps\customer-app
call npx --yes eas-cli build -p android --profile preview --non-interactive
pause
