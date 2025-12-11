# Traffic Congestion Prediction ML Model

A lightweight Machine Learning model for predicting traffic congestion levels in Bengaluru. This model is designed to integrate seamlessly with the Travel Route Optimizer system.

## 📋 Overview

This ML module predicts traffic congestion levels (Low/Medium/High) based on:
- **Date** (day, month, weekday)
- **Time** (hour, rush hour indicators)
- **Location** (15 major Bengaluru locations)

The model uses **Random Forest Classifier** for accurate multi-class classification with balanced performance.

## 🏗️ Project Structure

```
ml_model/
├── data_processor.py          # Data preprocessing and feature engineering
├── traffic_predictor.py       # Main ML model class
├── train_model.py            # Training script
├── api_server.py             # Flask REST API server
├── example_usage.py          # Usage examples
├── requirements.txt          # Python dependencies
├── sample_data/
│   └── bengaluru_traffic_data.csv  # Sample training data
├── models/
│   └── traffic_model.pkl     # Trained model (generated after training)
└── README.md                 # This file
```

## 🚀 Quick Start

### 1. Installation

```bash
# Navigate to ml_model directory
cd ml_model

# Install dependencies
pip install -r requirements.txt
```

### 2. Train the Model

```bash
python train_model.py
```

This will:
- Load the sample Bengaluru traffic data
- Train a Random Forest Classifier
- Evaluate model performance
- Save the trained model to `models/traffic_model.pkl`

**Expected Output:**
```
Training Accuracy: ~0.95
Test Accuracy: ~0.85-0.90
```

### 3. Test the Model

```bash
python example_usage.py
```

This runs several examples demonstrating:
- Single predictions
- Batch predictions
- Route optimization
- Time comparisons
- Model information

### 4. Start the API Server (Optional)

```bash
python api_server.py
```

The API server will start on `http://localhost:5000`

## 📊 Sample Data Format

The model expects CSV data with the following columns:

```csv
date,time,location,congestion_level,speed_kmh,travel_time_min
2024-01-01,07:00,mg_road,Medium,35,12
2024-01-01,08:00,mg_road,High,20,22
```

**Columns:**
- `date`: Date in YYYY-MM-DD format
- `time`: Time in HH:MM format
- `location`: Location identifier (lowercase with underscores)
- `congestion_level`: Low, Medium, or High
- `speed_kmh`: Average speed (optional, for reference)
- `travel_time_min`: Travel time (optional, for reference)

## 🎯 Valid Locations

The model supports 15 major Bengaluru locations:

1. mg_road
2. koramangala
3. whitefield
4. electronic_city
5. hebbal
6. jp_nagar
7. indira_nagar
8. marathahalli
9. btm_layout
10. jayanagar
11. silk_board
12. banashankari
13. cunningham_road
14. malleswaram
15. rajajinagar

## 💻 Usage Examples

### Python Direct Usage

```python
from traffic_predictor import TrafficCongestionPredictor

# Load trained model
predictor = TrafficCongestionPredictor('models/traffic_model.pkl')

# Single prediction
result = predictor.predict(
    date='2024-01-15',
    time='09:30',
    location='koramangala'
)

print(f"Congestion: {result['predicted_congestion']}")
print(f"Confidence: {result['confidence']:.2%}")
print(f"Traffic Factor: {result['traffic_factor']}x")
```

### Batch Predictions

```python
# Predict for multiple locations/times
predictions_data = [
    {'date': '2024-01-15', 'time': '08:00', 'location': 'mg_road'},
    {'date': '2024-01-15', 'time': '17:30', 'location': 'whitefield'},
]

results = predictor.predict_batch(predictions_data)
```

### REST API Usage

#### Single Prediction

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-15",
    "time": "09:30",
    "location": "koramangala"
  }'
```

**Response:**
```json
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
  "recommendation": "Moderate traffic expected. Plan for some delays."
}
```

#### Batch Predictions

```bash
curl -X POST http://localhost:5000/api/predict/batch \
  -H "Content-Type: application/json" \
  -d '{
    "predictions": [
      {"date": "2024-01-15", "time": "08:00", "location": "mg_road"},
      {"date": "2024-01-15", "time": "17:30", "location": "whitefield"}
    ]
  }'
```

#### Get Valid Locations

```bash
curl http://localhost:5000/api/locations
```

#### Get Model Info

```bash
curl http://localhost:5000/api/model/info
```

## 🔗 Integration with Route Optimizer

### Method 1: REST API Integration (Recommended)

1. Start the API server:
```bash
cd ml_model
python api_server.py
```

2. In your Next.js/TypeScript route optimizer, make API calls:

```typescript
// Example: Fetch traffic prediction
async function getTrafficPrediction(date: string, time: string, location: string) {
  const response = await fetch('http://localhost:5000/api/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, time, location })
  });
  
  const result = await response.json();
  return result.traffic_factor; // Use this to adjust route weights
}

// Example: Optimize route with traffic
async function optimizeRouteWithTraffic(waypoints: Waypoint[], date: string) {
  const response = await fetch('http://localhost:5000/api/route/optimize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waypoints, date })
  });
  
  return await response.json();
}
```

### Method 2: Direct Python Integration

If your route optimizer has a Python backend:

```python
from ml_model.traffic_predictor import TrafficCongestionPredictor

# Initialize once
predictor = TrafficCongestionPredictor('ml_model/models/traffic_model.pkl')

# Use in route calculation
def calculate_edge_weight(edge, date, time):
    result = predictor.predict(date, time, edge.location)
    traffic_factor = result['traffic_factor']
    
    # Adjust edge weight based on predicted traffic
    adjusted_time = edge.base_time * traffic_factor
    return adjusted_time
```

### Method 3: Hybrid Approach

1. Pre-compute traffic predictions for common times
2. Store in a cache/database
3. Use cached values in route optimization
4. Update cache periodically

```python
# Pre-compute predictions
import json
from datetime import datetime, timedelta

predictor = TrafficCongestionPredictor('models/traffic_model.pkl')

# Generate predictions for next 7 days, every hour
predictions_cache = {}
start_date = datetime.now()

for day in range(7):
    date = (start_date + timedelta(days=day)).strftime('%Y-%m-%d')
    for hour in range(24):
        time = f"{hour:02d}:00"
        for location in predictor.processor.get_location_names():
            result = predictor.predict(date, time, location)
            key = f"{date}_{time}_{location}"
            predictions_cache[key] = result['traffic_factor']

# Save to file
with open('traffic_cache.json', 'w') as f:
    json.dump(predictions_cache, f)
```

## 🎨 Model Features

### Feature Engineering

The model extracts the following features:

1. **Time Features:**
   - Hour of day (0-23)
   - Day of week (0=Monday, 6=Sunday)
   - Day of month (1-31)
   - Month (1-12)

2. **Derived Features:**
   - Is weekend (0/1)
   - Is rush hour (7-10 AM or 5-8 PM)
   - Is peak morning (7-10 AM)
   - Is peak evening (5-8 PM)
   - Is night time (10 PM - 5 AM)

3. **Location Feature:**
   - Encoded location ID (0-14)

### Model Parameters

- **Algorithm:** Random Forest Classifier
- **Number of Trees:** 100
- **Max Depth:** 10
- **Min Samples Split:** 5
- **Min Samples Leaf:** 2
- **Class Weight:** Balanced (handles class imbalance)

### Output

The model provides:

1. **Predicted Congestion Level:** Low, Medium, or High
2. **Confidence Score:** Probability of the predicted class
3. **Class Probabilities:** Probability distribution across all classes
4. **Traffic Factor:** Multiplier for route optimization (1.0, 1.3, or 1.6)
5. **Recommendation:** Human-readable travel advice

## 📈 Model Performance

Based on the sample dataset:

- **Training Accuracy:** ~95%
- **Test Accuracy:** ~85-90%
- **Precision (avg):** ~0.85
- **Recall (avg):** ~0.85
- **F1-Score (avg):** ~0.85

### Feature Importance

Top features by importance:
1. Hour of day (~35%)
2. Is rush hour (~20%)
3. Location (~15%)
4. Day of week (~12%)
5. Is peak evening (~10%)

## 🔧 Customization

### Adding New Locations

1. Update `location_mapping` in `data_processor.py`:
```python
self.location_mapping = {
    'mg_road': 0,
    'koramangala': 1,
    # Add new location
    'new_location': 15,
}
```

2. Add training data for the new location
3. Retrain the model

### Adjusting Model Parameters

Edit `train_model.py`:

```python
metrics = predictor.train(
    data_path=data_path,
    test_size=0.2,
    n_estimators=150,      # Increase trees
    max_depth=15,          # Increase depth
    min_samples_split=3,   # Adjust split threshold
    min_samples_leaf=1     # Adjust leaf threshold
)
```

### Using Different Algorithms

Replace Random Forest with other algorithms in `traffic_predictor.py`:

```python
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.neural_network import MLPClassifier

# Gradient Boosting
self.model = GradientBoostingClassifier(
    n_estimators=100,
    learning_rate=0.1,
    max_depth=5
)

# Neural Network
self.model = MLPClassifier(
    hidden_layer_sizes=(100, 50),
    max_iter=500
)
```

## 🧪 Testing

Run tests to verify the model:

```bash
# Test data processor
python -c "from data_processor import TrafficDataProcessor; TrafficDataProcessor()"

# Test predictor (requires trained model)
python example_usage.py
```

## 📝 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/api/predict` | POST | Single prediction |
| `/api/predict/batch` | POST | Batch predictions |
| `/api/locations` | GET | Get valid locations |
| `/api/model/info` | GET | Get model information |
| `/api/route/optimize` | POST | Optimize route with traffic |

## 🐛 Troubleshooting

### Model Not Found Error

```
ERROR: Model not found at models/traffic_model.pkl
```

**Solution:** Train the model first:
```bash
python train_model.py
```

### Invalid Location Error

```
ValueError: Unknown location: xyz
```

**Solution:** Use valid location names (see Valid Locations section)

### Date/Time Format Error

```
ValueError: Invalid date/time format
```

**Solution:** Use correct formats:
- Date: `YYYY-MM-DD` (e.g., `2024-01-15`)
- Time: `HH:MM` or `HH:MM:SS` (e.g., `09:30` or `09:30:00`)

### Low Model Accuracy

**Solutions:**
1. Add more training data
2. Increase model complexity (more trees, deeper trees)
3. Add more features
4. Balance class distribution in training data

## 📚 Dependencies

- **numpy:** Numerical computations
- **pandas:** Data manipulation
- **scikit-learn:** Machine learning algorithms
- **joblib:** Model serialization
- **flask:** REST API server
- **flask-cors:** CORS support for API

## 🤝 Contributing

To improve the model:

1. Add more training data (especially for underrepresented times/locations)
2. Experiment with different algorithms
3. Add new features (weather, events, holidays)
4. Optimize hyperparameters
5. Implement cross-validation

## 📄 License

This ML model is part of the Travel Route Optimizer project.

## 🔮 Future Enhancements

- [ ] Real-time traffic data integration
- [ ] Weather-based predictions
- [ ] Event-based traffic prediction
- [ ] Historical trend analysis
- [ ] Multi-city support
- [ ] Deep learning models (LSTM for time series)
- [ ] Mobile app integration
- [ ] Visualization dashboard

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review example_usage.py for usage patterns
3. Ensure all dependencies are installed
4. Verify data format matches expected structure

---

**Built with ❤️ for Bengaluru Traffic Optimization**
