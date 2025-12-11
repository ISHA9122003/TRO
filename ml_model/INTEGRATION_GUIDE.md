# Integration Guide: ML Traffic Prediction with Route Optimizer

This guide explains how to integrate the Traffic Congestion Prediction ML model with the Travel Route Optimizer system.

## 🎯 Integration Overview

The ML model predicts traffic congestion and provides a **traffic factor** that can be used to adjust edge weights in the route optimization algorithms (Dijkstra, A*, TSP).

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Frontend                          │
│  (React Components, User Interface, Route Visualization)     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ HTTP Requests
                         │
┌────────────────────────▼────────────────────────────────────┐
│              Flask API Server (Python)                       │
│         (Traffic Prediction ML Model)                        │
│  - Predict congestion levels                                 │
│  - Return traffic factors                                    │
│  - Batch predictions                                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ Model Inference
                         │
┌────────────────────────▼────────────────────────────────────┐
│         Random Forest Classifier                             │
│  (Trained on Bengaluru Traffic Data)                         │
└──────────────────────────────────────────────────────────────┘
```

## 🚀 Integration Methods

### Method 1: REST API Integration (Recommended)

This is the easiest and most flexible approach.

#### Step 1: Start the ML API Server

```bash
cd ml_model
python api_server.py
```

The API will be available at `http://localhost:5000`

#### Step 2: Create API Client in TypeScript

Create a new file: `src/lib/trafficApi.ts`

```typescript
// src/lib/trafficApi.ts

export interface TrafficPrediction {
  date: string;
  time: string;
  location: string;
  predicted_congestion: 'Low' | 'Medium' | 'High';
  confidence: number;
  probabilities: {
    Low: number;
    Medium: number;
    High: number;
  };
  traffic_factor: number;
  recommendation: string;
}

export interface BatchPredictionRequest {
  predictions: Array<{
    date: string;
    time: string;
    location: string;
  }>;
}

export interface RouteOptimizationRequest {
  waypoints: Array<{
    location: string;
    arrival_time: string;
  }>;
  date: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_ML_API_URL || 'http://localhost:5000';

export class TrafficAPI {
  /**
   * Predict traffic congestion for a single location/time
   */
  static async predict(
    date: string,
    time: string,
    location: string
  ): Promise<TrafficPrediction> {
    const response = await fetch(`${API_BASE_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ date, time, location }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Prediction failed');
    }

    return response.json();
  }

  /**
   * Predict traffic for multiple locations/times
   */
  static async predictBatch(
    predictions: BatchPredictionRequest['predictions']
  ): Promise<{ results: TrafficPrediction[] }> {
    const response = await fetch(`${API_BASE_URL}/api/predict/batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ predictions }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Batch prediction failed');
    }

    return response.json();
  }

  /**
   * Get list of valid locations
   */
  static async getLocations(): Promise<{ locations: string[] }> {
    const response = await fetch(`${API_BASE_URL}/api/locations`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch locations');
    }

    return response.json();
  }

  /**
   * Get model information
   */
  static async getModelInfo(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/api/model/info`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch model info');
    }

    return response.json();
  }

  /**
   * Optimize route considering traffic predictions
   */
  static async optimizeRoute(
    waypoints: RouteOptimizationRequest['waypoints'],
    date: string
  ): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/api/route/optimize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ waypoints, date }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Route optimization failed');
    }

    return response.json();
  }

  /**
   * Check if API is healthy
   */
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      const data = await response.json();
      return data.status === 'healthy' && data.model_loaded;
    } catch {
      return false;
    }
  }
}
```

#### Step 3: Integrate with Route Calculation

Update your route calculation logic in `src/app/page.tsx`:

```typescript
import { TrafficAPI } from '@/lib/trafficApi';

// Enhanced edge weight calculation with ML predictions
const calculateEdgeWeightWithTraffic = async (
  edge: Edge,
  preferences: RoutePreferences,
  date: string,
  time: string
): Promise<number> => {
  let weight = 1;
  
  try {
    // Get traffic prediction from ML model
    const prediction = await TrafficAPI.predict(date, time, edge.from);
    const mlTrafficFactor = prediction.traffic_factor;
    
    // Use ML prediction instead of static traffic factor
    if (preferences.prioritizeTime) {
      weight += edge.time * mlTrafficFactor * 0.5;
    }
    
    // ... rest of weight calculation
    
  } catch (error) {
    console.warn('ML prediction failed, using static traffic factor:', error);
    // Fallback to static traffic factor
    weight += edge.time * edge.trafficFactor * 0.5;
  }
  
  return weight;
};

// Enhanced Dijkstra with ML predictions
const dijkstraWithML = async (
  start: string,
  end: string,
  preferences: RoutePreferences,
  date: string,
  departureTime: string
): Promise<Route | null> => {
  // ... existing Dijkstra logic
  
  // When evaluating edges, use ML predictions
  for (const edge of edges) {
    const currentTime = calculateArrivalTime(departureTime, accumulatedTime);
    const weight = await calculateEdgeWeightWithTraffic(
      edge,
      preferences,
      date,
      currentTime
    );
    
    // ... rest of algorithm
  }
};
```

#### Step 4: Add Traffic Prediction UI

Add a traffic prediction panel to your UI:

```typescript
// Add to your component
const [trafficPrediction, setTrafficPrediction] = useState<TrafficPrediction | null>(null);
const [selectedDateTime, setSelectedDateTime] = useState({
  date: new Date().toISOString().split('T')[0],
  time: '09:00'
});

const fetchTrafficPrediction = async () => {
  if (!sourceLocation) return;
  
  try {
    const prediction = await TrafficAPI.predict(
      selectedDateTime.date,
      selectedDateTime.time,
      sourceLocation
    );
    setTrafficPrediction(prediction);
  } catch (error) {
    console.error('Failed to fetch traffic prediction:', error);
  }
};

// In your JSX
<Card>
  <CardHeader>
    <CardTitle>Traffic Prediction</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="space-y-4">
      <div>
        <Label>Date</Label>
        <Input
          type="date"
          value={selectedDateTime.date}
          onChange={(e) => setSelectedDateTime({
            ...selectedDateTime,
            date: e.target.value
          })}
        />
      </div>
      <div>
        <Label>Time</Label>
        <Input
          type="time"
          value={selectedDateTime.time}
          onChange={(e) => setSelectedDateTime({
            ...selectedDateTime,
            time: e.target.value
          })}
        />
      </div>
      <Button onClick={fetchTrafficPrediction}>
        Predict Traffic
      </Button>
      
      {trafficPrediction && (
        <div className="mt-4 p-4 bg-muted rounded">
          <h4 className="font-semibold">Prediction Result</h4>
          <p>Congestion: {trafficPrediction.predicted_congestion}</p>
          <p>Confidence: {(trafficPrediction.confidence * 100).toFixed(1)}%</p>
          <p>Traffic Factor: {trafficPrediction.traffic_factor}x</p>
          <p className="text-sm mt-2">{trafficPrediction.recommendation}</p>
        </div>
      )}
    </div>
  </CardContent>
</Card>
```

### Method 2: Pre-computed Cache Integration

For better performance, pre-compute predictions and cache them.

#### Step 1: Generate Prediction Cache

```python
# generate_cache.py
import json
from datetime import datetime, timedelta
from traffic_predictor import TrafficCongestionPredictor

predictor = TrafficCongestionPredictor('models/traffic_model.pkl')

cache = {}
start_date = datetime.now()

# Generate predictions for next 7 days
for day in range(7):
    date = (start_date + timedelta(days=day)).strftime('%Y-%m-%d')
    for hour in range(24):
        time = f"{hour:02d}:00"
        for location in predictor.processor.get_location_names():
            result = predictor.predict(date, time, location)
            key = f"{date}_{time}_{location}"
            cache[key] = {
                'congestion': result['predicted_congestion'],
                'traffic_factor': result['traffic_factor'],
                'confidence': result['confidence']
            }

# Save cache
with open('public/traffic_cache.json', 'w') as f:
    json.dump(cache, f)

print(f"Generated {len(cache)} predictions")
```

#### Step 2: Use Cache in Frontend

```typescript
// src/lib/trafficCache.ts
let trafficCache: Record<string, any> = {};

export async function loadTrafficCache() {
  const response = await fetch('/traffic_cache.json');
  trafficCache = await response.json();
}

export function getTrafficFactor(date: string, time: string, location: string): number {
  const key = `${date}_${time}_${location}`;
  return trafficCache[key]?.traffic_factor || 1.0;
}

// Load cache on app start
loadTrafficCache();
```

### Method 3: Server-Side Integration (Next.js API Routes)

Create a Next.js API route that proxies to the Python ML API.

#### Create API Route

```typescript
// src/app/api/traffic/predict/route.ts
import { NextRequest, NextResponse } from 'next/server';

const ML_API_URL = process.env.ML_API_URL || 'http://localhost:5000';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const response = await fetch(`${ML_API_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.error || 'Prediction failed' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

## 🔧 Configuration

### Environment Variables

Create `.env.local` in your Next.js project:

```env
# ML API Configuration
NEXT_PUBLIC_ML_API_URL=http://localhost:5000
ML_API_URL=http://localhost:5000

# Optional: API Key for production
ML_API_KEY=your_api_key_here
```

### CORS Configuration

If you encounter CORS issues, the Flask API already has CORS enabled. For production:

```python
# In api_server.py
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=['https://your-production-domain.com'])
```

## 🎨 UI Enhancements

### Traffic Indicator Component

```typescript
// src/components/TrafficIndicator.tsx
interface TrafficIndicatorProps {
  congestion: 'Low' | 'Medium' | 'High';
  confidence: number;
}

export function TrafficIndicator({ congestion, confidence }: TrafficIndicatorProps) {
  const colors = {
    Low: 'bg-green-500',
    Medium: 'bg-yellow-500',
    High: 'bg-red-500'
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`w-3 h-3 rounded-full ${colors[congestion]}`} />
      <span className="font-medium">{congestion}</span>
      <span className="text-sm text-muted-foreground">
        ({(confidence * 100).toFixed(0)}%)
      </span>
    </div>
  );
}
```

### Real-time Traffic Updates

```typescript
// Add to your component
useEffect(() => {
  const interval = setInterval(async () => {
    if (sourceLocation && destinationLocation) {
      // Refresh traffic predictions every 5 minutes
      await updateTrafficPredictions();
    }
  }, 5 * 60 * 1000);

  return () => clearInterval(interval);
}, [sourceLocation, destinationLocation]);
```

## 📊 Performance Optimization

### 1. Batch Predictions

Instead of making individual API calls, batch them:

```typescript
const predictions = await TrafficAPI.predictBatch([
  { date: '2024-01-15', time: '08:00', location: 'mg_road' },
  { date: '2024-01-15', time: '08:20', location: 'koramangala' },
  { date: '2024-01-15', time: '08:40', location: 'whitefield' },
]);
```

### 2. Caching Strategy

```typescript
const predictionCache = new Map<string, TrafficPrediction>();

async function getCachedPrediction(date: string, time: string, location: string) {
  const key = `${date}_${time}_${location}`;
  
  if (predictionCache.has(key)) {
    return predictionCache.get(key);
  }
  
  const prediction = await TrafficAPI.predict(date, time, location);
  predictionCache.set(key, prediction);
  
  return prediction;
}
```

### 3. Debouncing

```typescript
import { debounce } from 'lodash';

const debouncedPredict = debounce(async (date, time, location) => {
  const prediction = await TrafficAPI.predict(date, time, location);
  setTrafficPrediction(prediction);
}, 500);
```

## 🐛 Error Handling

```typescript
async function safePredict(date: string, time: string, location: string) {
  try {
    return await TrafficAPI.predict(date, time, location);
  } catch (error) {
    console.error('Traffic prediction failed:', error);
    
    // Return fallback prediction
    return {
      predicted_congestion: 'Medium',
      traffic_factor: 1.3,
      confidence: 0.5,
      recommendation: 'Using default traffic estimate'
    };
  }
}
```

## 🚀 Deployment

### Development

```bash
# Terminal 1: Start ML API
cd ml_model
python api_server.py

# Terminal 2: Start Next.js
npm run dev
```

### Production

#### Option 1: Separate Deployment

1. Deploy ML API to a Python hosting service (Heroku, AWS Lambda, Google Cloud Run)
2. Deploy Next.js to Vercel
3. Update environment variables with production URLs

#### Option 2: Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  ml-api:
    build: ./ml_model
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=production
    volumes:
      - ./ml_model/models:/app/models

  nextjs:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_ML_API_URL=http://ml-api:5000
    depends_on:
      - ml-api
```

## ✅ Testing Integration

```typescript
// Test API connectivity
async function testMLIntegration() {
  console.log('Testing ML API integration...');
  
  // 1. Health check
  const isHealthy = await TrafficAPI.healthCheck();
  console.log('API Health:', isHealthy ? '✓' : '✗');
  
  // 2. Test prediction
  try {
    const prediction = await TrafficAPI.predict(
      '2024-01-15',
      '09:00',
      'koramangala'
    );
    console.log('Prediction Test:', '✓', prediction);
  } catch (error) {
    console.log('Prediction Test:', '✗', error);
  }
  
  // 3. Test locations
  try {
    const locations = await TrafficAPI.getLocations();
    console.log('Locations Test:', '✓', locations.locations.length, 'locations');
  } catch (error) {
    console.log('Locations Test:', '✗', error);
  }
}
```

## 📚 Complete Example

See `ml_model/integration_example.tsx` for a complete working example of integrating the ML model with the route optimizer.

---

**Need Help?** Check the main README.md or run the example scripts in the ml_model directory.
