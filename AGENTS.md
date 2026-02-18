# Agent Instructions

This file contains instructions for AI agents working on this GPS Coordinate App.

## Project Overview

Mobile app (React Native + Expo) + Backend (Node.js + Docker + PostgreSQL) for treasure hunt and tour guide applications. Users send GPS coordinates to a backend server.

## Tech Stack

| Component | Technology |
|-----------|------------|
| Mobile | React Native, Expo 50, TypeScript |
| Backend | Node.js 20, Express, TypeScript |
| Database | PostgreSQL 16 (Docker) |
| API Port | 3002 |

## Commands

### Backend
```bash
docker-compose up --build    # Start backend + database
docker-compose down          # Stop containers
docker-compose logs -f api   # View API logs
```

### Mobile
```bash
cd mobile && npm start              # Start Expo
cd mobile && npx expo start --web   # Web version
```

### Testing
```bash
node scripts/test-client.js interactive   # Interactive test client
node scripts/test-client.js health        # Check server health
node scripts/test/test-client.js list     # List stored coordinates
```

## Code Style

- No comments unless explicitly requested
- Use TypeScript strict mode
- Follow existing file patterns
- Keep functions small and focused

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/coordinates` | Save GPS coordinates |
| GET | `/api/coordinates` | List coordinates |
| GET | `/api/coordinates/:id` | Get single coordinate |

## Database Schema

```sql
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  device_id VARCHAR(255),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://postgres:postgres@db:5432/gps_app
PORT=3002
NODE_ENV=development
```

### Mobile (expo)
```
EXPO_PUBLIC_API_URL=http://192.168.0.12:3002
```

## Platform-Specific Notes

| Platform | API URL | Notes |
|----------|---------|-------|
| Web | `http://localhost:3002` | Browser geolocation |
| Android Emulator | `http://10.0.2.2:3002` | Special IP for host |
| iOS Simulator | `http://localhost:3002` | Direct localhost |
| Physical Device | `http://192.168.0.12:3002` | Update to your IP |

## GPS Accuracy Levels

Located in `mobile/src/config/constants.ts`:
- Level 1 = Highest (treasure hunt)
- Level 3 = Balanced (tour guide)
- Level 5 = Passive (battery saving)

## Before Committing

1. Run `npm run build` in backend (TypeScript check)
2. Test API with `node scripts/test-client.js health`
3. Ensure Docker containers are running for integration tests

## Future Features (Not Yet Implemented)

- [ ] Map view with saved locations
- [ ] Treasure hunt game mode
- [ ] Tour guide content (POI info, audio)
- [ ] User authentication
- [ ] Admin web panel
- [ ] Push notifications
- [ ] Offline mode with sync
