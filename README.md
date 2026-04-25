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

## Usage

- App comes pre-populated with 4 Users across 3 roles. 2 Doctors are added to show different medical reports for the same patient.
- To log in as these users, use the following credentials:

Role | email | password
---------|----------|---------
 Doctor (1) | `doctor@placient.com` | `doctor123`
 Doctor (2) | `doctor2@placient.com` | `doctor456`
 Pharmacist | `pharmacist@placient.com` | `pharma123`
 Admin | `admin@placient.com` | `admin123`

 ## System Design Document

 - see the accompanying pdf `placient-system-design.pdf` for an overview of the deployed system and technical choices made