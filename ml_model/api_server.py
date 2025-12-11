"""
Flask API Server for Traffic Congestion Prediction
Provides REST API endpoints for integration with the route optimizer
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from traffic_predictor import TrafficCongestionPredictor
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

# Initialize predictor with trained model
MODEL_PATH = os.path.join('models', 'traffic_model.pkl')
predictor = None

def load_model():
    """Load the trained model on startup."""
    global predictor
    if os.path.exists(MODEL_PATH):
        predictor = TrafficCongestionPredictor(MODEL_PATH)
        print(f"Model loaded successfully from {MODEL_PATH}")
    else:
        print(f"WARNING: Model not found at {MODEL_PATH}")
        print("Please train the model first using train_model.py")


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'model_loaded': predictor is not None and predictor.is_trained,
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Predict traffic congestion for a single location/time.
    
    Request body:
    {
        "date": "2024-01-15",
        "time": "09:30",
        "location": "koramangala"
    }
    
    Response:
    {
        "date": "2024-01-15",
        "time": "09:30",
        "location": "koramangala",
        "predicted_congestion": "Medium",
        "confidence": 0.85,
        "probabilities": {
            "Low": 0.10,
            "Medium": 0.85,
            "High": 0.05
        },
        "traffic_factor": 1.3,
        "recommendation": "Moderate traffic expected..."
    }
    """
    if not predictor or not predictor.is_trained:
        return jsonify({
            'error': 'Model not loaded. Please train the model first.'
        }), 503
    
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['date', 'time', 'location']
        missing_fields = [field for field in required_fields if field not in data]
        if missing_fields:
            return jsonify({
                'error': f'Missing required fields: {missing_fields}'
            }), 400
        
        # Make prediction
        result = predictor.predict(
            date=data['date'],
            time=data['time'],
            location=data['location']
        )
        
        return jsonify(result)
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Prediction failed: {str(e)}'}), 500


@app.route('/api/predict/batch', methods=['POST'])
def predict_batch():
    """
    Predict traffic congestion for multiple locations/times.
    
    Request body:
    {
        "predictions": [
            {"date": "2024-01-15", "time": "09:30", "location": "koramangala"},
            {"date": "2024-01-15", "time": "17:30", "location": "whitefield"}
        ]
    }
    
    Response:
    {
        "results": [
            {...prediction result 1...},
            {...prediction result 2...}
        ]
    }
    """
    if not predictor or not predictor.is_trained:
        return jsonify({
            'error': 'Model not loaded. Please train the model first.'
        }), 503
    
    try:
        data = request.get_json()
        
        if 'predictions' not in data or not isinstance(data['predictions'], list):
            return jsonify({
                'error': 'Request must contain "predictions" array'
            }), 400
        
        # Make batch predictions
        results = predictor.predict_batch(data['predictions'])
        
        return jsonify({'results': results})
        
    except Exception as e:
        return jsonify({'error': f'Batch prediction failed: {str(e)}'}), 500


@app.route('/api/locations', methods=['GET'])
def get_locations():
    """
    Get list of valid locations.
    
    Response:
    {
        "locations": ["mg_road", "koramangala", ...]
    }
    """
    if not predictor:
        return jsonify({
            'error': 'Model not loaded'
        }), 503
    
    return jsonify({
        'locations': predictor.processor.get_location_names()
    })


@app.route('/api/model/info', methods=['GET'])
def get_model_info():
    """
    Get information about the loaded model.
    
    Response:
    {
        "status": "Trained",
        "model_type": "Random Forest Classifier",
        "training_metrics": {...},
        "feature_importance": {...}
    }
    """
    if not predictor:
        return jsonify({
            'error': 'Model not loaded'
        }), 503
    
    return jsonify(predictor.get_model_info())


@app.route('/api/route/optimize', methods=['POST'])
def optimize_route():
    """
    Optimize route considering predicted traffic congestion.
    
    Request body:
    {
        "waypoints": [
            {"location": "mg_road", "arrival_time": "09:00"},
            {"location": "koramangala", "arrival_time": "09:30"},
            {"location": "whitefield", "arrival_time": "10:00"}
        ],
        "date": "2024-01-15"
    }
    
    Response:
    {
        "optimized_route": [...],
        "total_traffic_factor": 3.8,
        "recommendations": [...]
    }
    """
    if not predictor or not predictor.is_trained:
        return jsonify({
            'error': 'Model not loaded. Please train the model first.'
        }), 503
    
    try:
        data = request.get_json()
        
        if 'waypoints' not in data or 'date' not in data:
            return jsonify({
                'error': 'Request must contain "waypoints" and "date"'
            }), 400
        
        waypoints = data['waypoints']
        date = data['date']
        
        # Predict traffic for each waypoint
        predictions = []
        total_traffic_factor = 0
        
        for waypoint in waypoints:
            result = predictor.predict(
                date=date,
                time=waypoint['arrival_time'],
                location=waypoint['location']
            )
            predictions.append(result)
            total_traffic_factor += result['traffic_factor']
        
        # Generate recommendations
        recommendations = []
        for pred in predictions:
            if pred['predicted_congestion'] == 'High':
                recommendations.append(
                    f"High traffic expected at {pred['location']} around {pred['time']}. "
                    f"Consider alternative route or time."
                )
        
        return jsonify({
            'optimized_route': predictions,
            'total_traffic_factor': total_traffic_factor,
            'average_traffic_factor': total_traffic_factor / len(waypoints),
            'recommendations': recommendations
        })
        
    except Exception as e:
        return jsonify({'error': f'Route optimization failed: {str(e)}'}), 500


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors."""
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors."""
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    print("\n" + "=" * 70)
    print("TRAFFIC CONGESTION PREDICTION API SERVER")
    print("=" * 70 + "\n")
    
    # Load model on startup
    load_model()
    
    if predictor and predictor.is_trained:
        print("\nAPI Endpoints:")
        print("  GET  /health                  - Health check")
        print("  POST /api/predict             - Single prediction")
        print("  POST /api/predict/batch       - Batch predictions")
        print("  GET  /api/locations           - Get valid locations")
        print("  GET  /api/model/info          - Get model information")
        print("  POST /api/route/optimize      - Optimize route with traffic")
        print("\n" + "=" * 70)
        print("Starting server on http://localhost:5000")
        print("=" * 70 + "\n")
        
        app.run(host='0.0.0.0', port=5000, debug=True)
    else:
        print("\nERROR: Model not loaded!")
        print("Please train the model first:")
        print("  python train_model.py")
        print("\nThen start the API server:")
        print("  python api_server.py")
