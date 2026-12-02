@echo off
cd /d "%~dp0"
if "%~1"=="main" goto main
echo Iniciando o sistema... o andamento fica salvo em rodar.log
echo Quando terminar, o site abre sozinho em http://localhost:3000
echo NAO feche esta janela enquanto usar o sistema.
echo Encerrando servidor anterior (se houver)...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name='node.exe'\" | Where-Object { $_.CommandLine -match 'nodemon|src[\\/]server\.js' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
timeout /t 2 /nobreak >nul
set "LOG=rodar.log"
(type nul > rodar.log) 2>nul || set "LOG=rodar-%RANDOM%.log"
call "%~f0" main > %LOG% 2>&1
echo.
echo O processo parou. Veja o arquivo %LOG%.
pause
exit /b

:main
echo === OS Informatica - %date% %time% ===
where docker || (echo [ERRO] Docker nao encontrado. & exit /b 1)
where npm || (echo [ERRO] Node.js nao encontrado. & exit /b 1)
if not exist .env copy .env.example .env
echo --- Subindo banco ---
docker compose up -d || (echo [ERRO] Docker falhou. Abra o Docker Desktop. & exit /b 1)
echo --- npm install ---
call npm install || (echo [ERRO] npm install falhou. & exit /b 1)
timeout /t 5 /nobreak >nul
echo --- Migracao ---
call npx prisma migrate deploy || (echo [ERRO] Migracao falhou. & exit /b 1)
call npx prisma generate || (echo [ERRO] Prisma generate falhou. & exit /b 1)
echo --- Iniciando servidor ---
start "" cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
call npm run dev
