## Stack
- backend with FastAPI
- frontend with React + Typescript (built with Vite)

## Running with Docker
- at root, run:
```bash
docker-compose up --build
```
- (this takes ~200 seconds first time on my computer)

## Viewing
- API will be live on `localhost:8000`
- Swagger UI will be available on `localhost:8000/docs`, allowing live testing of endpoints
- Frontend will be live on `localhost:5173`
- Note: hot reloading of React Frontend should work for development, even when running in Docker