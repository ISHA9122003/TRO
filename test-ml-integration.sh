#!/bin/bash

# ML Integration Test Script
# This script helps verify the ML prediction fixes are working

echo "=========================================="
echo "ML Integration Test Script"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Check if .env.local exists
echo "Test 1: Checking .env.local configuration..."
if [ -f ".env.local" ]; then
    echo -e "${GREEN}✓${NC} .env.local file exists"
    echo "   Contents:"
    cat .env.local | grep "NEXT_PUBLIC_ML_API_URL"
else
    echo -e "${RED}✗${NC} .env.local file not found"
    echo "   Creating .env.local with default configuration..."
    cat > .env.local << EOF
# ML Traffic Prediction API Configuration
NEXT_PUBLIC_ML_API_URL=http://localhost:5000
NEXT_PUBLIC_API_TIMEOUT=10000
NEXT_PUBLIC_ENABLE_ML_DEFAULT=true
EOF
    echo -e "${GREEN}✓${NC} Created .env.local"
fi
echo ""

# Test 2: Check if model is trained
echo "Test 2: Checking if ML model is trained..."
if [ -f "ml_model/models/traffic_model.pkl" ]; then
    echo -e "${GREEN}✓${NC} Model file exists"
else
    echo -e "${YELLOW}⚠${NC} Model file not found"
    echo "   Please train the model:"
    echo "   cd ml_model && python train_model.py"
fi
echo ""

# Test 3: Check if ML API is running
echo "Test 3: Checking if ML API server is running..."
if curl -s http://localhost:5000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} ML API server is running"
    
    # Check health status
    HEALTH=$(curl -s http://localhost:5000/health)
    echo "   Health status: $HEALTH"
    
    # Check if model is loaded
    if echo "$HEALTH" | grep -q '"model_loaded": true'; then
        echo -e "${GREEN}✓${NC} Model is loaded"
    else
        echo -e "${RED}✗${NC} Model is not loaded"
        echo "   Please train the model first"
    fi
else
    echo -e "${RED}✗${NC} ML API server is not running"
    echo "   Please start the server:"
    echo "   cd ml_model && python api_server.py"
fi
echo ""

# Test 4: Test prediction endpoint
echo "Test 4: Testing prediction endpoint..."
if curl -s http://localhost:5000/health > /dev/null 2>&1; then
    RESPONSE=$(curl -s -X POST http://localhost:5000/api/predict \
        -H "Content-Type: application/json" \
        -d '{"date":"2024-01-15","time":"09:00","location":"mg_road"}')
    
    if echo "$RESPONSE" | grep -q "predicted_congestion"; then
        echo -e "${GREEN}✓${NC} Prediction endpoint working"
        echo "   Sample prediction:"
        echo "$RESPONSE" | python -m json.tool 2>/dev/null || echo "$RESPONSE"
    else
        echo -e "${RED}✗${NC} Prediction endpoint failed"
        echo "   Response: $RESPONSE"
    fi
else
    echo -e "${YELLOW}⚠${NC} Skipping (API server not running)"
fi
echo ""

# Test 5: Check if Next.js is running
echo "Test 5: Checking if Next.js dev server is running..."
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Next.js dev server is running"
else
    echo -e "${RED}✗${NC} Next.js dev server is not running"
    echo "   Please start the server:"
    echo "   npm run dev"
fi
echo ""

# Summary
echo "=========================================="
echo "Test Summary"
echo "=========================================="
echo ""
echo "Next Steps:"
echo "1. If any tests failed, follow the instructions above"
echo "2. Start both servers if not running:"
echo "   Terminal 1: cd ml_model && python api_server.py"
echo "   Terminal 2: npm run dev"
echo "3. Open http://localhost:3000 in your browser"
echo "4. Test the traffic prediction feature"
echo ""
echo "For troubleshooting, see: TROUBLESHOOTING.md"
echo ""
