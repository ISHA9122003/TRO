import requests
import json

# Test the ML API
API_URL = "http://localhost:5000"

print("Testing ML API Integration...")
print("=" * 60)

# Test 1: Health Check
print("\n1. Testing Health Check...")
try:
    response = requests.get(f"{API_URL}/health")
    print(f"   Status: {response.status_code}")
    print(f"   Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"   Error: {e}")

# Test 2: Single Prediction
print("\n2. Testing Single Prediction...")
try:
    data = {
        "date": "2024-01-15",
        "time": "09:30",
        "location": "koramangala"
    }
    response = requests.post(f"{API_URL}/api/predict", json=data)
    print(f"   Status: {response.status_code}")
    print(f"   Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"   Error: {e}")

# Test 3: Get Locations
print("\n3. Testing Get Locations...")
try:
    response = requests.get(f"{API_URL}/api/locations")
    print(f"   Status: {response.status_code}")
    locations = response.json()
    print(f"   Found {len(locations['locations'])} locations")
    print(f"   Locations: {', '.join(locations['locations'][:5])}...")
except Exception as e:
    print(f"   Error: {e}")

# Test 4: Model Info
print("\n4. Testing Model Info...")
try:
    response = requests.get(f"{API_URL}/api/model/info")
    print(f"   Status: {response.status_code}")
    print(f"   Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"   Error: {e}")

print("\n" + "=" * 60)
print("API Testing Complete!")
