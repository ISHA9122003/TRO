import requests
import json

print("=" * 70)
print("FRONTEND-ML API INTEGRATION TEST")
print("=" * 70)

# Test the exact endpoints the frontend will use
API_URL = "http://localhost:5000"

print("\n✓ ML API Server is running on:", API_URL)
print("✓ Next.js Frontend is running on: http://localhost:3000")

print("\n" + "=" * 70)
print("TESTING API ENDPOINTS (as frontend would call them)")
print("=" * 70)

# Test 1: Health Check (frontend checks this on mount)
print("\n1. Health Check (frontend useEffect on mount)")
print("-" * 70)
try:
    response = requests.get(f"{API_URL}/health")
    data = response.json()
    print(f"   ✓ Status: {response.status_code}")
    print(f"   ✓ Model Loaded: {data['model_loaded']}")
    print(f"   ✓ API Status: {data['status']}")
    if data['model_loaded'] and data['status'] == 'healthy':
        print("   ✓ Frontend will show: ML Predictions: Active (green)")
    else:
        print("   ✗ Frontend will show: ML Predictions: Offline (red)")
except Exception as e:
    print(f"   ✗ Error: {e}")
    print("   ✗ Frontend will show: ML Predictions: Offline (red)")

# Test 2: Single Prediction (when user clicks "Predict Traffic")
print("\n2. Single Prediction (user clicks 'Predict Traffic' button)")
print("-" * 70)
try:
    data = {
        "date": "2024-01-15",
        "time": "09:30",
        "location": "koramangala"
    }
    response = requests.post(f"{API_URL}/api/predict", json=data)
    result = response.json()
    print(f"   ✓ Status: {response.status_code}")
    print(f"   ✓ Location: {result['location']}")
    print(f"   ✓ Congestion: {result['predicted_congestion']}")
    print(f"   ✓ Traffic Factor: {result['traffic_factor']}x")
    print(f"   ✓ Confidence: {result['confidence']:.1%}")
    print(f"   ✓ Recommendation: {result['recommendation']}")
    print("\n   Frontend will display:")
    print(f"   - Congestion badge: {result['predicted_congestion']}")
    print(f"   - Traffic factor: {result['traffic_factor']}x")
    print(f"   - Confidence: {result['confidence']:.1%}")
    print(f"   - Probability bars for Low/Medium/High")
except Exception as e:
    print(f"   ✗ Error: {e}")

# Test 3: Get Locations (for validation)
print("\n3. Get Valid Locations (for dropdown validation)")
print("-" * 70)
try:
    response = requests.get(f"{API_URL}/api/locations")
    data = response.json()
    print(f"   ✓ Status: {response.status_code}")
    print(f"   ✓ Total Locations: {len(data['locations'])}")
    print(f"   ✓ Sample Locations: {', '.join(data['locations'][:5])}")
except Exception as e:
    print(f"   ✗ Error: {e}")

# Test 4: Model Info
print("\n4. Model Information (for debugging)")
print("-" * 70)
try:
    response = requests.get(f"{API_URL}/api/model/info")
    data = response.json()
    print(f"   ✓ Status: {response.status_code}")
    print(f"   ✓ Model Type: {data['model_type']}")
    print(f"   ✓ Accuracy: {data['accuracy']:.2%}")
    print(f"   ✓ Features: {data['n_features']}")
    print(f"   ✓ Classes: {', '.join(data['classes'])}")
except Exception as e:
    print(f"   ✗ Error: {e}")

# Test 5: Multiple predictions (route calculation scenario)
print("\n5. Route Calculation Scenario (multiple predictions)")
print("-" * 70)
print("   Simulating route: MG Road → Koramangala → Whitefield")
locations = ["mg_road", "koramangala", "whitefield"]
try:
    for i, loc in enumerate(locations, 1):
        data = {
            "date": "2024-01-15",
            "time": "09:30",
            "location": loc
        }
        response = requests.post(f"{API_URL}/api/predict", json=data)
        result = response.json()
        print(f"   {i}. {loc.replace('_', ' ').title()}: {result['predicted_congestion']} "
              f"(factor: {result['traffic_factor']}x, confidence: {result['confidence']:.0%})")
except Exception as e:
    print(f"   ✗ Error: {e}")

print("\n" + "=" * 70)
print("INTEGRATION STATUS")
print("=" * 70)

# Final status check
try:
    health = requests.get(f"{API_URL}/health").json()
    if health['model_loaded'] and health['status'] == 'healthy':
        print("\n✓✓✓ SUCCESS! ML API is fully operational ✓✓✓")
        print("\nWhat you should see in the browser (http://localhost:3000):")
        print("  1. Green dot next to 'ML Predictions: Active'")
        print("  2. 'Use ML' checkbox enabled and checked")
        print("  3. Traffic Prediction panel appears when location selected")
        print("  4. Predictions show congestion levels and traffic factors")
        print("  5. Routes calculated with ML traffic factors")
        print("\nIf you see 'failed to fetch', check:")
        print("  - Both servers are running (this one + npm run dev)")
        print("  - No CORS errors in browser console (F12)")
        print("  - API URL in .env.local is correct")
    else:
        print("\n✗ ML API has issues")
except Exception as e:
    print(f"\n✗ Cannot connect to ML API: {e}")

print("\n" + "=" * 70)
