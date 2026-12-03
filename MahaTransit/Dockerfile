# Stage 1: Frontend build
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN VITE_API_URL="/" npm run build

# Stage 2: C++17 Transit Engine build
FROM gcc:13-bookworm AS cpp-builder
WORKDIR /app/algorithm-engine
COPY algorithm-engine/ ./
RUN mkdir -p build && g++ -std=c++17 -O2 -Wall -Wextra -Iinclude \
    src/TransitNetwork.cpp src/Raptor.cpp src/CSA.cpp src/TimeDependentDijkstra.cpp src/main.cpp \
    -o build/mahatransit_engine

# Stage 3: Runtime
FROM python:3.12-slim AS runtime
WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ ./backend/
COPY data/ ./data/
COPY --from=cpp-builder /app/algorithm-engine/build/mahatransit_engine ./algorithm-engine/build/mahatransit_engine
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist
ENV MAHATRANSI_ENGINE_PATH=/app/algorithm-engine/build/mahatransit_engine
ENV MAHATRANSI_FRONTEND_DIST=/app/frontend/dist
ENV MAHATRANSI_SERVE_FRONTEND=1
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}", "--app-dir", "backend"]
