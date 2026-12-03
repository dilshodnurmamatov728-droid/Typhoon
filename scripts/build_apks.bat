@echo off
chcp 65001 >nul
title Typhoon - APK build
echo.
echo ==================================================
echo   TYPHOON - ikkala APK ni yig'ish (EAS Build)
echo ==================================================
echo.
echo Ikkita yangi oyna ochiladi: MIJOZ va HAYDOVCHI.
echo Build 10-20 daqiqa davom etadi. Oynalarni yopmang.
echo Oxirida har bir oynada APK havolasi va QR kod chiqadi.
echo.
start "Typhoon - MIJOZ APK" cmd /k "cd /d %~dp0..\apps\customer-app && npx --yes eas-cli build -p android --profile preview --non-interactive"
start "Typhoon - HAYDOVCHI APK" cmd /k "cd /d %~dp0..\apps\driver-app && npx --yes eas-cli build -p android --profile preview --non-interactive"
echo Ikkala build ishga tushirildi. Bu oynani yopishingiz mumkin.
echo.
pause
