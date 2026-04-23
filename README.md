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

## Development

### Migrating Types
- running `npm run generate-api-types` will migrate types defined on the backend (by Pydantic) to the Typescript types on the frontend, at 1src/types/api.ts`
- other types are derived from these via Zod, so will need updating via the bridge file, eg `src/types/schema.ts`