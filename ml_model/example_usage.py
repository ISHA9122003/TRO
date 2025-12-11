"""
Example Usage of Traffic Congestion Predictor
Demonstrates how to use the ML model for predictions
"""

import os
from traffic_predictor import TrafficCongestionPredictor
from data_processor import TrafficDataProcessor


def example_single_prediction():
    """Example: Single prediction"""
    print("\n" + "=" * 70)
    print("EXAMPLE 1: Single Prediction")
    print("=" * 70 + "\n")
    
    # Load trained model
    model_path = os.path.join('models', 'traffic_model.pkl')
    
    if not os.path.exists(model_path):
        print("ERROR: Model not found. Please train the model first:")
        print("  python train_model.py")
        return
    
    predictor = TrafficCongestionPredictor(model_path)
    
    # Make prediction
    result = predictor.predict(
        date='2024-01-15',
        time='09:30',
        location='koramangala'
    )
    
    print("Prediction Request:")
    print(f"  Date: {result['date']}")
    print(f"  Time: {result['time']}")
    print(f"  Location: {result['location']}")
    
    print("\nPrediction Result:")
    print(f"  Congestion Level: {result['predicted_congestion']}")
    print(f"  Confidence: {result['confidence']:.2%}")
    print(f"  Traffic Factor: {result['traffic_factor']}x")
    
    print("\nProbabilities:")
    for level, prob in result['probabilities'].items():
        print(f"  {level}: {prob:.2%}")
    
    print(f"\nRecommendation:")
    print(f"  {result['recommendation']}")


def example_batch_prediction():
    """Example: Batch predictions"""
    print("\n" + "=" * 70)
    print("EXAMPLE 2: Batch Predictions")
    print("=" * 70 + "\n")
    
    model_path = os.path.join('models', 'traffic_model.pkl')
    
    if not os.path.exists(model_path):
        print("ERROR: Model not found. Please train the model first.")
        return
    
    predictor = TrafficCongestionPredictor(model_path)
    
    # Batch prediction data
    predictions_data = [
        {'date': '2024-01-15', 'time': '08:00', 'location': 'mg_road'},
        {'date': '2024-01-15', 'time': '09:30', 'location': 'koramangala'},
        {'date': '2024-01-15', 'time': '17:30', 'location': 'whitefield'},
        {'date': '2024-01-15', 'time': '12:00', 'location': 'electronic_city'},
    ]
    
    results = predictor.predict_batch(predictions_data)
    
    print("Batch Prediction Results:\n")
    for i, result in enumerate(results, 1):
        if 'error' in result:
            print(f"{i}. ERROR: {result['error']}")
        else:
            print(f"{i}. {result['location']} at {result['time']}")
            print(f"   Congestion: {result['predicted_congestion']} (confidence: {result['confidence']:.2%})")
            print(f"   Traffic Factor: {result['traffic_factor']}x")
            print()


def example_route_optimization():
    """Example: Route optimization with traffic prediction"""
    print("\n" + "=" * 70)
    print("EXAMPLE 3: Route Optimization with Traffic Prediction")
    print("=" * 70 + "\n")
    
    model_path = os.path.join('models', 'traffic_model.pkl')
    
    if not os.path.exists(model_path):
        print("ERROR: Model not found. Please train the model first.")
        return
    
    predictor = TrafficCongestionPredictor(model_path)
    
    # Define route waypoints
    route = [
        {'location': 'mg_road', 'time': '08:00'},
        {'location': 'koramangala', 'time': '08:20'},
        {'location': 'silk_board', 'time': '08:35'},
        {'location': 'electronic_city', 'time': '09:00'},
    ]
    
    date = '2024-01-15'
    
    print(f"Route Date: {date}")
    print(f"Route: {' → '.join([w['location'] for w in route])}\n")
    
    total_traffic_factor = 0
    high_traffic_segments = []
    
    for waypoint in route:
        result = predictor.predict(date, waypoint['time'], waypoint['location'])
        total_traffic_factor += result['traffic_factor']
        
        print(f"📍 {result['location']} at {result['time']}")
        print(f"   Congestion: {result['predicted_congestion']}")
        print(f"   Traffic Factor: {result['traffic_factor']}x")
        print(f"   Confidence: {result['confidence']:.2%}")
        
        if result['predicted_congestion'] == 'High':
            high_traffic_segments.append(result['location'])
        
        print()
    
    avg_traffic_factor = total_traffic_factor / len(route)
    
    print("=" * 70)
    print("Route Summary:")
    print(f"  Total Traffic Factor: {total_traffic_factor:.2f}x")
    print(f"  Average Traffic Factor: {avg_traffic_factor:.2f}x")
    
    if high_traffic_segments:
        print(f"\n⚠️  High Traffic Expected at: {', '.join(high_traffic_segments)}")
        print("   Recommendation: Consider alternative routes or departure times")
    else:
        print("\n✓ Route looks good with manageable traffic levels")


def example_time_comparison():
    """Example: Compare traffic at different times"""
    print("\n" + "=" * 70)
    print("EXAMPLE 4: Traffic Comparison at Different Times")
    print("=" * 70 + "\n")
    
    model_path = os.path.join('models', 'traffic_model.pkl')
    
    if not os.path.exists(model_path):
        print("ERROR: Model not found. Please train the model first.")
        return
    
    predictor = TrafficCongestionPredictor(model_path)
    
    location = 'koramangala'
    date = '2024-01-15'
    times = ['07:00', '09:00', '12:00', '17:00', '19:00', '21:00']
    
    print(f"Location: {location}")
    print(f"Date: {date}\n")
    print("Time    | Congestion | Traffic Factor | Confidence")
    print("-" * 60)
    
    for time in times:
        result = predictor.predict(date, time, location)
        print(f"{time:7s} | {result['predicted_congestion']:10s} | "
              f"{result['traffic_factor']:14.1f}x | {result['confidence']:10.2%}")


def example_model_info():
    """Example: Get model information"""
    print("\n" + "=" * 70)
    print("EXAMPLE 5: Model Information")
    print("=" * 70 + "\n")
    
    model_path = os.path.join('models', 'traffic_model.pkl')
    
    if not os.path.exists(model_path):
        print("ERROR: Model not found. Please train the model first.")
        return
    
    predictor = TrafficCongestionPredictor(model_path)
    info = predictor.get_model_info()
    
    print(f"Model Status: {info['status']}")
    print(f"Model Type: {info['model_type']}")
    print(f"Number of Trees: {info['n_estimators']}")
    print(f"Max Depth: {info['max_depth']}")
    
    if 'training_metrics' in info:
        metrics = info['training_metrics']
        print(f"\nTraining Metrics:")
        print(f"  Training Accuracy: {metrics['train_accuracy']:.4f}")
        print(f"  Test Accuracy: {metrics['test_accuracy']:.4f}")
        print(f"  Total Samples: {metrics['n_samples']}")
    
    print(f"\nTop 5 Important Features:")
    if info['feature_importance']:
        sorted_features = sorted(info['feature_importance'].items(), 
                                key=lambda x: x[1], reverse=True)[:5]
        for feature, importance in sorted_features:
            print(f"  {feature}: {importance:.4f}")
    
    print(f"\nValid Locations ({len(info['valid_locations'])}):")
    print(f"  {', '.join(info['valid_locations'])}")


def main():
    """Run all examples"""
    print("\n" + "=" * 70)
    print("TRAFFIC CONGESTION PREDICTOR - EXAMPLE USAGE")
    print("=" * 70)
    
    # Check if model exists
    model_path = os.path.join('models', 'traffic_model.pkl')
    if not os.path.exists(model_path):
        print("\n⚠️  Model not found!")
        print("\nPlease train the model first:")
        print("  cd ml_model")
        print("  python train_model.py")
        print("\nThen run this example again:")
        print("  python example_usage.py")
        return
    
    # Run examples
    example_single_prediction()
    example_batch_prediction()
    example_route_optimization()
    example_time_comparison()
    example_model_info()
    
    print("\n" + "=" * 70)
    print("ALL EXAMPLES COMPLETED")
    print("=" * 70 + "\n")


if __name__ == "__main__":
    main()
