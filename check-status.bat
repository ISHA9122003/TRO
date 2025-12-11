@echo off
echo ========================================
echo System Status Check
echo ========================================
echo.

REM Check Python
echo [1/6] Checking Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo   [X] Python NOT installed
) else (
    for /f "tokens=*" %%i in ('python --version 2^>^&1') do echo   [OK] %%i
)
echo.

REM Check Node.js
echo [2/6] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo   [X] Node.js NOT installed
) else (
    for /f "tokens=*" %%i in ('node --version') do echo   [OK] Node.js %%i
)
echo.

REM Check ML Model
echo [3/6] Checking ML Model...
if exist "ml_model\models\traffic_model.pkl" (
    for %%A in ("ml_model\models\traffic_model.pkl") do (
        echo   [OK] Model exists ^(%%~zA bytes^)
    )
) else (
    echo   [X] Model NOT found - Run: cd ml_model ^&^& python train_model.py
)
echo.

REM Check Python Dependencies
echo [4/6] Checking Python Dependencies...
cd ml_model
pip show flask >nul 2>&1
if errorlevel 1 (
    echo   [X] Flask NOT installed - Run: pip install -r requirements.txt
) else (
    echo   [OK] Flask installed
)
pip show flask-cors >nul 2>&1
if errorlevel 1 (
    echo   [X] Flask-CORS NOT installed - Run: pip install -r requirements.txt
) else (
    echo   [OK] Flask-CORS installed
)
cd ..
echo.

REM Check Node Dependencies
echo [5/6] Checking Node.js Dependencies...
if exist "node_modules" (
    echo   [OK] Node modules installed
) else (
    echo   [X] Node modules NOT installed - Run: npm install
)
echo.

REM Check if servers are running
echo [6/6] Checking Running Servers...
netstat -ano | findstr :5000 >nul 2>&1
if errorlevel 1 (
    echo   [X] ML API Server NOT running on port 5000
) else (
    echo   [OK] ML API Server running on port 5000
)

netstat -ano | findstr :3000 >nul 2>&1
if errorlevel 1 (
    echo   [X] Next.js Frontend NOT running on port 3000
) else (
    echo   [OK] Next.js Frontend running on port 3000
)
echo.

REM Test ML API Health
echo Testing ML API Health...
curl -s http://localhost:5000/health >nul 2>&1
if errorlevel 1 (
    echo   [X] ML API NOT responding at http://localhost:5000
    echo   [!] Start with: start-servers.bat
) else (
    echo   [OK] ML API responding at http://localhost:5000
    echo.
    echo   Health Check Response:
    curl -s http://localhost:5000/health
)
echo.

echo ========================================
echo Status Check Complete
echo ========================================
echo.
echo To start servers: start-servers.bat
echo To test integration: test-ml-integration.bat
echo.
pause
