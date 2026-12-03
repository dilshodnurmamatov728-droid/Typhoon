@echo off
REM Typhoon: barcha o'zgarishlarni GitHub'ga yuboradi (add + commit + push)
cd /d %~dp0..
echo === O'zgargan fayllar ===
git status --short
echo.
git add -A
git commit -m "Yagona ilova: telefon+SMS kirish, mijoz/haydovchi rejimlari, tornado splash, dispatch qidiruv radiusi (012-014)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01QnxrzAyXMnmnyqD8AdHPpw"
git push
echo.
echo === TAYYOR ===
git log --oneline -3
pause
