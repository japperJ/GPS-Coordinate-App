# GPS Coordinate App

Mobile app for Android and iOS that captures GPS coordinates and sends them to a backend server. Built for treasure hunt and tour guide applications.

## Architecture

```
┌─────────────────┐     HTTPS/REST     ┌─────────────────┐
│  React Native   │ ─────────────────► │  Node.js API    │
│  Mobile App     │ ◄───────────────── │  (Docker)       │
│  (Android/iOS)  │                    │                 │
└─────────────────┘                    └────────┬────────┘
                                                │
                                         ┌──────▼──────┐
                                         │  PostgreSQL │
                                         │  (Docker)   │
                                         └─────────────┘
```

## Prerequisites

- Node.js 20+
- Docker Desktop
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- For physical device testing: Expo Go app
- For emulator testing: Android Studio (Android) or Xcode (iOS)

## Quick Start

### 1. Start the Backend

```bash
# Using npm scripts (recommended)
npm run backend:up

# Or directly
docker-compose up --build
```

The API will be available at `http://localhost:3000`

### 2. Test the Backend (Optional)

```bash
# Check server health
npm run test:health

# Start interactive test client
npm run test:client
```

### 3. Install & Run Mobile App

```bash
# Install all dependencies
npm run install:all

# Or just mobile
cd mobile && npm install

# Start Expo
npm run mobile:start
# Or: cd mobile && npx expo start
```

### 4. Run on Device/Emulator

| Platform | How to Run |
|----------|------------|
| **Android Emulator** | Press `a` in Expo CLI or `npm run mobile:android` |
| **iOS Simulator** | Press `i` in Expo CLI or `npm run mobile:ios` |
| **Physical Device** | Scan QR with Expo Go app |

## Platform-Specific Configuration

The app automatically detects your platform and uses the correct API URL:

| Platform | Default URL | Notes |
|----------|-------------|-------|
| Android Emulator | `http://10.0.2.2:3000` | Special IP for host machine |
| iOS Simulator | `http://localhost:3000` | Uses localhost directly |
| Physical Device | `http://192.168.1.100:3000` | **Update this to your IP** |

### For Physical Device Testing

Find your computer's local IP:

```bash
# Windows
ipconfig

# macOS/Linux
ifconfig
```

Update `mobile/src/config/constants.ts`:

```typescript
const PHYSICAL_DEVICE_URL = 'http://YOUR_LOCAL_IP:3000';
```

Or set environment variable:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.100:3000 npx expo start
```

## Test Client Script

The `scripts/test-client.js` lets you test the backend without a mobile app.

### Quick Commands

```bash
npm run test:health      # Check server health
npm run test:client      # Interactive mode
npm run test:send        # Send random coordinates
npm run test:list        # List stored coordinates
npm run test:continuous  # Send coordinates every 5 seconds
```

### Full Usage

```bash
node scripts/test-client.js <command> [options]

Commands:
  interactive, i    Start interactive mode
  send              Send GPS coordinates
  list              List stored coordinates
  health            Check server health

Send Options:
  --lat <number>    Latitude (-90 to 90)
  --lon <number>    Longitude (-180 to 180)
  --random          Generate random coordinates
  --interval <sec>  Send every N seconds (continuous mode)
  --count <n>       Stop after N coordinates
  --device <id>     Custom device ID

List Options:
  --limit <n>       Number to fetch (default: 10)
```

### Examples

```bash
# Interactive mode (guided prompts)
node scripts/test-client.js interactive

# Send specific coordinates
node scripts/test-client.js send --lat 55.676098 --lon 12.568337

# Send random coordinates
node scripts/test-client.js send --random

# Continuous mode - send every 5 seconds
node scripts/test-client.js send --random --interval 5

# Continuous with limit - send 10 coordinates every 3 seconds
node scripts/test-client.js send --random --interval 3 --count 10

# List last 20 coordinates
node scripts/test-client.js list --limit 20

# Test against different server
API_URL=http://192.168.1.100:3000 node scripts/test-client.js health
```

## NPM Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run backend:up` | Start Docker containers (build if needed) |
| `npm run backend:down` | Stop Docker containers |
| `npm run backend:logs` | View API logs |
| `npm run backend:db` | Connect to PostgreSQL |
| `npm run mobile:start` | Start Expo dev server |
| `npm run mobile:android` | Start on Android emulator |
| `npm run mobile:ios` | Start on iOS simulator |
| `npm run test:client` | Interactive test client |
| `npm run test:health` | Quick health check |
| `npm run test:send` | Send random coordinates |
| `npm run test:list` | List stored coordinates |
| `npm run test:continuous` | Continuous coordinate sending |
| `npm run install:all` | Install all dependencies |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/api/coordinates` | Save GPS coordinates |
| GET | `/api/coordinates` | List coordinates |
| GET | `/api/coordinates/:id` | Get single coordinate |

### Example: Save Coordinates

```bash
curl -X POST http://localhost:3000/api/coordinates \
  -H "Content-Type: application/json" \
  -d '{
    "latitude": 55.676098,
    "longitude": 12.568337,
    "deviceId": "test-device-001"
  }'
```

### Example: Get Coordinates

```bash
curl http://localhost:3000/api/coordinates?limit=10
```

## Project Structure

```
gps-app/
├── backend/                    # Node.js API
│   ├── src/
│   │   ├── index.ts           # Express server
│   │   ├── routes/
│   │   │   └── coordinates.ts # API endpoints
│   │   ├── db/
│   │   │   └── index.ts       # PostgreSQL connection
│   │   └── types/
│   │       └── index.ts       # TypeScript types
│   ├── Dockerfile
│   └── package.json
│
├── mobile/                     # React Native app
│   ├── src/
│   │   ├── screens/
│   │   │   └── HomeScreen.tsx # Main screen
│   │   ├── services/
│   │   │   └── api.ts         # API client
│   │   ├── hooks/
│   │   │   └── useLocation.ts # GPS hook
│   │   └── config/
│   │       └── constants.ts   # App config
│   ├── App.tsx
│   └── package.json
│
├── scripts/
│   └── test-client.js         # Backend test client
│
├── docker-compose.yml
├── package.json               # Root scripts
└── README.md
```

## Troubleshooting

### "Network request failed" on mobile

| Platform | Solution |
|----------|----------|
| Android Emulator | Should work automatically with `10.0.2.2` |
| iOS Simulator | Should work automatically with `localhost` |
| Physical Device | Update `PHYSICAL_DEVICE_URL` to your IP |

- Ensure phone and computer are on the same WiFi network
- Check Windows Firewall allows port 3000

### Location permission denied

- Go to phone Settings > Apps > Expo Go > Permissions
- Enable Location permission

### Docker won't start

- Ensure Docker Desktop is running
- Check no other service is using port 3000 or 5432

### Android Emulator GPS not working

In Android Studio:
1. Open emulator
2. Click "..." (Extended Controls)
3. Go to "Location"
4. Set coordinates and click "Send"

### iOS Simulator GPS not working

In Xcode simulator:
1. Features > Location > Custom Location
2. Set coordinates

## Future Features

- [ ] Map view with saved locations
- [ ] Treasure hunt game mode
- [ ] Tour guide content (POI info, audio)
- [ ] User authentication
- [ ] Admin web panel
- [ ] Push notifications
- [ ] Offline mode with sync

## License

MIT
