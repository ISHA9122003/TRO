# 🚀 Quick Start Guide - Travel Route Optimizer

## The Fastest Way to Get Started

### Option 1: Automatic Startup (Recommended)

**Windows:**
```bash
start-servers.bat
```

**Linux/Mac:**
```bash
chmod +x start-servers.sh
./start-servers.sh
```

This will:
- ✅ Check all dependencies
- ✅ Train the model if needed
- ✅ Start ML API server (port 5000)
- ✅ Start Next.js frontend (port 3000)
- ✅ Open in separate windows

Then open your browser to: **http://localhost:3000**

---

### Option 2: Manual Startup

**Step 1: Start ML API Server**
```bash
cd ml_model
python api_server.py
```

**Step 2: Start Next.js Frontend** (in a new terminal)
```bash
npm run dev
```

**Step 3: Open Browser**
```
http://localhost:3000
```

---

## 🔍 Check System Status

Want to verify everything is set up correctly?

```bash
check-status.bat
```

This will check:
- ✅ Python installation
- ✅ Node.js installation
- ✅ ML model trained
- ✅ Dependencies installed
- ✅ Servers running
- ✅ API health

---

## 🧪 Test the Integration

```bash
test-ml-integration.bat
```

This will:
- Test ML API endpoints
- Verify predictions work
- Check error handling
- Validate responses

---

## ❓ Common Issues

### "Cannot connect to ML API server"

**Solution:** The ML API server is not running.

```bash
# Start it with:
start-servers.bat

# Or manually:
cd ml_model
python api_server.py
```

### "Model not loaded"

**Solution:** Train the model first.

```bash
cd ml_model
python train_model.py
```

### Port Already in Use

**Solution:** Kill the process or change ports.

```bash
# Find process on port 5000
netstat -ano | findstr :5000

# Kill it (replace PID with actual process ID)
taskkill /PID <PID> /F
```

---

## 📁 Project Structure

```
travel-route-optimizer/
├── start-servers.bat          # 🚀 Start both servers (Windows)
├── start-servers.sh           # 🚀 Start both servers (Linux/Mac)
├── check-status.bat           # 🔍 Check system status
├── test-ml-integration.bat    # 🧪 Test integration
├── ml_model/                  # 🤖 ML API Server
│   ├── api_server.py         # Flask API
│   ├── train_model.py        # Model training
│   └── models/               # Trained models
└── src/                       # 🌐 Next.js Frontend
    ├── components/           # React components
    └── lib/                  # API client
```

---

## 🎯 Using the Application

1. **Select a Location**
   - Choose from available locations (e.g., MG Road, Koramangala)

2. **Set Date & Time**
   - Pick when you want to travel
   - Default is current date/time

3. **Get Prediction**
   - Click "Predict Traffic"
   - View congestion level (Low/Medium/High)
   - See traffic factor and recommendations

4. **Interpret Results**
   - 🟢 **Low**: Smooth traffic, minimal delays
   - 🟡 **Medium**: Moderate traffic, some delays
   - 🔴 **High**: Heavy traffic, significant delays

---

## 🛠️ Available Scripts

| Script | Purpose |
|--------|---------|
| `start-servers.bat` | Start both servers automatically |
| `check-status.bat` | Check system status |
| `test-ml-integration.bat` | Test ML integration |
| `npm run dev` | Start Next.js only |
| `python api_server.py` | Start ML API only |
| `python train_model.py` | Train ML model |

---

## 📚 More Documentation

- **Troubleshooting**: `TROUBLESHOOTING.md`
- **Fix Summary**: `FIX_SUMMARY.md`
- **Integration Guide**: `INTEGRATION_COMPLETE.md`
- **ML Model Docs**: `ml_model/README.md`

---

## ✅ Success Checklist

Before using the app, ensure:

- [ ] Python 3.8+ installed
- [ ] Node.js 16+ installed
- [ ] Dependencies installed (`pip install -r requirements.txt` and `npm install`)
- [ ] Model trained (`ml_model/models/traffic_model.pkl` exists)
- [ ] ML API server running (port 5000)
- [ ] Next.js frontend running (port 3000)
- [ ] Can access http://localhost:3000 in browser
- [ ] Can access http://localhost:5000/health in browser

---

## 🎉 You're Ready!

Everything set up? Great! Now:

1. Open http://localhost:3000
2. Select a location
3. Pick a date/time
4. Click "Predict Traffic"
5. View your AI-powered traffic prediction!

---

**Need Help?** Check `TROUBLESHOOTING.md` for detailed solutions to common issues.
