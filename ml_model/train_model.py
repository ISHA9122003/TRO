"""
Training Script for Traffic Congestion Predictor
Trains the model on Bengaluru traffic data and saves it for later use
"""

import os
import sys
from traffic_predictor import TrafficCongestionPredictor


def main():
    """
    Main training function.
    Trains the model and saves it to the models directory.
    """
    print("\n" + "=" * 70)
    print("BENGALURU TRAFFIC CONGESTION PREDICTOR - MODEL TRAINING")
    print("=" * 70 + "\n")
    
    # Paths
    data_path = os.path.join('sample_data', 'bengaluru_traffic_data.csv')
    model_save_path = os.path.join('models', 'traffic_model.pkl')
    
    # Check if data file exists
    if not os.path.exists(data_path):
        print(f"ERROR: Training data not found at {data_path}")
        print("Please ensure the sample data file exists.")
        sys.exit(1)
    
    # Create models directory if it doesn't exist
    os.makedirs('models', exist_ok=True)
    
    # Initialize predictor
    print("Initializing Traffic Congestion Predictor...\n")
    predictor = TrafficCongestionPredictor()
    
    # Train model
    try:
        metrics = predictor.train(
            data_path=data_path,
            test_size=0.2,
            random_state=42,
            n_estimators=100,
            max_depth=10,
            min_samples_split=5,
            min_samples_leaf=2
        )
        
        # Save model
        print(f"\nSaving model to: {model_save_path}")
        predictor.save_model(model_save_path)
        
        # Display summary
        print("\n" + "=" * 70)
        print("TRAINING SUMMARY")
        print("=" * 70)
        print(f"Model Type: Random Forest Classifier")
        print(f"Training Accuracy: {metrics['train_accuracy']:.4f}")
        print(f"Test Accuracy: {metrics['test_accuracy']:.4f}")
        print(f"Total Samples: {metrics['n_samples']}")
        print(f"Number of Features: {metrics['n_features']}")
        print(f"\nClass Distribution:")
        for level, count in metrics['class_distribution'].items():
            print(f"  {level}: {count}")
        
        print("\n" + "=" * 70)
        print("MODEL TRAINING COMPLETED SUCCESSFULLY!")
        print("=" * 70)
        print(f"\nModel saved at: {model_save_path}")
        print("\nYou can now use this model for predictions:")
        print("  from traffic_predictor import TrafficCongestionPredictor")
        print(f"  predictor = TrafficCongestionPredictor('{model_save_path}')")
        print("  result = predictor.predict('2024-01-15', '09:30', 'koramangala')")
        print("  print(result)")
        print("\n")
        
    except Exception as e:
        print(f"\nERROR during training: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
