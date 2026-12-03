@echo off
REM Typhoon: kodni tekshiradi (TypeScript). Natija ekranda va scripts\logs\ papkasida.
if not exist "%~dp0logs" mkdir "%~dp0logs"
set LOG=%~dp0logs\tsc_%RANDOM%%RANDOM%.txt
cd /d %~dp0..\apps\customer-app
echo Tekshirilmoqda, kuting...
call npx tsc --noEmit > "%LOG%" 2>&1
if exist "%LOG%" (
  echo TSC_EXIT=%ERRORLEVEL%>> "%LOG%"
  type "%LOG%"
) else (
  echo Log yozilmadi, natija shu yerda:
  call npx tsc --noEmit
  echo TSC_EXIT=%ERRORLEVEL%
)
echo.
echo TAYYOR.
pause
