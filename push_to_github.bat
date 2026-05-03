@echo off
setlocal

cd /d "%~dp0"

set MESSAGE=%*
if "%MESSAGE%"=="" set MESSAGE=Update Lissajous Trochoid Drawing Tool

git remote set-url origin https://github.com/YujiFukami/LissajousTrochoidDrawingTool.git
git add Top.html app.js package.json package-lock.json script.js style.css softex-celware.png push_to_github.bat
git commit -m "%MESSAGE%"
git push -u origin main

endlocal
