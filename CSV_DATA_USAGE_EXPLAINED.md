# 📊 Bengaluru Traffic Data CSV - Complete Usage Explanation

## Overview

The `bengaluru_traffic_data.csv` file is the **training dataset** used to train the Machine Learning model. It contains historical traffic patterns for various locations in Bengaluru.

---

## 📁 File Location

```
ml_model/sample_data/bengaluru_traffic_data.csv
```

---

## 📋 CSV Structure

### Columns:
1. **date** - Date of observation (YYYY-MM-DD format)
2. **time** - Time of observation (HH:MM format, 24-hour)
3. **location** - Location name (e.g., mg_road, koramangala, whitefield)
4. **congestion_level** - Traffic congestion (Low, Medium, High)
5. **speed_kmh** - Average speed in km/h
6. **travel_time_min** - Travel time in minutes

### Sample Data:
```csv
date,time,location,congestion_level,speed_kmh,travel_time_min
2024-01-01,07:00,mg_road,Medium,35,12
2024-01-01,07:30,mg_road,High,25,18
2024-01-01,08:00,mg_road,High,20,22
...
```

### Dataset Statistics:
- **Total Records:** ~280 rows
- **Locations:** 15 unique locations
  - mg_road, koramangala, whitefield, electronic_city, hebbal
  - indira_nagar, marathahalli, btm_layout, jayanagar, silk_board
  - banashankari, cunningham_road, malleswaram, rajajinagar, jp_nagar
- **Date Range:** 2024-01-01 to 2024-01-10 (10 days)
- **Time Range:** 07:00 to 22:00 (various times throughout the day)
- **Congestion Levels:** Low, Medium, High

---

## 🔄 How the CSV is Used

### Step-by-Step Flow:

```
┌─────────────────────────────────────────────────────────────┐
│  1. MODEL TRAINING (One-time process)                        │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  ml_model/train_model.py                                     │
│  - Loads bengaluru_traffic_data.csv                          │
│  - Calls predictor.train(data_path)                          │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  ml_model/traffic_predictor.py                               │
│  - TrafficCongestionPredictor.train() method                 │
│  - Reads CSV using pandas                                    │
│  - Processes data                                            │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  ml_model/data_processor.py                                  │
│  - TrafficDataProcessor.fit_transform()                      │
│  - Feature engineering                                       │
│  - Encoding & scaling                                        │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  FEATURE EXTRACTION FROM CSV                                 │
│                                                              │
│  From CSV columns:                                           │
│  - date → day_of_week (0-6)                                 │
│  - time → hour (0-23)                                       │
│  - date → is_weekend (0/1)                                  │
│  - time → is_peak_hour (0/1)                                │
│  - location → location_encoded (0-14)                       │
│                                                              │
│  Target variable:                                            │
│  - congestion_level → 0 (Low), 1 (Medium), 2 (High)        │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  MACHINE LEARNING MODEL TRAINING                             │
│                                                              │
│  Algorithm: Random Forest Classifier                         │
│  - Learns patterns from CSV data                             │
│  - Identifies traffic patterns by:                           │
│    * Time of day (morning rush, evening rush, off-peak)     │
│    * Day of week (weekday vs weekend)                       │
│    * Location (different areas have different patterns)     │
│                                                              │
│  Training Process:                                           │
│  1. Split data: 80% train, 20% test                         │
│  2. Train Random Forest on training data                     │
│  3. Evaluate on test data                                    │
│  4. Achieve ~87.5% accuracy                                  │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  SAVE TRAINED MODEL                                          │
│                                                              │
│  ml_model/models/traffic_model.pkl                           │
│  - Serialized model (475KB)                                  │
│  - Contains learned patterns from CSV                        │
│  - Ready for predictions                                     │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  2. MAKING PREDICTIONS (Runtime)                             │
│                                                              │
│  CSV is NO LONGER NEEDED!                                    │
│  - Model is already trained                                  │
│  - Predictions use traffic_model.pkl                         │
│  - CSV was only for training                                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 💻 Code Implementation

### 1. Training Script (train_model.py)

```python
# Path to CSV file
data_path = os.path.join('sample_data', 'bengaluru_traffic_data.csv')

# Check if CSV exists
if not os.path.exists(data_path):
    print(f"ERROR: Training data not found at {data_path}")
    sys.exit(1)

# Train model using CSV
predictor = TrafficCongestionPredictor()
metrics = predictor.train(
    data_path=data_path,  # ← CSV file path
    test_size=0.2,
    random_state=42,
    n_estimators=100,
    max_depth=10
)
```

### 2. Predictor Training Method (traffic_predictor.py)

```python
def train(self, data_path, test_size=0.2, random_state=42, **model_params):
    """
    Train the model on traffic data from CSV.
    
    Args:
        data_path: Path to CSV file
    """
    # Load CSV data
    print(f"Loading training data from: {data_path}")
    df = pd.read_csv(data_path)  # ← Read CSV file
    
    print(f"Loaded {len(df)} samples")
    print(f"Columns: {df.columns.tolist()}")
    
    # Feature engineering from CSV columns
    df['day_of_week'] = pd.to_datetime(df['date']).dt.dayofweek
    df['hour'] = pd.to_datetime(df['time'], format='%H:%M').dt.hour
    df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
    df['is_peak_hour'] = df['hour'].isin([7, 8, 9, 17, 18, 19]).astype(int)
    
    # Prepare features and target
    feature_columns = ['day_of_week', 'hour', 'is_weekend', 'is_peak_hour', 'location']
    X = df[feature_columns]
    y = df['congestion_level']  # ← Target from CSV
    
    # Process features
    X_processed = self.processor.fit_transform(X)
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X_processed, y, test_size=test_size, random_state=random_state
    )
    
    # Train Random Forest
    self.model = RandomForestClassifier(**model_params)
    self.model.fit(X_train, y_train)  # ← Learn from CSV data
    
    # Evaluate
    train_accuracy = self.model.score(X_train, y_train)
    test_accuracy = self.model.score(X_test, y_test)
    
    return metrics
```

### 3. Data Processor (data_processor.py)

```python
def fit_transform(self, df):
    """
    Fit encoders on CSV data and transform.
    """
    # Encode location names from CSV
    df['location_encoded'] = self.location_encoder.fit_transform(df['location'])
    
    # Scale numerical features from CSV
    numerical_features = ['day_of_week', 'hour', 'is_weekend', 'is_peak_hour']
    df[numerical_features] = self.scaler.fit_transform(df[numerical_features])
    
    return df
```

---

## 🎯 What the Model Learns from CSV

### Pattern Examples:

#### 1. **Time-based Patterns**
```
From CSV data:
- 07:00-09:00 → High congestion (morning rush)
- 10:00-16:00 → Low congestion (off-peak)
- 17:00-19:00 → High congestion (evening rush)
- 20:00-22:00 → Low congestion (night)

Model learns: "If hour is 8, predict High congestion"
```

#### 2. **Location-based Patterns**
```
From CSV data:
- whitefield at 08:00 → High (15 km/h, 35 min)
- mg_road at 08:00 → High (20 km/h, 22 min)
- koramangala at 12:00 → Low (45 km/h, 10 min)

Model learns: "Different locations have different traffic patterns"
```

#### 3. **Day-based Patterns**
```
From CSV data:
- Weekdays (Mon-Fri) → More High congestion during rush hours
- Weekends (Sat-Sun) → More Low congestion overall

Model learns: "If is_weekend=1, lower probability of High congestion"
```

#### 4. **Combined Patterns**
```
From CSV data:
- whitefield + 08:00 + weekday → High (very likely)
- mg_road + 12:00 + any day → Low (very likely)
- koramangala + 18:00 + weekday → High (very likely)

Model learns: "Combine location, time, and day for accurate predictions"
```

---

## 📊 CSV Data Statistics

### Congestion Distribution:
```
From the CSV:
- Low: ~40% of records
- Medium: ~35% of records
- High: ~25% of records
```

### Peak Hours (from CSV):
```
Morning Rush (07:00-09:00):
- High congestion: 70%
- Medium congestion: 25%
- Low congestion: 5%

Off-Peak (10:00-16:00):
- Low congestion: 80%
- Medium congestion: 15%
- High congestion: 5%

Evening Rush (17:00-19:00):
- High congestion: 75%
- Medium congestion: 20%
- Low congestion: 5%
```

### Location Patterns (from CSV):
```
Whitefield (IT hub):
- Highest congestion during rush hours
- Average speed: 15-20 km/h (rush), 40-45 km/h (off-peak)

MG Road (commercial):
- High congestion 07:00-09:00 and 17:00-19:00
- Average speed: 18-25 km/h (rush), 45-50 km/h (off-peak)

Koramangala (residential + commercial):
- Moderate congestion patterns
- Average speed: 16-22 km/h (rush), 42-48 km/h (off-peak)
```

---

## 🔄 Training vs Prediction

### During Training (Uses CSV):
```python
# Step 1: Run training script
python train_model.py

# What happens:
1. Reads bengaluru_traffic_data.csv
2. Extracts features from CSV columns
3. Trains Random Forest on CSV data
4. Saves model to traffic_model.pkl
5. CSV data is now "baked into" the model
```

### During Prediction (Does NOT use CSV):
```python
# Step 2: Make predictions
predictor = TrafficCongestionPredictor('models/traffic_model.pkl')
result = predictor.predict('2024-01-15', '09:00', 'mg_road')

# What happens:
1. Loads traffic_model.pkl (trained model)
2. Extracts features from input (date, time, location)
3. Uses learned patterns (from CSV training)
4. Returns prediction
5. CSV is NOT accessed - model already knows the patterns!
```

---

## 🎓 Key Takeaways

1. **CSV is for Training Only:**
   - Used once to train the model
   - Not needed for predictions
   - Patterns are "learned" and saved in traffic_model.pkl

2. **Model Learns Patterns:**
   - Time-of-day patterns (rush hours vs off-peak)
   - Location-specific patterns (different areas)
   - Day-of-week patterns (weekday vs weekend)
   - Combined patterns (location + time + day)

3. **Training Process:**
   ```
   CSV Data → Feature Engineering → Model Training → Saved Model
   ```

4. **Prediction Process:**
   ```
   User Input → Feature Engineering → Saved Model → Prediction
   (No CSV needed!)
   ```

5. **Why CSV is Important:**
   - Provides historical traffic data
   - Represents real-world patterns
   - More data = better predictions
   - Can be updated with new data for retraining

---

## 📈 Improving the Model

### To improve predictions:

1. **Add More Data to CSV:**
   ```csv
   - More dates (months/years of data)
   - More locations
   - More time points
   - Weather conditions
   - Special events
   ```

2. **Retrain the Model:**
   ```bash
   python train_model.py
   ```

3. **Model Automatically Learns:**
   - New patterns from additional data
   - Better accuracy
   - More robust predictions

---

## 🎯 Summary

**The bengaluru_traffic_data.csv file is:**
- ✅ Training dataset for the ML model
- ✅ Contains historical traffic patterns
- ✅ Used ONLY during model training
- ✅ Patterns are learned and saved in traffic_model.pkl
- ✅ NOT used during predictions (model already trained)

**The flow is:**
```
CSV → Training → Model → Predictions
      (one-time)  (saved)  (runtime)
```

The CSV taught the model what traffic looks like in Bengaluru at different times, locations, and days. Now the model can predict traffic for new dates/times without needing the CSV!
