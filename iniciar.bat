@echo off
rem Arranca el generador en esta computadora. Para detenerlo: Ctrl+C o cerrar la ventana.
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instala la version LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias. Solo ocurre la primera vez...
  call npm install
  if errorlevel 1 (
    echo No se pudo instalar. Revisa el mensaje de arriba.
    pause
    exit /b 1
  )
)

call npm run dev -- --open
pause
