#!/bin/bash

echo "========================================"
echo "Travel Route Optimizer - Server Startup"
echo "========================================"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python 3 is not installed"
    echo "Please install Python 3.8+ from https://www.python.org/"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "[OK] Python and Node.js are installed"
echo ""

# Check if model exists
if [ ! -f "ml_model/models/traffic_model.pkl" ]; then
    echo "[WARNING] ML model not found!"
    echo "Training model now... This may take a few minutes."
    echo ""
    cd ml_model
    python3 train_model.py
    if [ $? -ne 0 ]; then
        echo "[ERROR] Model training failed!"
        cd ..
        exit 1
    fi
    cd ..
    echo ""
    echo "[OK] Model trained successfully!"
    echo ""
fi

# Check if Python dependencies are installed
echo "Checking Python dependencies..."
cd ml_model
if ! python3 -c "import flask" &> /dev/null; then
    echo "[INFO] Installing Python dependencies..."
    pip3 install -r requirements.txt
    if [ $? -ne 0 ]; then
        echo "[ERROR] Failed to install Python dependencies"
        cd ..
        exit 1
    fi
fi
cd ..
echo "[OK] Python dependencies are ready"
echo ""

# Check if Node dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing Node.js dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "[ERROR] Failed to install Node.js dependencies"
        exit 1
    fi
    echo "[OK] Node.js dependencies installed"
    echo ""
fi

echo "========================================"
echo "Starting Servers..."
echo "========================================"
echo ""
echo "[1/2] Starting ML API Server on http://localhost:5000"
echo "[2/2] Starting Next.js Frontend on http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $ML_PID $NEXT_PID 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM

# Start ML API Server in background
cd ml_model
python3 api_server.py &
ML_PID=$!
cd ..

# Wait a moment for ML API to start
sleep 3

# Start Next.js Frontend in background
npm run dev &
NEXT_PID=$!

echo ""
echo "========================================"
echo "Servers Running!"
echo "========================================"
echo ""
echo "ML API Server: http://localhost:5000 (PID: $ML_PID)"
echo "Next.js Frontend: http://localhost:3000 (PID: $NEXT_PID)"
echo ""
echo "Open your browser to http://localhost:3000"
echo "Select a location and test traffic prediction"
echo ""
echo "Press Ctrl+C to stop all servers"
echo "========================================"
echo ""

# Wait for both processes
wait $ML_PID $NEXT_PID
