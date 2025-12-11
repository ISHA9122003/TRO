@echo off
echo ========================================
echo Travel Route Optimizer - Server Startup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Python and Node.js are installed
echo.

REM Check if model exists
if not exist "ml_model\models\traffic_model.pkl" (
    echo [WARNING] ML model not found!
    echo Training model now... This may take a few minutes.
    echo.
    cd ml_model
    python train_model.py
    if errorlevel 1 (
        echo [ERROR] Model training failed!
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo.
    echo [OK] Model trained successfully!
    echo.
)

REM Check if Python dependencies are installed
echo Checking Python dependencies...
cd ml_model
pip show flask >nul 2>&1
if errorlevel 1 (
    echo [INFO] Installing Python dependencies...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies
        cd ..
        pause
        exit /b 1
    )
)
cd ..
echo [OK] Python dependencies are ready
echo.

REM Check if Node dependencies are installed
if not exist "node_modules" (
    echo [INFO] Installing Node.js dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install Node.js dependencies
        pause
        exit /b 1
    )
    echo [OK] Node.js dependencies installed
    echo.
)

echo ========================================
echo Starting Servers...
echo ========================================
echo.
echo [1/2] Starting ML API Server on http://localhost:5000
echo [2/2] Starting Next.js Frontend on http://localhost:3000
echo.
echo Press Ctrl+C in each window to stop the servers
echo.
pause

REM Start ML API Server in new window
start "ML API Server - Port 5000" cmd /k "cd ml_model && python api_server.py"

REM Wait a moment for ML API to start
timeout /t 3 /nobreak >nul

REM Start Next.js Frontend in new window
start "Next.js Frontend - Port 3000" cmd /k "npm run dev"

echo.
echo ========================================
echo Servers Starting...
echo ========================================
echo.
echo ML API Server: http://localhost:5000
echo Next.js Frontend: http://localhost:3000
echo.
echo Two new windows have opened:
echo   1. ML API Server (Python Flask)
echo   2. Next.js Frontend (React)
echo.
echo Wait a few seconds for both servers to start, then:
echo   - Open your browser to http://localhost:3000
echo   - Select a location and test traffic prediction
echo.
echo To stop the servers:
echo   - Press Ctrl+C in each server window
echo   - Or close the windows
echo.
echo ========================================
pause
