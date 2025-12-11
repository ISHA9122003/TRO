/**
 * Complete Integration Example
 * Shows how to integrate ML traffic prediction with the route optimizer
 * 
 * This file demonstrates:
 * 1. API client setup
 * 2. Traffic prediction integration
 * 3. Enhanced route calculation with ML
 * 4. UI components for traffic display
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface TrafficPrediction {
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

interface Edge {
  from: string;
  to: string;
  distance: number;
  time: number;
  cost: number;
  roadType: 'highway' | 'arterial' | 'local';
  trafficFactor: number;
  tollCost: number;
  emissions: number;
}

// ============================================================================
// API CLIENT
// ============================================================================

const ML_API_URL = process.env.NEXT_PUBLIC_ML_API_URL || 'http://localhost:5000';

class TrafficAPI {
  static async predict(
    date: string,
    time: string,
    location: string
  ): Promise<TrafficPrediction> {
    const response = await fetch(`${ML_API_URL}/api/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, time, location }),
    });

    if (!response.ok) {
      throw new Error('Prediction failed');
    }

    return response.json();
  }

  static async predictBatch(
    predictions: Array<{ date: string; time: string; location: string }>
  ): Promise<{ results: TrafficPrediction[] }> {
    const response = await fetch(`${ML_API_URL}/api/predict/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ predictions }),
    });

    if (!response.ok) {
      throw new Error('Batch prediction failed');
    }

    return response.json();
  }

  static async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${ML_API_URL}/health`);
      const data = await response.json();
      return data.status === 'healthy' && data.model_loaded;
    } catch {
      return false;
    }
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate edge weight with ML traffic prediction
 */
async function calculateEdgeWeightWithML(
  edge: Edge,
  date: string,
  time: string,
  useMlPrediction: boolean = true
): Promise<number> {
  let trafficFactor = edge.trafficFactor; // Default static factor

  if (useMlPrediction) {
    try {
      const prediction = await TrafficAPI.predict(date, time, edge.from);
      trafficFactor = prediction.traffic_factor;
    } catch (error) {
      console.warn('ML prediction failed, using static factor:', error);
    }
  }

  // Calculate weight (time-based)
  return edge.time * trafficFactor;
}

/**
 * Calculate arrival time given departure time and travel duration
 */
function calculateArrivalTime(departureTime: string, durationMinutes: number): string {
  const [hours, minutes] = departureTime.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + durationMinutes;
  const newHours = Math.floor(totalMinutes / 60) % 24;
  const newMinutes = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
}

// ============================================================================
// UI COMPONENTS
// ============================================================================

/**
 * Traffic Indicator Component
 */
function TrafficIndicator({ 
  congestion, 
  confidence 
}: { 
  congestion: 'Low' | 'Medium' | 'High'; 
  confidence: number 
}) {
  const colors = {
    Low: 'bg-green-500',
    Medium: 'bg-yellow-500',
    High: 'bg-red-500',
  };

  const textColors = {
    Low: 'text-green-700',
    Medium: 'text-yellow-700',
    High: 'text-red-700',
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`w-3 h-3 rounded-full ${colors[congestion]} animate-pulse`} />
      <span className={`font-medium ${textColors[congestion]}`}>{congestion}</span>
      <span className="text-sm text-muted-foreground">
        ({(confidence * 100).toFixed(0)}% confidence)
      </span>
    </div>
  );
}

/**
 * Traffic Prediction Card Component
 */
function TrafficPredictionCard({ 
  prediction 
}: { 
  prediction: TrafficPrediction | null 
}) {
  if (!prediction) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-center">
            No prediction available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Traffic Prediction</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-sm text-muted-foreground mb-1">Location</div>
          <div className="font-medium capitalize">
            {prediction.location.replace(/_/g, ' ')}
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-1">Date & Time</div>
          <div className="font-medium">
            {prediction.date} at {prediction.time}
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-2">Congestion Level</div>
          <TrafficIndicator 
            congestion={prediction.predicted_congestion}
            confidence={prediction.confidence}
          />
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-1">Traffic Factor</div>
          <div className="text-2xl font-bold text-primary">
            {prediction.traffic_factor}x
          </div>
          <div className="text-xs text-muted-foreground">
            Travel time multiplier
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground mb-1">Probabilities</div>
          <div className="space-y-2">
            {Object.entries(prediction.probabilities).map(([level, prob]) => (
              <div key={level} className="flex items-center gap-2">
                <span className="text-sm w-16">{level}</span>
                <div className="flex-1 bg-muted rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      level === 'Low' ? 'bg-green-500' :
                      level === 'Medium' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${prob * 100}%` }}
                  />
                </div>
                <span className="text-sm text-muted-foreground w-12">
                  {(prob * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t">
          <div className="text-sm font-medium mb-1">Recommendation</div>
          <p className="text-sm text-muted-foreground">
            {prediction.recommendation}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function MLIntegrationExample() {
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [selectedLocation, setSelectedLocation] = useState('koramangala');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [prediction, setPrediction] = useState<TrafficPrediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check API health on mount
  useEffect(() => {
    checkApiHealth();
  }, []);

  const checkApiHealth = async () => {
    const healthy = await TrafficAPI.healthCheck();
    setApiHealthy(healthy);
  };

  const handlePredict = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await TrafficAPI.predict(
        selectedDate,
        selectedTime,
        selectedLocation
      );
      setPrediction(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed');
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  };

  const locations = [
    'mg_road',
    'koramangala',
    'whitefield',
    'electronic_city',
    'hebbal',
    'jp_nagar',
    'indira_nagar',
    'marathahalli',
    'btm_layout',
    'jayanagar',
    'silk_board',
    'banashankari',
    'cunningham_road',
    'malleswaram',
    'rajajinagar',
  ];

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary mb-2">
            ML Traffic Prediction Integration
          </h1>
          <p className="text-muted-foreground">
            Real-time traffic congestion prediction for Bengaluru
          </p>
        </div>

        {/* API Status */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-3 h-3 rounded-full ${
                    apiHealthy === null
                      ? 'bg-gray-400'
                      : apiHealthy
                      ? 'bg-green-500 animate-pulse'
                      : 'bg-red-500'
                  }`}
                />
                <span className="font-medium">
                  ML API Status:{' '}
                  {apiHealthy === null
                    ? 'Checking...'
                    : apiHealthy
                    ? 'Connected'
                    : 'Disconnected'}
                </span>
              </div>
              <Button onClick={checkApiHealth} variant="outline" size="sm">
                Refresh
              </Button>
            </div>
            {apiHealthy === false && (
              <p className="text-sm text-red-600 mt-2">
                ML API is not available. Please start the API server:
                <code className="block mt-1 bg-muted p-2 rounded">
                  cd ml_model && python api_server.py
                </code>
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Input Panel */}
          <Card>
            <CardHeader>
              <CardTitle>Prediction Input</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="location">Location</Label>
                <select
                  id="location"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full mt-1 p-2 border rounded"
                  disabled={!apiHealthy}
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc.replace(/_/g, ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  disabled={!apiHealthy}
                />
              </div>

              <div>
                <Label htmlFor="time">Time</Label>
                <Input
                  id="time"
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  disabled={!apiHealthy}
                />
              </div>

              <Button
                onClick={handlePredict}
                disabled={!apiHealthy || loading}
                className="w-full"
              >
                {loading ? 'Predicting...' : 'Predict Traffic'}
              </Button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                  {error}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Prediction Result */}
          <TrafficPredictionCard prediction={prediction} />
        </div>

        {/* Integration Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Integration Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">1. Start ML API Server</h3>
              <code className="block bg-muted p-2 rounded text-sm">
                cd ml_model<br />
                python api_server.py
              </code>
            </div>

            <div>
              <h3 className="font-semibold mb-2">2. Use in Route Calculation</h3>
              <code className="block bg-muted p-2 rounded text-sm overflow-x-auto">
                {`const prediction = await TrafficAPI.predict(date, time, location);
const trafficFactor = prediction.traffic_factor;
const adjustedTime = baseTime * trafficFactor;`}
              </code>
            </div>

            <div>
              <h3 className="font-semibold mb-2">3. Display in UI</h3>
              <code className="block bg-muted p-2 rounded text-sm">
                {`<TrafficIndicator 
  congestion={prediction.predicted_congestion}
  confidence={prediction.confidence}
/>`}
              </code>
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                For complete integration guide, see{' '}
                <code className="bg-muted px-1 py-0.5 rounded">
                  ml_model/INTEGRATION_GUIDE.md
                </code>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
