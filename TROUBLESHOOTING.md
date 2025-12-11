# ML Traffic Prediction - Troubleshooting Guide

This guide helps you diagnose and fix common issues with the ML traffic prediction integration.

## 🔴 "Failed to Fetch" Error

### Symptom
The Traffic Prediction component shows an error message: "Cannot connect to ML API server" or "Failed to fetch prediction"

### Common Causes & Solutions

#### 1. ML API Server Not Running

**Check:**
```bash
# Try to access the health endpoint
curl http://localhost:5000/health
```

**Solution:**
```bash
# Start the ML API server
cd ml_model
python api_server.py
```

**Expected Output:**
```
======================================================================
TRAFFIC CONGESTION PREDICTION API SERVER
======================================================================

Model loaded successfully from models/traffic_model.pkl

API Endpoints:
  GET  /health                  - Health check
  POST /api/predict             - Single prediction
  ...

======================================================================
Starting server on http://localhost:5000
======================================================================
```

#### 2. Model Not Trained

**Check:**
```bash
# Verify model file exists
ls ml_model/models/traffic_model.pkl
```

**Solution:**
```bash
# Train the model
cd ml_model
python train_model.py
```

**Expected Output:**
```
Training Random Forest model...
Training Accuracy: 0.9500
Test Accuracy: 0.8750
✓ Model saved to: models/traffic_model.pkl
```

#### 3. Port Already in Use

**Check:**
```bash
# On Windows
netstat -ano | findstr :5000

# On Linux/Mac
lsof -i :5000
```

**Solution:**
- Kill the process using port 5000, or
- Change the port in both `.env.local` and `api_server.py`

#### 4. CORS Issues

**Symptom:**
Browser console shows: "Access to fetch at 'http://localhost:5000/api/predict' from origin 'http://localhost:3000' has been blocked by CORS policy"

**Solution:**
The Flask API already has CORS enabled. If you still see this error:

1. Check `ml_model/api_server.py` has:
```python
from flask_cors import CORS
app = Flask(__name__)
CORS(app)  # This line enables CORS
```

2. Install flask-cors if missing:
```bash
pip install flask-cors
```

#### 5. Network/Firewall Issues

**Check:**
```bash
# Test if you can reach the API
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"date":"2024-01-15","time":"09:00","location":"mg_road"}'
```

**Solution:**
- Disable firewall temporarily to test
- Add exception for port 5000
- Check antivirus software isn't blocking connections

#### 6. Wrong API URL Configuration

**Check `.env.local`:**
```env
NEXT_PUBLIC_ML_API_URL=http://localhost:5000
```

**Solution:**
- Ensure the URL matches where your API server is running
- No trailing slash
- Use `http://` not `https://` for local development
- Restart Next.js dev server after changing `.env.local`

## 🟡 Timeout Errors

### Symptom
"Request timeout after 10000ms"

### Solutions

1. **Increase Timeout:**
   Edit `.env.local`:
   ```env
   NEXT_PUBLIC_API_TIMEOUT=30000  # 30 seconds
   ```

2. **Check Server Performance:**
   - Model might be slow to load
   - Server might be under heavy load
   - Check server terminal for errors

3. **Restart Servers:**
   ```bash
   # Stop both servers (Ctrl+C)
   # Restart ML API
   cd ml_model
   python api_server.py
   
   # In another terminal, restart Next.js
   npm run dev
   ```

## 🟢 Prediction Quality Issues

### Symptom
Predictions seem inaccurate or always return the same result

### Solutions

1. **Retrain Model with More Data:**
   ```bash
   cd ml_model
   # Add more data to sample_data/bengaluru_traffic_data.csv
   python train_model.py
   ```

2. **Check Model Accuracy:**
   ```bash
   python train_model.py
   # Look for "Test Accuracy" in output
   # Should be > 0.75 for good predictions
   ```

3. **Verify Input Data:**
   - Ensure location names match exactly (use underscores)
   - Date format: YYYY-MM-DD
   - Time format: HH:MM (24-hour)

## 🔵 Frontend Issues

### React Component Not Updating

**Solution:**
```bash
# Clear Next.js cache and restart
rm -rf .next
npm run dev
```

### TypeScript Errors

**Solution:**
```bash
# Reinstall dependencies
npm install
# Check for type errors
npm run build
```

### Environment Variables Not Loading

**Solution:**
1. Ensure `.env.local` is in the project root
2. Restart Next.js dev server
3. Check variable names start with `NEXT_PUBLIC_`
4. Access in code: `process.env.NEXT_PUBLIC_ML_API_URL`

## 🛠️ Debugging Tools

### 1. Check API Health

```bash
curl http://localhost:5000/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "model_loaded": true,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 2. Test Prediction Endpoint

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-15",
    "time": "09:00",
    "location": "mg_road"
  }'
```

**Expected Response:**
```json
{
  "date": "2024-01-15",
  "time": "09:00",
  "location": "mg_road",
  "predicted_congestion": "Medium",
  "confidence": 0.85,
  "traffic_factor": 1.3,
  ...
}
```

### 3. Check Browser Console

1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for errors in red
4. Check Network tab for failed requests

### 4. Check Server Logs

**ML API Server:**
- Look at the terminal where `python api_server.py` is running
- Check for Python errors or warnings

**Next.js Server:**
- Look at the terminal where `npm run dev` is running
- Check for compilation errors

## 📋 Quick Diagnostic Checklist

Run through this checklist when encountering issues:

- [ ] ML API server is running (`python api_server.py`)
- [ ] Model file exists (`ml_model/models/traffic_model.pkl`)
- [ ] Next.js dev server is running (`npm run dev`)
- [ ] `.env.local` file exists with correct API URL
- [ ] Port 5000 is not blocked by firewall
- [ ] No CORS errors in browser console
- [ ] Health check returns `{"status": "healthy", "model_loaded": true}`
- [ ] Can access http://localhost:5000/health in browser
- [ ] Can access http://localhost:3000 in browser
- [ ] Browser console shows no errors
- [ ] Both server terminals show no errors

## 🆘 Still Having Issues?

### Collect Debug Information

1. **API Health Status:**
   ```bash
   curl http://localhost:5000/health
   ```

2. **Browser Console Errors:**
   - Open DevTools (F12)
   - Copy any error messages

3. **Server Logs:**
   - Copy recent output from both terminals

4. **Environment:**
   - OS version
   - Python version: `python --version`
   - Node version: `node --version`
   - npm version: `npm --version`

### Common Error Messages Explained

| Error Message | Meaning | Solution |
|--------------|---------|----------|
| "Cannot connect to ML API server" | Frontend can't reach backend | Start ML API server |
| "Model not loaded" | Model file missing or corrupt | Train model with `train_model.py` |
| "Request timeout" | API taking too long | Increase timeout or check server performance |
| "Failed to parse JSON" | API returning non-JSON response | Check API server logs for errors |
| "CORS policy" | Cross-origin request blocked | Verify CORS is enabled in Flask |
| "404 Not Found" | Endpoint doesn't exist | Check API URL and endpoint path |
| "500 Internal Server Error" | Server-side error | Check API server logs |

## 🔄 Complete Reset Procedure

If all else fails, try a complete reset:

```bash
# 1. Stop all servers (Ctrl+C in both terminals)

# 2. Clean Next.js
rm -rf .next
rm -rf node_modules
npm install

# 3. Retrain ML model
cd ml_model
rm -rf models/traffic_model.pkl
python train_model.py

# 4. Restart ML API
python api_server.py

# 5. In another terminal, restart Next.js
cd ..
npm run dev

# 6. Test in browser
# Open http://localhost:3000
# Select a location and try prediction
```

## 📞 Getting Help

If you're still stuck:

1. Check the integration documentation: `INTEGRATION_COMPLETE.md`
2. Review the ML model README: `ml_model/README.md`
3. Check the quick start guide: `ml_model/QUICKSTART.md`
4. Look at example usage: `ml_model/example_usage.py`

---

**Last Updated:** 2024
**Version:** 1.0.0
