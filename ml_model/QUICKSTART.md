# Quick Start Guide - Traffic Prediction ML Model

Get up and running with the ML traffic prediction model in 5 minutes!

## ⚡ 5-Minute Setup

### Step 1: Install Dependencies (1 minute)

```bash
cd ml_model
pip install -r requirements.txt
```

### Step 2: Train the Model (1 minute)

```bash
python train_model.py
```

**Expected Output:**
```
Training Accuracy: 0.9500
Test Accuracy: 0.8750
✓ Model saved to: models/traffic_model.pkl
```

### Step 3: Test the Model (1 minute)

```bash
python example_usage.py
```

You'll see 5 examples demonstrating different use cases.

### Step 4: Start the API (1 minute)

```bash
python api_server.py
```

API will start at `http://localhost:5000`

### Step 5: Make Your First Prediction (1 minute)

**Option A: Using curl**
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-15",
    "time": "09:30",
    "location": "koramangala"
  }'
```

**Option B: Using Python**
```python
from traffic_predictor import TrafficCongestionPredictor

predictor = TrafficCongestionPredictor('models/traffic_model.pkl')
result = predictor.predict('2024-01-15', '09:30', 'koramangala')
print(result)
```

**Option C: Using Browser**
Open `http://localhost:5000/health` to verify API is running.

## 🎯 What You Get

After setup, you can:

✅ Predict traffic congestion for any Bengaluru location  
✅ Get traffic factors for route optimization  
✅ Access REST API for integration  
✅ Use batch predictions for multiple locations  
✅ Get confidence scores and probabilities  

## 📍 Valid Locations

```
mg_road, koramangala, whitefield, electronic_city, hebbal,
jp_nagar, indira_nagar, marathahalli, btm_layout, jayanagar,
silk_board, banashankari, cunningham_road, malleswaram, rajajinagar
```

## 🔧 Common Commands

```bash
# Train model
python train_model.py

# Run examples
python example_usage.py

# Start API server
python api_server.py

# Test API health
curl http://localhost:5000/health

# Get valid locations
curl http://localhost:5000/api/locations

# Get model info
curl http://localhost:5000/api/model/info
```

## 🐳 Docker Quick Start

```bash
# Build and run with Docker
docker build -t traffic-ml-api .
docker run -p 5000:5000 traffic-ml-api

# Or use Docker Compose
docker-compose up -d
```

## 📊 Sample Prediction

**Input:**
- Date: 2024-01-15
- Time: 09:30
- Location: koramangala

**Output:**
```json
{
  "predicted_congestion": "Medium",
  "confidence": 0.85,
  "traffic_factor": 1.3,
  "probabilities": {
    "Low": 0.10,
    "Medium": 0.85,
    "High": 0.05
  },
  "recommendation": "Moderate traffic expected. Plan for some delays."
}
```

## 🔗 Next Steps

1. **Integrate with Route Optimizer**
   - See `INTEGRATION_GUIDE.md`
   - Use `integration_example.tsx` as reference

2. **Add Your Own Data**
   - Add CSV files to `sample_data/`
   - Retrain model with `python train_model.py`

3. **Customize Model**
   - Edit parameters in `train_model.py`
   - Experiment with different algorithms

4. **Deploy to Production**
   - Use Docker for containerization
   - Deploy to cloud platform
   - Set up monitoring and logging

## 🐛 Troubleshooting

**Problem:** `ModuleNotFoundError: No module named 'sklearn'`  
**Solution:** `pip install scikit-learn`

**Problem:** `FileNotFoundError: Model not found`  
**Solution:** Run `python train_model.py` first

**Problem:** `API not responding`  
**Solution:** Check if server is running: `python api_server.py`

**Problem:** `Invalid location error`  
**Solution:** Use valid location names (see list above)

## 📚 Documentation

- **README.md** - Full documentation
- **INTEGRATION_GUIDE.md** - Integration instructions
- **example_usage.py** - Code examples
- **integration_example.tsx** - React integration

## 💡 Tips

1. **Better Predictions:** Add more training data
2. **Faster API:** Use batch predictions
3. **Production Ready:** Use Docker deployment
4. **Monitor Performance:** Check model accuracy regularly
5. **Cache Results:** Pre-compute common predictions

## ✅ Verification Checklist

- [ ] Dependencies installed
- [ ] Model trained successfully
- [ ] Examples run without errors
- [ ] API server starts
- [ ] Health check returns success
- [ ] Predictions work correctly

## 🎉 Success!

You're now ready to use the ML traffic prediction model!

**Try it out:**
```bash
python -c "
from traffic_predictor import TrafficCongestionPredictor
p = TrafficCongestionPredictor('models/traffic_model.pkl')
r = p.predict('2024-01-15', '09:30', 'koramangala')
print(f'Congestion: {r[\"predicted_congestion\"]} ({r[\"confidence\"]:.0%} confidence)')
"
```

---

**Need Help?** Check README.md or INTEGRATION_GUIDE.md
