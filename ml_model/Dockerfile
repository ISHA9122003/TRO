# Dockerfile for ML Traffic Prediction API
FROM python:3.9-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application files
COPY data_processor.py .
COPY traffic_predictor.py .
COPY api_server.py .
COPY models/ ./models/

# Expose port
EXPOSE 5000

# Set environment variables
ENV FLASK_APP=api_server.py
ENV PYTHONUNBUFFERED=1

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD python -c "import requests; requests.get('http://localhost:5000/health')"

# Run the application
CMD ["python", "api_server.py"]
