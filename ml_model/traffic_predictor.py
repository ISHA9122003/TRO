"""
Traffic Congestion Predictor
Main ML model class for predicting traffic congestion levels in Bengaluru
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import joblib
import os
from typing import Dict, Tuple, Optional
from datetime import datetime
import warnings
warnings.filterwarnings('ignore')

from data_processor import TrafficDataProcessor


class TrafficCongestionPredictor:
    """
    Machine Learning model for predicting traffic congestion levels.
    Uses Random Forest Classifier for multi-class classification.
    """
    
    def __init__(self, model_path: Optional[str] = None):
        """
        Initialize the traffic predictor.
        
        Args:
            model_path: Path to saved model file (optional)
        """
        self.model = None
        self.processor = TrafficDataProcessor()
        self.is_trained = False
        self.feature_importance = None
        self.training_metrics = {}
        
        if model_path and os.path.exists(model_path):
            self.load_model(model_path)
    
    def train(self, 
              data_path: str, 
              test_size: float = 0.2,
              random_state: int = 42,
              n_estimators: int = 100,
              max_depth: Optional[int] = 10,
              min_samples_split: int = 5,
              min_samples_leaf: int = 2) -> Dict:
        """
        Train the Random Forest model on traffic data.
        
        Args:
            data_path: Path to CSV file with training data
            test_size: Proportion of data for testing (0.0 to 1.0)
            random_state: Random seed for reproducibility
            n_estimators: Number of trees in the forest
            max_depth: Maximum depth of trees
            min_samples_split: Minimum samples required to split a node
            min_samples_leaf: Minimum samples required at leaf node
            
        Returns:
            Dictionary containing training metrics
        """
        print("=" * 60)
        print("TRAFFIC CONGESTION PREDICTOR - TRAINING")
        print("=" * 60)
        
        # Load data
        print(f"\n1. Loading data from: {data_path}")
        df = pd.read_csv(data_path)
        print(f"   Dataset shape: {df.shape}")
        print(f"   Columns: {list(df.columns)}")
        
        # Validate data
        print("\n2. Validating data...")
        self.processor.validate_data(df)
        print("   ✓ Data validation passed")
        
        # Process data
        print("\n3. Processing features...")
        X, y = self.processor.process_training_data(df)
        print(f"   Features shape: {X.shape}")
        print(f"   Labels shape: {y.shape}")
        print(f"   Feature names: {self.processor.get_feature_names()}")
        
        # Check class distribution
        unique, counts = np.unique(y, return_counts=True)
        print("\n4. Class distribution:")
        for label, count in zip(unique, counts):
            congestion_level = self.processor.decode_congestion(label)
            percentage = (count / len(y)) * 100
            print(f"   {congestion_level}: {count} ({percentage:.1f}%)")
        
        # Split data
        print(f"\n5. Splitting data (test_size={test_size})...")
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, stratify=y
        )
        print(f"   Training set: {X_train.shape[0]} samples")
        print(f"   Test set: {X_test.shape[0]} samples")
        
        # Train model
        print(f"\n6. Training Random Forest Classifier...")
        print(f"   Parameters:")
        print(f"   - n_estimators: {n_estimators}")
        print(f"   - max_depth: {max_depth}")
        print(f"   - min_samples_split: {min_samples_split}")
        print(f"   - min_samples_leaf: {min_samples_leaf}")
        
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            min_samples_split=min_samples_split,
            min_samples_leaf=min_samples_leaf,
            random_state=random_state,
            n_jobs=-1,
            class_weight='balanced'  # Handle class imbalance
        )
        
        self.model.fit(X_train, y_train)
        print("   ✓ Model training completed")
        
        # Evaluate model
        print("\n7. Evaluating model performance...")
        y_pred_train = self.model.predict(X_train)
        y_pred_test = self.model.predict(X_test)
        
        train_accuracy = accuracy_score(y_train, y_pred_train)
        test_accuracy = accuracy_score(y_test, y_pred_test)
        
        print(f"   Training Accuracy: {train_accuracy:.4f}")
        print(f"   Test Accuracy: {test_accuracy:.4f}")
        
        # Feature importance
        self.feature_importance = dict(zip(
            self.processor.get_feature_names(),
            self.model.feature_importances_
        ))
        
        print("\n8. Feature Importance:")
        sorted_features = sorted(self.feature_importance.items(), key=lambda x: x[1], reverse=True)
        for feature, importance in sorted_features:
            print(f"   {feature}: {importance:.4f}")
        
        # Classification report
        print("\n9. Classification Report (Test Set):")
        target_names = ['Low', 'Medium', 'High']
        print(classification_report(y_test, y_pred_test, target_names=target_names))
        
        # Confusion matrix
        print("10. Confusion Matrix (Test Set):")
        cm = confusion_matrix(y_test, y_pred_test)
        print("    Predicted:  Low  Med  High")
        for i, row in enumerate(cm):
            print(f"    {target_names[i]:8s}: {row[0]:4d} {row[1]:4d} {row[2]:4d}")
        
        # Store metrics
        self.training_metrics = {
            'train_accuracy': train_accuracy,
            'test_accuracy': test_accuracy,
            'n_samples': len(X),
            'n_features': X.shape[1],
            'class_distribution': dict(zip([self.processor.decode_congestion(i) for i in unique], counts.tolist())),
            'feature_importance': self.feature_importance,
            'confusion_matrix': cm.tolist(),
            'classification_report': classification_report(y_test, y_pred_test, target_names=target_names, output_dict=True)
        }
        
        self.is_trained = True
        
        print("\n" + "=" * 60)
        print("TRAINING COMPLETED SUCCESSFULLY")
        print("=" * 60)
        
        return self.training_metrics
    
    def predict(self, date: str, time: str, location: str) -> Dict:
        """
        Predict traffic congestion for given date, time, and location.
        
        Args:
            date: Date string in format 'YYYY-MM-DD'
            time: Time string in format 'HH:MM' or 'HH:MM:SS'
            location: Location identifier (e.g., 'koramangala', 'mg_road')
            
        Returns:
            Dictionary containing prediction results
        """
        if not self.is_trained:
            raise ValueError("Model is not trained. Please train the model first or load a trained model.")
        
        # Prepare features
        features = self.processor.prepare_features(date, time, location)
        
        # Make prediction
        prediction = self.model.predict(features)[0]
        probabilities = self.model.predict_proba(features)[0]
        
        # Decode prediction
        congestion_level = self.processor.decode_congestion(prediction)
        
        # Create result dictionary
        result = {
            'date': date,
            'time': time,
            'location': location,
            'predicted_congestion': congestion_level,
            'confidence': float(probabilities[prediction]),
            'probabilities': {
                'Low': float(probabilities[0]),
                'Medium': float(probabilities[1]),
                'High': float(probabilities[2])
            },
            'traffic_factor': self._congestion_to_traffic_factor(congestion_level),
            'recommendation': self._get_recommendation(congestion_level, time)
        }
        
        return result
    
    def predict_batch(self, predictions_data: list) -> list:
        """
        Predict traffic congestion for multiple date/time/location combinations.
        
        Args:
            predictions_data: List of dictionaries with 'date', 'time', 'location' keys
            
        Returns:
            List of prediction result dictionaries
        """
        results = []
        for data in predictions_data:
            try:
                result = self.predict(data['date'], data['time'], data['location'])
                results.append(result)
            except Exception as e:
                results.append({
                    'error': str(e),
                    'date': data.get('date'),
                    'time': data.get('time'),
                    'location': data.get('location')
                })
        return results
    
    def _congestion_to_traffic_factor(self, congestion_level: str) -> float:
        """
        Convert congestion level to traffic factor for route optimization.
        
        Args:
            congestion_level: Congestion level string
            
        Returns:
            Traffic factor multiplier
        """
        factors = {
            'Low': 1.0,
            'Medium': 1.3,
            'High': 1.6
        }
        return factors.get(congestion_level, 1.0)
    
    def _get_recommendation(self, congestion_level: str, time: str) -> str:
        """
        Get travel recommendation based on congestion level.
        
        Args:
            congestion_level: Predicted congestion level
            time: Time string
            
        Returns:
            Recommendation string
        """
        recommendations = {
            'Low': "Good time to travel. Expect smooth traffic flow.",
            'Medium': "Moderate traffic expected. Plan for some delays.",
            'High': "Heavy traffic expected. Consider alternative routes or times."
        }
        return recommendations.get(congestion_level, "No recommendation available.")
    
    def save_model(self, filepath: str):
        """
        Save the trained model to disk.
        
        Args:
            filepath: Path where model should be saved
        """
        if not self.is_trained:
            raise ValueError("Cannot save untrained model.")
        
        model_data = {
            'model': self.model,
            'feature_importance': self.feature_importance,
            'training_metrics': self.training_metrics,
            'is_trained': self.is_trained
        }
        
        joblib.dump(model_data, filepath)
        print(f"Model saved to: {filepath}")
    
    def load_model(self, filepath: str):
        """
        Load a trained model from disk.
        
        Args:
            filepath: Path to saved model file
        """
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Model file not found: {filepath}")
        
        model_data = joblib.load(filepath)
        
        self.model = model_data['model']
        self.feature_importance = model_data.get('feature_importance')
        self.training_metrics = model_data.get('training_metrics', {})
        self.is_trained = model_data.get('is_trained', True)
        
        print(f"Model loaded from: {filepath}")
        if self.training_metrics:
            print(f"Model accuracy: {self.training_metrics.get('test_accuracy', 'N/A'):.4f}")
    
    def get_model_info(self) -> Dict:
        """
        Get information about the trained model.
        
        Returns:
            Dictionary containing model information
        """
        if not self.is_trained:
            return {'status': 'Model not trained'}
        
        return {
            'status': 'Trained',
            'model_type': 'Random Forest Classifier',
            'n_estimators': self.model.n_estimators,
            'max_depth': self.model.max_depth,
            'training_metrics': self.training_metrics,
            'feature_importance': self.feature_importance,
            'valid_locations': self.processor.get_location_names()
        }


if __name__ == "__main__":
    # Example usage
    print("\nTraffic Congestion Predictor - Example Usage\n")
    
    # Initialize predictor
    predictor = TrafficCongestionPredictor()
    
    # Example prediction (requires trained model)
    print("To use this predictor:")
    print("1. Train the model using train_model.py")
    print("2. Load the trained model")
    print("3. Make predictions")
    print("\nExample:")
    print("  predictor = TrafficCongestionPredictor('models/traffic_model.pkl')")
    print("  result = predictor.predict('2024-01-15', '09:30', 'koramangala')")
    print("  print(result)")
