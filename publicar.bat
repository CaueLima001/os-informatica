@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   Publicar o TechOS no GitHub
echo ==========================================
where git >nul 2>nul || (echo [ERRO] Git nao encontrado. Instale em https://git-scm.com e tente de novo. & pause & exit /b)

git config user.name >nul 2>nul || (
  set /p NOME=Seu nome para os commits: 
  call git config --global user.name "%%NOME%%"
)
git config user.email >nul 2>nul || (
  set /p EMAIL=Seu e-mail do GitHub: 
  call git config --global user.email "%%EMAIL%%"
)

if exist .git goto atualizar

echo.
set "URL=https://github.com/CaueLima001/os-informatica.git"
echo Repositorio: %URL%
git init -b main
git add package.json package-lock.json docker-compose.yml .env.example .gitignore rodar.bat publicar.bat
git commit -m "chore: configura projeto node, docker e scripts de execucao"
git add prisma
git commit -m "feat: cria schema e migracoes do banco (clientes, OS, estoque, vendas, financeiro)"
git add src/lib src/prisma.js
git commit -m "feat: adiciona autenticacao, CRUD generico e controle de estoque"
git add src
git commit -m "feat: cria API REST de todos os modulos"
git add public
git commit -m "feat: cria interface React com menu lateral, modo escuro e todos os modulos"
git add .
git commit -m "docs: adiciona README, requisitos, arquitetura e documentacao da IA"
git remote add origin %URL%
goto enviar

:atualizar
git add .
set /p MSG=Descreva a alteracao (ex: feat: adiciona tela X): 
git commit -m "%MSG%"

:enviar
echo.
echo Enviando para o GitHub... se abrir uma janela de login, entre com sua conta.
git push -u origin main && (echo. & echo [OK] Projeto publicado!) || (echo. & echo [ERRO] Nao foi possivel enviar. Confira o link e o login.)
pause
