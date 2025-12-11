"""
Data Processor for Traffic Congestion Prediction
Handles data preprocessing, feature engineering, and data validation
"""

import pandas as pd
import numpy as np
from datetime import datetime
from typing import Dict, List, Tuple, Optional
import warnings
warnings.filterwarnings('ignore')


class TrafficDataProcessor:
    """
    Processes traffic data for machine learning model training and prediction.
    Handles feature engineering, encoding, and data validation.
    """
    
    def __init__(self):
        """Initialize the data processor with location mappings."""
        # Bengaluru locations mapping (matching the route optimizer)
        self.location_mapping = {
            'mg_road': 0,
            'koramangala': 1,
            'whitefield': 2,
            'electronic_city': 3,
            'hebbal': 4,
            'jp_nagar': 5,
            'indira_nagar': 6,
            'marathahalli': 7,
            'btm_layout': 8,
            'jayanagar': 9,
            'silk_board': 10,
            'banashankari': 11,
            'cunningham_road': 12,
            'malleswaram': 13,
            'rajajinagar': 14
        }
        
        # Reverse mapping for decoding
        self.location_reverse_mapping = {v: k for k, v in self.location_mapping.items()}
        
        # Congestion level mapping
        self.congestion_mapping = {
            'Low': 0,
            'Medium': 1,
            'High': 2
        }
        
        self.congestion_reverse_mapping = {v: k for k, v in self.congestion_mapping.items()}
    
    def extract_time_features(self, timestamp: datetime) -> Dict[str, int]:
        """
        Extract time-based features from a timestamp.
        
        Args:
            timestamp: datetime object
            
        Returns:
            Dictionary containing extracted features
        """
        return {
            'hour': timestamp.hour,
            'day_of_week': timestamp.weekday(),  # 0=Monday, 6=Sunday
            'day': timestamp.day,
            'month': timestamp.month,
            'is_weekend': 1 if timestamp.weekday() >= 5 else 0,
            'is_rush_hour': 1 if (7 <= timestamp.hour <= 10) or (17 <= timestamp.hour <= 20) else 0,
            'is_peak_morning': 1 if 7 <= timestamp.hour <= 10 else 0,
            'is_peak_evening': 1 if 17 <= timestamp.hour <= 20 else 0,
            'is_night': 1 if timestamp.hour >= 22 or timestamp.hour <= 5 else 0
        }
    
    def encode_location(self, location: str) -> int:
        """
        Encode location string to numeric value.
        
        Args:
            location: Location identifier string
            
        Returns:
            Encoded location value
        """
        location_lower = location.lower().replace(' ', '_')
        if location_lower not in self.location_mapping:
            raise ValueError(f"Unknown location: {location}. Valid locations: {list(self.location_mapping.keys())}")
        return self.location_mapping[location_lower]
    
    def decode_location(self, location_code: int) -> str:
        """
        Decode numeric location value to string.
        
        Args:
            location_code: Encoded location value
            
        Returns:
            Location identifier string
        """
        if location_code not in self.location_reverse_mapping:
            raise ValueError(f"Unknown location code: {location_code}")
        return self.location_reverse_mapping[location_code]
    
    def encode_congestion(self, congestion_level: str) -> int:
        """
        Encode congestion level to numeric value.
        
        Args:
            congestion_level: Congestion level string (Low/Medium/High)
            
        Returns:
            Encoded congestion value
        """
        if congestion_level not in self.congestion_mapping:
            raise ValueError(f"Unknown congestion level: {congestion_level}")
        return self.congestion_mapping[congestion_level]
    
    def decode_congestion(self, congestion_code: int) -> str:
        """
        Decode numeric congestion value to string.
        
        Args:
            congestion_code: Encoded congestion value
            
        Returns:
            Congestion level string
        """
        if congestion_code not in self.congestion_reverse_mapping:
            raise ValueError(f"Unknown congestion code: {congestion_code}")
        return self.congestion_reverse_mapping[congestion_code]
    
    def prepare_features(self, date: str, time: str, location: str) -> np.ndarray:
        """
        Prepare features for prediction from date, time, and location.
        
        Args:
            date: Date string in format 'YYYY-MM-DD'
            time: Time string in format 'HH:MM' or 'HH:MM:SS'
            location: Location identifier
            
        Returns:
            Feature array ready for model prediction
        """
        # Parse datetime
        datetime_str = f"{date} {time}"
        try:
            dt = pd.to_datetime(datetime_str)
        except Exception as e:
            raise ValueError(f"Invalid date/time format: {e}")
        
        # Extract time features
        time_features = self.extract_time_features(dt)
        
        # Encode location
        location_encoded = self.encode_location(location)
        
        # Create feature array in the correct order
        features = np.array([
            time_features['hour'],
            time_features['day_of_week'],
            time_features['day'],
            time_features['month'],
            time_features['is_weekend'],
            time_features['is_rush_hour'],
            time_features['is_peak_morning'],
            time_features['is_peak_evening'],
            time_features['is_night'],
            location_encoded
        ]).reshape(1, -1)
        
        return features
    
    def process_training_data(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        """
        Process raw training data into features and labels.
        
        Args:
            df: DataFrame with columns: date, time, location, congestion_level
            
        Returns:
            Tuple of (features, labels) as numpy arrays
        """
        features_list = []
        labels_list = []
        
        for _, row in df.iterrows():
            try:
                # Prepare features
                features = self.prepare_features(
                    row['date'],
                    row['time'],
                    row['location']
                )
                
                # Encode label
                label = self.encode_congestion(row['congestion_level'])
                
                features_list.append(features[0])
                labels_list.append(label)
                
            except Exception as e:
                print(f"Warning: Skipping row due to error: {e}")
                continue
        
        return np.array(features_list), np.array(labels_list)
    
    def validate_data(self, df: pd.DataFrame) -> bool:
        """
        Validate that the dataframe has required columns and valid data.
        
        Args:
            df: DataFrame to validate
            
        Returns:
            True if valid, raises ValueError otherwise
        """
        required_columns = ['date', 'time', 'location', 'congestion_level']
        
        # Check required columns
        missing_columns = set(required_columns) - set(df.columns)
        if missing_columns:
            raise ValueError(f"Missing required columns: {missing_columns}")
        
        # Check for null values
        null_counts = df[required_columns].isnull().sum()
        if null_counts.any():
            raise ValueError(f"Null values found in columns: {null_counts[null_counts > 0].to_dict()}")
        
        # Validate congestion levels
        valid_congestion = set(self.congestion_mapping.keys())
        invalid_congestion = set(df['congestion_level'].unique()) - valid_congestion
        if invalid_congestion:
            raise ValueError(f"Invalid congestion levels found: {invalid_congestion}")
        
        return True
    
    def get_feature_names(self) -> List[str]:
        """
        Get the list of feature names in order.
        
        Returns:
            List of feature names
        """
        return [
            'hour',
            'day_of_week',
            'day',
            'month',
            'is_weekend',
            'is_rush_hour',
            'is_peak_morning',
            'is_peak_evening',
            'is_night',
            'location_encoded'
        ]
    
    def get_location_names(self) -> List[str]:
        """
        Get list of valid location names.
        
        Returns:
            List of location identifiers
        """
        return list(self.location_mapping.keys())


if __name__ == "__main__":
    # Example usage
    processor = TrafficDataProcessor()
    
    print("Traffic Data Processor - Example Usage\n")
    print("=" * 50)
    
    # Example 1: Extract time features
    print("\n1. Extract Time Features:")
    dt = datetime(2024, 1, 15, 9, 30)
    features = processor.extract_time_features(dt)
    print(f"Timestamp: {dt}")
    print(f"Features: {features}")
    
    # Example 2: Encode/Decode location
    print("\n2. Location Encoding:")
    location = "koramangala"
    encoded = processor.encode_location(location)
    decoded = processor.decode_location(encoded)
    print(f"Original: {location}")
    print(f"Encoded: {encoded}")
    print(f"Decoded: {decoded}")
    
    # Example 3: Prepare features for prediction
    print("\n3. Prepare Features for Prediction:")
    features = processor.prepare_features("2024-01-15", "09:30", "koramangala")
    print(f"Feature array shape: {features.shape}")
    print(f"Features: {features}")
    print(f"Feature names: {processor.get_feature_names()}")
    
    print("\n" + "=" * 50)
    print("Valid locations:", processor.get_location_names())
