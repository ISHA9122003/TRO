# Quick Start Guide - ML Integration

## 🚀 Quick Commands

### Option 1: Step-by-Step (Recommended for First Time)

#### Terminal 1: Train Model & Start ML API
```bash
# Navigate to ML directory
cd ml_model

# Train the model (one-time setup)
python train_model.py

# Start the ML API server
python api_server.py
```

#### Terminal 2: Start Next.js App
```bash
# Start the development server
npm run dev
```

#### Browser
```
Open: http://localhost:3000
```

---

### Option 2: Using Docker (Alternative)

#### Terminal 1: Start ML API with Docker
```bash
cd ml_model
docker-compose up
```

#### Terminal 2: Start Next.js App
```bash
npm run dev
```

---

## ✅ Verification Steps

1. **Check ML API is Running**
   ```bash
   curl http://localhost:5000/health
   ```
   Expected response:
   ```json
   {
     "status": "healthy",
     "model_loaded": true,
     "timestamp": "..."
   }
   ```

2. **Check Next.js is Running**
   - Open http://localhost:3000
   - Look for green "Active" indicator under "ML Predictions"

3. **Test a Prediction**
   - Select source location: "MG Road"
   - Click "Predict Traffic" in the sidebar
   - Should see congestion level and traffic factor

---

## 🎯 What to Test

### Basic Functionality
- [ ] ML API status shows "Active" (green dot)
- [ ] Traffic prediction panel appears when location selected
- [ ] Predictions return results with confidence scores
- [ ] Route optimization completes successfully
- [ ] Routes show different results with ML enabled vs disabled

### Advanced Testing
- [ ] Try different times of day (peak vs off-peak)
- [ ] Test multiple locations
- [ ] Compare Dijkstra vs A* with ML predictions
- [ ] Test multi-stop routing
- [ ] Verify fallback works (stop ML API and check routes still work)

---

## 🐛 Common Issues

### "Model not found" Error
```bash
# Solution: Train the model first
cd ml_model
python train_model.py
```

### Port 5000 Already in Use
```bash
# Solution: Kill the process or use different port
# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:5000 | xargs kill -9
```

### ML API Shows "Offline"
```bash
# Solution: Check if API is running
curl http://localhost:5000/health

# If not running, start it:
cd ml_model
python api_server.py
```

---

## 📊 Expected Results

### With ML Predictions Enabled
- Traffic factors vary by time of day
- Morning rush hour (8-10 AM): Higher factors (1.4-1.6x)
- Afternoon (2-4 PM): Medium factors (1.2-1.3x)
- Late night (11 PM-5 AM): Lower factors (1.0-1.1x)

### Route Comparison
- **Static factors:** Same traffic factor regardless of time
- **ML predictions:** Dynamic factors based on time/location
- **Result:** ML routes should be more accurate for time-sensitive planning

---

## 🎨 UI Features to Explore

1. **Traffic Prediction Panel**
   - Shows real-time AI predictions
   - Color-coded congestion levels
   - Probability distributions
   - Confidence scores

2. **Route Visualization**
   - Multiple algorithm comparison
   - Interactive segment details
   - Metrics charts
   - Turn-by-turn navigation

3. **ML Status Indicator**
   - Real-time API health monitoring
   - Toggle to enable/disable ML
   - Automatic fallback indication

---

## 📈 Performance Tips

1. **Caching:** Predictions are cached automatically
2. **Batch Requests:** Use for multiple locations
3. **Fallback:** System works even if ML API is down
4. **Responsive:** UI updates in real-time

---

## 🎓 Learning Resources

- **ML Model Details:** See `ml_model/README.md`
- **API Documentation:** See `ml_model/INTEGRATION_GUIDE.md`
- **Code Examples:** See `ml_model/example_usage.py`
- **Full Guide:** See `INTEGRATION_COMPLETE.md`

---

## 💡 Pro Tips

1. **Compare Algorithms:** Enable "All Algorithms" to see how ML affects each
2. **Time Testing:** Try same route at different times to see ML impact
3. **Confidence Scores:** Higher confidence = more reliable predictions
4. **Traffic Patterns:** Morning/evening rush hours show biggest differences

---

**Ready to start?** Run the commands above and open http://localhost:3000! 🚀
