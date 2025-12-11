@echo off
REM ML Integration Test Script for Windows
REM This script helps verify the ML prediction fixes are working

echo ==========================================
echo ML Integration Test Script
echo ==========================================
echo.

REM Test 1: Check if .env.local exists
echo Test 1: Checking .env.local configuration...
if exist ".env.local" (
    echo [32m✓[0m .env.local file exists
    echo    Contents:
    findstr "NEXT_PUBLIC_ML_API_URL" .env.local
) else (
    echo [31m✗[0m .env.local file not found
    echo    Creating .env.local with default configuration...
    (
        echo # ML Traffic Prediction API Configuration
        echo NEXT_PUBLIC_ML_API_URL=http://localhost:5000
        echo NEXT_PUBLIC_API_TIMEOUT=10000
        echo NEXT_PUBLIC_ENABLE_ML_DEFAULT=true
    ) > .env.local
    echo [32m✓[0m Created .env.local
)
echo.

REM Test 2: Check if model is trained
echo Test 2: Checking if ML model is trained...
if exist "ml_model\models\traffic_model.pkl" (
    echo [32m✓[0m Model file exists
) else (
    echo [33m⚠[0m Model file not found
    echo    Please train the model:
    echo    cd ml_model ^&^& python train_model.py
)
echo.

REM Test 3: Check if ML API is running
echo Test 3: Checking if ML API server is running...
curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo [32m✓[0m ML API server is running
    
    REM Check health status
    echo    Checking health status...
    curl -s http://localhost:5000/health
    echo.
) else (
    echo [31m✗[0m ML API server is not running
    echo    Please start the server:
    echo    cd ml_model ^&^& python api_server.py
)
echo.

REM Test 4: Test prediction endpoint
echo Test 4: Testing prediction endpoint...
curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo    Sending test prediction request...
    curl -s -X POST http://localhost:5000/api/predict -H "Content-Type: application/json" -d "{\"date\":\"2024-01-15\",\"time\":\"09:00\",\"location\":\"mg_road\"}"
    echo.
    echo [32m✓[0m Prediction endpoint test completed
) else (
    echo [33m⚠[0m Skipping (API server not running)
)
echo.

REM Test 5: Check if Next.js is running
echo Test 5: Checking if Next.js dev server is running...
curl -s http://localhost:3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo [32m✓[0m Next.js dev server is running
) else (
    echo [31m✗[0m Next.js dev server is not running
    echo    Please start the server:
    echo    npm run dev
)
echo.

REM Summary
echo ==========================================
echo Test Summary
echo ==========================================
echo.
echo Next Steps:
echo 1. If any tests failed, follow the instructions above
echo 2. Start both servers if not running:
echo    Terminal 1: cd ml_model ^&^& python api_server.py
echo    Terminal 2: npm run dev
echo 3. Open http://localhost:3000 in your browser
echo 4. Test the traffic prediction feature
echo.
echo For troubleshooting, see: TROUBLESHOOTING.md
echo.
pause
