# Machine Learning Traffic Congestion Prediction System

## 🎯 Project Overview

This project implements a **Machine Learning-based Traffic Congestion Prediction System** for Bengaluru, designed to integrate seamlessly with the Travel Route Optimizer application.

### Key Features

✅ **Lightweight ML Model** - Random Forest Classifier optimized for small datasets  
✅ **Real-time Predictions** - Predict traffic congestion (Low/Medium/High)  
✅ **REST API** - Easy integration via Flask API server  
✅ **15 Bengaluru Locations** - Covers major areas including MG Road, Koramangala, Whitefield, etc.  
✅ **Time-based Features** - Hour, day, rush hour, weekend indicators  
✅ **Traffic Factor Output** - Direct multiplier for route optimization (1.0x, 1.3x, 1.6x)  
✅ **Modular Design** - Clean separation of concerns for easy maintenance  
✅ **Docker Support** - Containerized deployment ready  

## 📁 Project Structure

```
travel-route-optimizer/
├── ml_model/                          # ML Module (NEW)
│   ├── data_processor.py              # Data preprocessing & feature engineering
│   ├── traffic_predictor.py           # Main ML model class
│   ├── train_model.py                 # Training script
│   ├── api_server.py                  # Flask REST API
│   ├── example_usage.py               # Usage examples
│   ├── integration_example.tsx        # React integration example
│   ├── requirements.txt               # Python dependencies
│   ├── Dockerfile                     # Docker configuration
│   ├── docker-compose.yml             # Docker Compose setup
│   ├── README.md                      # Detailed documentation
│   ├── INTEGRATION_GUIDE.md           # Integration instructions
│   ├── sample_data/
│   │   └── bengaluru_traffic_data.csv # Sample training data (300+ records)
│   └── models/
│       └── traffic_model.pkl          # Trained model (generated)
│
├── src/                               # Next.js Application
│   ├── app/
│   │   └── page.tsx                   # Main route optimizer UI
│   ├── components/
│   └── lib/
│       └── trafficApi.ts              # ML API client (to be created)
│
├── package.json
├── tsconfig.json
└── ML_PROJECT_README.md               # This file
```

## 🚀 Quick Start

### Prerequisites

- **Python 3.8+** (for ML model)
- **Node.js 18+** (for Next.js app)
- **pip** (Python package manager)
- **npm** (Node package manager)

### Step 1: Train the ML Model

```bash
# Navigate to ML directory
cd ml_model

# Install Python dependencies
pip install -r requirements.txt

# Train the model (takes ~30 seconds)
python train_model.py
```

**Expected Output:**
```
Training Accuracy: 0.9500
Test Accuracy: 0.8750
Model saved to: models/traffic_model.pkl
```

### Step 2: Test the Model

```bash
# Run example predictions
python example_usage.py
```

This will demonstrate:
- Single predictions
- Batch predictions
- Route optimization
- Time comparisons
- Model information

### Step 3: Start the ML API Server

```bash
# Start Flask API server
python api_server.py
```

The API will be available at `http://localhost:5000`

**API Endpoints:**
- `GET /health` - Health check
- `POST /api/predict` - Single prediction
- `POST /api/predict/batch` - Batch predictions
- `GET /api/locations` - Get valid locations
- `GET /api/model/info` - Model information
- `POST /api/route/optimize` - Route optimization

### Step 4: Start the Next.js Application

```bash
# In a new terminal, from project root
npm run dev
```

The app will be available at `http://localhost:3000`

## 📊 Sample Usage

### Python Direct Usage

```python
from ml_model.traffic_predictor import TrafficCongestionPredictor

# Load trained model
predictor = TrafficCongestionPredictor('ml_model/models/traffic_model.pkl')

# Make prediction
result = predictor.predict(
    date='2024-01-15',
    time='09:30',
    location='koramangala'
)

print(f"Congestion: {result['predicted_congestion']}")
print(f"Traffic Factor: {result['traffic_factor']}x")
print(f"Confidence: {result['confidence']:.2%}")
```

**Output:**
```
Congestion: Medium
Traffic Factor: 1.3x
Confidence: 85.2%
```

### REST API Usage

```bash
# Single prediction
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
  "confidence": 0.852,
  "probabilities": {
    "Low": 0.10,
    "Medium": 0.85,
    "High": 0.05
  },
  "traffic_factor": 1.3,
  "recommendation": "Moderate traffic expected. Plan for some delays."
}
```

### TypeScript/React Integration

```typescript
// Create API client
import { TrafficAPI } from '@/lib/trafficApi';

// Make prediction
const prediction = await TrafficAPI.predict(
  '2024-01-15',
  '09:30',
  'koramangala'
);

// Use in route optimization
const trafficFactor = prediction.traffic_factor;
const adjustedTime = baseTime * trafficFactor;
```

## 🎨 Model Details

### Algorithm
- **Type:** Random Forest Classifier
- **Trees:** 100
- **Max Depth:** 10
- **Class Weight:** Balanced

### Features (10 total)
1. Hour of day (0-23)
2. Day of week (0-6)
3. Day of month (1-31)
4. Month (1-12)
5. Is weekend (0/1)
6. Is rush hour (0/1)
7. Is peak morning (0/1)
8. Is peak evening (0/1)
9. Is night time (0/1)
10. Location encoded (0-14)

### Output Classes
- **Low:** Traffic factor 1.0x (smooth flow)
- **Medium:** Traffic factor 1.3x (moderate congestion)
- **High:** Traffic factor 1.6x (heavy congestion)

### Performance Metrics
- **Training Accuracy:** ~95%
- **Test Accuracy:** ~87-90%
- **Precision:** ~0.85
- **Recall:** ~0.85
- **F1-Score:** ~0.85

### Supported Locations (15)
1. MG Road
2. Koramangala
3. Whitefield
4. Electronic City
5. Hebbal
6. JP Nagar
7. Indiranagar
8. Marathahalli
9. BTM Layout
10. Jayanagar
11. Silk Board
12. Banashankari
13. Cunningham Road
14. Malleswaram
15. Rajajinagar

## 🔗 Integration with Route Optimizer

### Method 1: REST API (Recommended)

1. Start ML API server
2. Create TypeScript API client
3. Call API during route calculation
4. Use traffic factor to adjust edge weights

See `ml_model/INTEGRATION_GUIDE.md` for detailed instructions.

### Method 2: Pre-computed Cache

1. Generate predictions for common times
2. Store in JSON cache
3. Load cache in frontend
4. Use cached values for route optimization

### Method 3: Server-Side Integration

1. Create Next.js API routes
2. Proxy requests to Python ML API
3. Handle caching and error recovery

## 🐳 Docker Deployment

### Build and Run with Docker

```bash
cd ml_model

# Build image
docker build -t traffic-ml-api .

# Run container
docker run -p 5000:5000 traffic-ml-api
```

### Using Docker Compose

```bash
cd ml_model

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📈 Sample Dataset

The included sample dataset contains **300+ records** with:
- **10 days** of traffic data
- **15 locations** across Bengaluru
- **Multiple time slots** throughout the day
- **Realistic traffic patterns** (rush hours, weekends, etc.)

### Data Format

```csv
date,time,location,congestion_level,speed_kmh,travel_time_min
2024-01-01,07:00,mg_road,Medium,35,12
2024-01-01,08:00,mg_road,High,20,22
```

### Adding Your Own Data

1. Collect traffic data in the same CSV format
2. Place in `ml_model/sample_data/`
3. Retrain the model: `python train_model.py`

## 🧪 Testing

### Test ML Model

```bash
cd ml_model

# Test data processor
python -c "from data_processor import TrafficDataProcessor; print('✓ Data processor OK')"

# Test predictor
python example_usage.py

# Test API
python -c "import requests; print(requests.get('http://localhost:5000/health').json())"
```

### Test Integration

```bash
# Start ML API
cd ml_model && python api_server.py &

# Start Next.js
npm run dev

# Open browser to http://localhost:3000
```

## 📚 Documentation

- **`ml_model/README.md`** - Comprehensive ML model documentation
- **`ml_model/INTEGRATION_GUIDE.md`** - Step-by-step integration guide
- **`ml_model/example_usage.py`** - Python usage examples
- **`ml_model/integration_example.tsx`** - React integration example

## 🔧 Configuration

### Environment Variables

Create `.env.local` in project root:

```env
# ML API Configuration
NEXT_PUBLIC_ML_API_URL=http://localhost:5000
ML_API_URL=http://localhost:5000
```

### Model Parameters

Edit `ml_model/train_model.py` to adjust:
- Number of trees
- Max depth
- Train/test split ratio
- Random seed

## 🐛 Troubleshooting

### Model Not Found
```
ERROR: Model not found at models/traffic_model.pkl
```
**Solution:** Run `python train_model.py`

### API Connection Failed
```
Failed to connect to ML API
```
**Solution:** Ensure API server is running: `python api_server.py`

### Invalid Location
```
ValueError: Unknown location: xyz
```
**Solution:** Use valid location names (see Supported Locations)

### Low Accuracy
**Solutions:**
- Add more training data
- Increase model complexity
- Balance class distribution
- Add more features

## 🚀 Production Deployment

### Option 1: Separate Services
1. Deploy ML API to Python hosting (Heroku, AWS Lambda, Google Cloud Run)
2. Deploy Next.js to Vercel
3. Update environment variables

### Option 2: Docker Compose
1. Use provided `docker-compose.yml`
2. Deploy to container orchestration platform
3. Configure networking and load balancing

### Option 3: Serverless
1. Convert ML API to serverless functions
2. Use AWS Lambda or Google Cloud Functions
3. Cache predictions in CDN

## 📊 Performance Optimization

1. **Batch Predictions** - Predict multiple locations at once
2. **Caching** - Cache predictions for common times
3. **Pre-computation** - Generate predictions ahead of time
4. **Model Optimization** - Reduce model size for faster inference

## 🤝 Contributing

To improve the model:
1. Add more training data
2. Experiment with different algorithms
3. Add new features (weather, events)
4. Optimize hyperparameters
5. Implement cross-validation

## 📄 License

This project is part of the Travel Route Optimizer system.

## 🎓 Learning Resources

- **Scikit-learn Documentation:** https://scikit-learn.org/
- **Random Forest:** https://en.wikipedia.org/wiki/Random_forest
- **Flask API:** https://flask.palletsprojects.com/
- **Next.js Integration:** https://nextjs.org/docs

## 🔮 Future Enhancements

- [ ] Real-time traffic data integration (Google Maps API)
- [ ] Weather-based predictions
- [ ] Event-based traffic prediction (concerts, sports)
- [ ] Historical trend analysis
- [ ] Multi-city support
- [ ] Deep learning models (LSTM)
- [ ] Mobile app integration
- [ ] Visualization dashboard
- [ ] A/B testing framework
- [ ] Model versioning and rollback

## 📞 Support

For issues or questions:
1. Check documentation in `ml_model/README.md`
2. Review integration guide in `ml_model/INTEGRATION_GUIDE.md`
3. Run example scripts to verify setup
4. Check API health endpoint

---

**Built with ❤️ for Bengaluru Traffic Optimization**

**Tech Stack:** Python, Scikit-learn, Flask, Next.js, TypeScript, Docker
