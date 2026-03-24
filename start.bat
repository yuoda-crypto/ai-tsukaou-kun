@echo off
echo ========================================
echo   AI使おう君アプリケーション 起動中...
echo ========================================

start "Backend" cmd /k "cd /d %~dp0backend && python main.py"
timeout /t 2 /nobreak >nul
start "Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak >nul
echo.
echo ========================================
echo   起動完了！ブラウザで開いてください:
echo   http://localhost:3000
echo ========================================
start http://localhost:3000
