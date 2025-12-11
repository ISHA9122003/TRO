"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TrafficAPI, TrafficPrediction as TrafficPredictionType, APIError } from '@/lib/trafficApi';

interface TrafficPredictionProps {
  location: string;
  onPredictionUpdate?: (prediction: TrafficPredictionType) => void;
}

export function TrafficPrediction({ location, onPredictionUpdate }: TrafficPredictionProps) {
  const [prediction, setPrediction] = useState<TrafficPredictionType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedDateTime, setSelectedDateTime] = useState({
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5)
  });

  const fetchPrediction = async (isRetry: boolean = false) => {
    if (!location) {
      setError('Please select a location first');
      return;
    }

    if (isRetry) {
      setIsRetrying(true);
    } else {
      setIsLoading(true);
      setRetryCount(0);
    }
    
    setError(null);

    try {
      const result = await TrafficAPI.predict(
        selectedDateTime.date,
        selectedDateTime.time,
        location
      );
      setPrediction(result);
      setRetryCount(0);
      if (onPredictionUpdate) {
        onPredictionUpdate(result);
      }
    } catch (err) {
      let errorMessage = 'Failed to fetch prediction';
      let isNetworkError = false;
      
      if (err instanceof APIError) {
        errorMessage = err.message;
        isNetworkError = err.isNetworkError;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setPrediction(null);
      
      // Auto-retry once for network errors
      if (isNetworkError && !isRetry && retryCount < 1) {
        setRetryCount(prev => prev + 1);
        setTimeout(() => {
          fetchPrediction(true);
        }, 2000);
      }
    } finally {
      setIsLoading(false);
      setIsRetrying(false);
    }
  };

  const handleRetry = () => {
    fetchPrediction(false);
  };

  const getCongestionColor = (congestion: string) => {
    switch (congestion) {
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'High':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTrafficIcon = (congestion: string) => {
    switch (congestion) {
      case 'Low':
        return '🟢';
      case 'Medium':
        return '🟡';
      case 'High':
        return '🔴';
      default:
        return '⚪';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">ML Traffic Prediction</CardTitle>
        <CardDescription className="text-sm">
          AI-powered traffic congestion forecast
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pred-date" className="text-sm">Date</Label>
            <Input
              id="pred-date"
              type="date"
              value={selectedDateTime.date}
              onChange={(e) => setSelectedDateTime({
                ...selectedDateTime,
                date: e.target.value
              })}
              className="text-sm"
            />
          </div>
          <div>
            <Label htmlFor="pred-time" className="text-sm">Time</Label>
            <Input
              id="pred-time"
              type="time"
              value={selectedDateTime.time}
              onChange={(e) => setSelectedDateTime({
                ...selectedDateTime,
                time: e.target.value
              })}
              className="text-sm"
            />
          </div>
        </div>

        <Button 
          onClick={() => fetchPrediction(false)} 
          className="w-full"
          disabled={isLoading || isRetrying || !location}
        >
          {isLoading ? 'Predicting...' : isRetrying ? 'Retrying...' : 'Predict Traffic'}
        </Button>

        {error && (
          <div className="space-y-3">
            <div className="p-3 bg-red-50 border border-red-200 rounded">
              <div className="flex items-start gap-2">
                <span className="text-red-600 text-lg flex-shrink-0">⚠️</span>
                <div className="flex-1">
                  <div className="font-semibold text-red-900 text-sm mb-1">
                    Prediction Failed
                  </div>
                  <div className="text-xs text-red-800 whitespace-pre-line">
                    {error}
                  </div>
                </div>
              </div>
            </div>
            
            {/* Retry button */}
            <Button 
              onClick={handleRetry}
              variant="outline"
              size="sm"
              className="w-full"
              disabled={isLoading || isRetrying}
            >
              {isRetrying ? 'Retrying...' : 'Retry Prediction'}
            </Button>
            
            {/* Troubleshooting tips */}
            <div className="bg-blue-50 border border-blue-200 rounded p-3">
              <div className="text-xs font-semibold text-blue-900 mb-2">
                💡 Troubleshooting Tips:
              </div>
              <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                <li>Ensure ML API server is running</li>
                <li>Check if model is trained</li>
                <li>Verify network connection</li>
                <li>Check browser console for details</li>
              </ul>
            </div>
          </div>
        )}

        {prediction && (
          <div className="space-y-3">
            <div className={`p-4 rounded-lg border-2 ${getCongestionColor(prediction.predicted_congestion)}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Congestion Level</span>
                <span className="text-2xl">{getTrafficIcon(prediction.predicted_congestion)}</span>
              </div>
              <div className="text-2xl font-bold mb-1">
                {prediction.predicted_congestion}
              </div>
              <div className="text-sm opacity-80">
                Confidence: {(prediction.confidence * 100).toFixed(1)}%
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted p-3 rounded">
                <div className="text-xs text-muted-foreground mb-1">Traffic Factor</div>
                <div className="text-xl font-bold text-primary">
                  {prediction.traffic_factor}x
                </div>
              </div>
              <div className="bg-muted p-3 rounded">
                <div className="text-xs text-muted-foreground mb-1">Location</div>
                <div className="text-sm font-medium capitalize">
                  {prediction.location.replace(/_/g, ' ')}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Probability Distribution</div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">Low:</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${prediction.probabilities.Low * 100}%` }}
                    />
                  </div>
                  <span className="text-xs w-12 text-right">
                    {(prediction.probabilities.Low * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">Medium:</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-yellow-500 h-2 rounded-full"
                      style={{ width: `${prediction.probabilities.Medium * 100}%` }}
                    />
                  </div>
                  <span className="text-xs w-12 text-right">
                    {(prediction.probabilities.Medium * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">High:</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-red-500 h-2 rounded-full"
                      style={{ width: `${prediction.probabilities.High * 100}%` }}
                    />
                  </div>
                  <span className="text-xs w-12 text-right">
                    {(prediction.probabilities.High * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-3 rounded border border-blue-200">
              <div className="text-xs font-medium text-blue-900 mb-1">
                💡 Recommendation
              </div>
              <div className="text-sm text-blue-800">
                {prediction.recommendation}
              </div>
            </div>
          </div>
        )}

        {!location && (
          <div className="text-center py-4 text-sm text-muted-foreground">
            Select a location to predict traffic
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function TrafficIndicator({ 
  congestion, 
  confidence 
}: { 
  congestion: 'Low' | 'Medium' | 'High'; 
  confidence: number;
}) {
  const colors = {
    Low: 'bg-green-500',
    Medium: 'bg-yellow-500',
    High: 'bg-red-500'
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`w-3 h-3 rounded-full ${colors[congestion]}`} />
      <span className="font-medium text-sm">{congestion}</span>
      <span className="text-xs text-muted-foreground">
        ({(confidence * 100).toFixed(0)}%)
      </span>
    </div>
  );
}
