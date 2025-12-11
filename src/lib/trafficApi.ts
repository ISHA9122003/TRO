// Traffic Prediction ML API Client
// Provides TypeScript interface to the Python ML model API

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
const API_TIMEOUT = parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '10000', 10);

/**
 * Custom error class for API errors
 */
export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public isNetworkError: boolean = false
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * Fetch with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = API_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new APIError(
          `Request timeout after ${timeout}ms. The ML API server may be slow or unresponsive.`,
          0,
          true
        );
      }
      
      // Network errors (server not running, CORS, etc.)
      if (error.message.includes('fetch') || error.message.includes('NetworkError')) {
        throw new APIError(
          'Cannot connect to ML API server. Please ensure:\n' +
          '1. The ML API server is running (python api_server.py)\n' +
          '2. The server is accessible at ' + API_BASE_URL + '\n' +
          '3. No firewall is blocking the connection',
          0,
          true
        );
      }
    }
    
    throw error;
  }
}

/**
 * Parse JSON response with error handling
 */
async function parseJSONResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  
  if (!contentType || !contentType.includes('application/json')) {
    const text = await response.text();
    throw new APIError(
      `Expected JSON response but got ${contentType}. Response: ${text.substring(0, 200)}`,
      response.status
    );
  }
  
  try {
    return await response.json();
  } catch (error) {
    throw new APIError(
      'Failed to parse JSON response from server',
      response.status
    );
  }
}

export class TrafficAPI {
  /**
   * Predict traffic congestion for a single location/time
   */
  static async predict(
    date: string,
    time: string,
    location: string
  ): Promise<TrafficPrediction> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ date, time, location }),
      });

      if (!response.ok) {
        const error = await parseJSONResponse<{ error: string }>(response);
        throw new APIError(
          error.error || `Prediction failed with status ${response.status}`,
          response.status
        );
      }

      return parseJSONResponse<TrafficPrediction>(response);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      // Wrap unexpected errors
      throw new APIError(
        `Unexpected error during prediction: ${error instanceof Error ? error.message : String(error)}`,
        0,
        true
      );
    }
  }

  /**
   * Predict traffic for multiple locations/times
   */
  static async predictBatch(
    predictions: BatchPredictionRequest['predictions']
  ): Promise<{ results: TrafficPrediction[] }> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/predict/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ predictions }),
      });

      if (!response.ok) {
        const error = await parseJSONResponse<{ error: string }>(response);
        throw new APIError(
          error.error || `Batch prediction failed with status ${response.status}`,
          response.status
        );
      }

      return parseJSONResponse<{ results: TrafficPrediction[] }>(response);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Unexpected error during batch prediction: ${error instanceof Error ? error.message : String(error)}`,
        0,
        true
      );
    }
  }

  /**
   * Get list of valid locations
   */
  static async getLocations(): Promise<{ locations: string[] }> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/locations`);
      
      if (!response.ok) {
        throw new APIError(
          `Failed to fetch locations with status ${response.status}`,
          response.status
        );
      }

      return parseJSONResponse<{ locations: string[] }>(response);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Unexpected error fetching locations: ${error instanceof Error ? error.message : String(error)}`,
        0,
        true
      );
    }
  }

  /**
   * Get model information
   */
  static async getModelInfo(): Promise<any> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/model/info`);
      
      if (!response.ok) {
        throw new APIError(
          `Failed to fetch model info with status ${response.status}`,
          response.status
        );
      }

      return parseJSONResponse<any>(response);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Unexpected error fetching model info: ${error instanceof Error ? error.message : String(error)}`,
        0,
        true
      );
    }
  }

  /**
   * Optimize route considering traffic predictions
   */
  static async optimizeRoute(
    waypoints: RouteOptimizationRequest['waypoints'],
    date: string
  ): Promise<any> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/route/optimize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ waypoints, date }),
      });

      if (!response.ok) {
        const error = await parseJSONResponse<{ error: string }>(response);
        throw new APIError(
          error.error || `Route optimization failed with status ${response.status}`,
          response.status
        );
      }

      return parseJSONResponse<any>(response);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Unexpected error during route optimization: ${error instanceof Error ? error.message : String(error)}`,
        0,
        true
      );
    }
  }

  /**
   * Check if API is healthy
   */
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/health`, {}, 5000);
      
      if (!response.ok) {
        return false;
      }
      
      const data = await parseJSONResponse<{ status: string; model_loaded: boolean }>(response);
      return data.status === 'healthy' && data.model_loaded;
    } catch (error) {
      console.warn('Health check failed:', error instanceof APIError ? error.message : error);
      return false;
    }
  }

  /**
   * Get detailed API status for debugging
   */
  static async getDetailedStatus(): Promise<{
    isHealthy: boolean;
    message: string;
    apiUrl: string;
  }> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/health`, {}, 5000);
      
      if (!response.ok) {
        return {
          isHealthy: false,
          message: `API returned status ${response.status}`,
          apiUrl: API_BASE_URL,
        };
      }
      
      const data = await parseJSONResponse<{ status: string; model_loaded: boolean }>(response);
      
      if (data.status !== 'healthy') {
        return {
          isHealthy: false,
          message: 'API is not healthy',
          apiUrl: API_BASE_URL,
        };
      }
      
      if (!data.model_loaded) {
        return {
          isHealthy: false,
          message: 'Model is not loaded. Please train the model first.',
          apiUrl: API_BASE_URL,
        };
      }
      
      return {
        isHealthy: true,
        message: 'API is healthy and model is loaded',
        apiUrl: API_BASE_URL,
      };
    } catch (error) {
      if (error instanceof APIError && error.isNetworkError) {
        return {
          isHealthy: false,
          message: error.message,
          apiUrl: API_BASE_URL,
        };
      }
      
      return {
        isHealthy: false,
        message: `Health check failed: ${error instanceof Error ? error.message : String(error)}`,
        apiUrl: API_BASE_URL,
      };
    }
  }
}

/**
 * Prediction cache for performance optimization
 */
const predictionCache = new Map<string, TrafficPrediction>();

/**
 * Get cached prediction or fetch new one
 */
export async function getCachedPrediction(
  date: string,
  time: string,
  location: string
): Promise<TrafficPrediction> {
  const key = `${date}_${time}_${location}`;
  
  if (predictionCache.has(key)) {
    return predictionCache.get(key)!;
  }
  
  const prediction = await TrafficAPI.predict(date, time, location);
  predictionCache.set(key, prediction);
  
  return prediction;
}

/**
 * Clear prediction cache
 */
export function clearPredictionCache(): void {
  predictionCache.clear();
}

/**
 * Safe prediction with fallback
 */
export async function safePredict(
  date: string,
  time: string,
  location: string
): Promise<TrafficPrediction> {
  try {
    return await TrafficAPI.predict(date, time, location);
  } catch (error) {
    const errorMessage = error instanceof APIError 
      ? error.message 
      : error instanceof Error 
        ? error.message 
        : 'Unknown error';
    
    console.warn('Traffic prediction failed, using default:', errorMessage);
    
    // Return fallback prediction
    return {
      date,
      time,
      location,
      predicted_congestion: 'Medium',
      traffic_factor: 1.3,
      confidence: 0.5,
      probabilities: {
        Low: 0.33,
        Medium: 0.34,
        High: 0.33
      },
      recommendation: `Using default traffic estimate (ML API unavailable: ${errorMessage.split('\n')[0]})`
    };
  }
}
