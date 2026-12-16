@echo off
cd /d "%~dp0"
echo ==========================================
echo       BLD - SITE LOCAL
echo ==========================================
where py >nul 2>nul
if %errorlevel%==0 (
  start "BLD" http://localhost:8000
  py -m http.server 8000
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "BLD" http://localhost:8000
  python -m http.server 8000
  goto :eof
)
echo Python nao foi encontrado.
echo Instale o Python ou abra a pasta no VS Code e use a extensao Live Server.
pause
