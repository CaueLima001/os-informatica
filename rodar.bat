@echo off
cd /d "%~dp0"
if "%~1"=="main" goto main
echo Iniciando o sistema (abre o Docker sozinho se estiver fechado)...
echo O andamento fica salvo em rodar.log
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
docker info >nul 2>nul || (
  echo Docker fechado. Abrindo o Docker Desktop...
  start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
)
set /a TENTATIVAS=0
:esperar_docker
docker info >nul 2>nul && goto docker_ok
set /a TENTATIVAS+=1
if %TENTATIVAS% GEQ 40 (echo [ERRO] O Docker nao abriu em 2 minutos. Abra o Docker Desktop e tente de novo. & exit /b 1)
timeout /t 3 /nobreak >nul
goto esperar_docker
:docker_ok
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
