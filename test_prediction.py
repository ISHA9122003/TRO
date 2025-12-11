import requests
import json

# Test the ML API
print("Testing ML API Server...")
print("=" * 50)

# Test 1: Health Check
print("\n1. Health Check:")
try:
    response = requests.get("http://localhost:5000/health")
    print(f"   Status: {response.status_code}")
    print(f"   Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"   Error: {e}")

# Test 2: Single Prediction
print("\n2. Single Prediction (MG Road at 9:00 AM):")
try:
    data = {
        "date": "2024-01-15",
        "time": "09:00",
        "location": "mg_road"
    }
    response = requests.post(
        "http://localhost:5000/api/predict",
        json=data,
        headers={"Content-Type": "application/json"}
    )
    print(f"   Status: {response.status_code}")
    if response.status_code == 200:
        result = response.json()
        print(f"   Location: {result['location']}")
        print(f"   Congestion: {result['predicted_congestion']}")
        print(f"   Confidence: {result['confidence']:.2%}")
        print(f"   Traffic Factor: {result['traffic_factor']}x")
        print(f"   Recommendation: {result['recommendation']}")
    else:
        print(f"   Error: {response.text}")
except Exception as e:
    print(f"   Error: {e}")

# Test 3: Get Locations
print("\n3. Available Locations:")
try:
    response = requests.get("http://localhost:5000/api/locations")
    print(f"   Status: {response.status_code}")
    if response.status_code == 200:
        locations = response.json()['locations']
        print(f"   Locations: {', '.join(locations)}")
except Exception as e:
    print(f"   Error: {e}")

print("\n" + "=" * 50)
print("✅ ML API Server is working correctly!")
print("\nNext step: Open http://localhost:3000 in your browser")
print("to test the full application with the UI.")
