#!/usr/bin/env node

const readline = require('readline');
const https = require('https');
const http = require('http');

const API_URL = process.env.API_URL || 'http://localhost:3002';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const client = url.protocol === 'https:' ? https : http;
    
    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function healthCheck() {
  console.log('\n🏥 Checking server health...');
  try {
    const response = await makeRequest('GET', '/health');
    if (response.status === 200 && response.data.status === 'ok') {
      console.log('✅ Server is ONLINE');
      console.log(`   Timestamp: ${response.data.timestamp}`);
      return true;
    } else {
      console.log('❌ Server responded with unexpected status');
      return false;
    }
  } catch (error) {
    console.log(`❌ Server is OFFLINE: ${error.message}`);
    console.log(`   Make sure to run: docker-compose up`);
    return false;
  }
}

async function sendCoordinates(lat, lon, deviceId = null, metadata = {}) {
  const payload = {
    latitude: lat,
    longitude: lon,
    deviceId: deviceId || `test-client-${Date.now()}`,
    metadata,
  };

  console.log(`\n📍 Sending coordinates...`);
  console.log(`   Latitude: ${lat}`);
  console.log(`   Longitude: ${lon}`);
  console.log(`   Device ID: ${payload.deviceId}`);

  try {
    const response = await makeRequest('POST', '/api/coordinates', payload);
    if (response.status === 201 && response.data.success) {
      console.log('✅ Coordinates saved successfully!');
      console.log(`   ID: ${response.data.id}`);
      console.log(`   Timestamp: ${response.data.timestamp}`);
      return response.data;
    } else {
      console.log('❌ Failed to save coordinates');
      console.log(`   Status: ${response.status}`);
      console.log(`   Error: ${JSON.stringify(response.data)}`);
      return null;
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    return null;
  }
}

function generateRandomCoordinates() {
  const lat = (Math.random() * 180 - 90).toFixed(6);
  const lon = (Math.random() * 360 - 180).toFixed(6);
  return { lat: parseFloat(lat), lon: parseFloat(lon) };
}

async function listCoordinates(limit = 10) {
  console.log(`\n📋 Fetching last ${limit} coordinates...`);
  try {
    const response = await makeRequest('GET', `/api/coordinates?limit=${limit}`);
    if (response.status === 200) {
      const { coordinates, count } = response.data;
      console.log(`✅ Found ${count} coordinates:\n`);
      
      coordinates.forEach((coord, index) => {
        console.log(`   ${index + 1}. ID: ${coord.id}`);
        console.log(`      Lat: ${coord.latitude}, Lon: ${coord.longitude}`);
        console.log(`      Device: ${coord.deviceId || 'N/A'}`);
        console.log(`      Time: ${coord.createdAt}`);
        console.log('');
      });
      return coordinates;
    } else {
      console.log('❌ Failed to fetch coordinates');
      return null;
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    return null;
  }
}

async function continuousMode(interval, count = null) {
  console.log(`\n🔄 Starting continuous mode...`);
  console.log(`   Interval: ${interval} seconds`);
  if (count) console.log(`   Count: ${count} coordinates`);
  console.log('   Press Ctrl+C to stop\n');

  let sent = 0;
  const sendOne = async () => {
    const { lat, lon } = generateRandomCoordinates();
    await sendCoordinates(lat, lon, 'continuous-test-client', {
      mode: 'continuous',
      batch: sent + 1,
    });
    sent++;
    
    if (count && sent >= count) {
      console.log(`\n✅ Sent ${sent} coordinates. Done!`);
      rl.close();
      return;
    }
    
    console.log(`   Next in ${interval} seconds...\n`);
    setTimeout(sendOne, interval * 1000);
  };

  await sendOne();
}

async function interactiveMode() {
  console.log('\n🎮 Interactive Mode');
  console.log('==================\n');

  while (true) {
    console.log('Options:');
    console.log('  1. Send specific coordinates');
    console.log('  2. Send random coordinates');
    console.log('  3. List stored coordinates');
    console.log('  4. Check server health');
    console.log('  5. Exit\n');

    const choice = await question('Choose option (1-5): ');

    switch (choice.trim()) {
      case '1': {
        const latInput = await question('Enter latitude (-90 to 90): ');
        const lonInput = await question('Enter longitude (-180 to 180): ');
        const lat = parseFloat(latInput);
        const lon = parseFloat(lonInput);

        if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
          console.log('❌ Invalid coordinates. Please enter valid numbers.');
          break;
        }

        await sendCoordinates(lat, lon);
        break;
      }
      case '2': {
        const { lat, lon } = generateRandomCoordinates();
        await sendCoordinates(lat, lon);
        break;
      }
      case '3': {
        const limitInput = await question('How many? (default 10): ');
        const limit = parseInt(limitInput) || 10;
        await listCoordinates(limit);
        break;
      }
      case '4': {
        await healthCheck();
        break;
      }
      case '5': {
        console.log('\n👋 Goodbye!');
        rl.close();
        return;
      }
      default:
        console.log('❌ Invalid option. Please choose 1-5.');
    }
    console.log('\n---\n');
  }
}

function printHelp() {
  console.log(`
GPS Coordinate Test Client
==========================

Usage: node scripts/test-client.js <command> [options]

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
  --count <n>       Stop after N coordinates (with --interval)
  --device <id>     Custom device ID

List Options:
  --limit <n>       Number of coordinates to fetch (default: 10)

Environment:
  API_URL           Backend URL (default: http://localhost:3000)

Examples:
  node scripts/test-client.js interactive
  node scripts/test-client.js send --lat 55.676 --lon 12.568
  node scripts/test-client.js send --random
  node scripts/test-client.js send --random --interval 5 --count 10
  node scripts/test-client.js list --limit 20
  node scripts/test-client.js health
  API_URL=http://192.168.1.100:3000 node scripts/test-client.js health
`);
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    printHelp();
    rl.close();
    return;
  }

  const command = args[0];

  const getArg = (name, defaultValue = null) => {
    const index = args.indexOf(name);
    return index !== -1 && index + 1 < args.length ? args[index + 1] : defaultValue;
  };

  const hasArg = (name) => args.includes(name);

  switch (command) {
    case 'interactive':
    case 'i':
      await interactiveMode();
      break;

    case 'health':
      await healthCheck();
      rl.close();
      break;

    case 'list':
      const limit = parseInt(getArg('--limit', '10'));
      await listCoordinates(limit);
      rl.close();
      break;

    case 'send': {
      const hasRandom = hasArg('--random');
      const interval = parseInt(getArg('--interval', '0'));
      const count = getArg('--count') ? parseInt(getArg('--count')) : null;
      const deviceId = getArg('--device');

      if (hasRandom && interval > 0) {
        await continuousMode(interval, count);
      } else if (hasRandom) {
        const { lat, lon } = generateRandomCoordinates();
        await sendCoordinates(lat, lon, deviceId);
        rl.close();
      } else {
        const lat = parseFloat(getArg('--lat'));
        const lon = parseFloat(getArg('--lon'));

        if (isNaN(lat) || isNaN(lon)) {
          console.log('❌ Error: --lat and --lon are required (or use --random)');
          console.log('   Example: node scripts/test-client.js send --lat 55.676 --lon 12.568');
          rl.close();
          return;
        }

        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
          console.log('❌ Error: Invalid coordinate range');
          console.log('   Latitude must be between -90 and 90');
          console.log('   Longitude must be between -180 and 180');
          rl.close();
          return;
        }

        await sendCoordinates(lat, lon, deviceId);
        rl.close();
      }
      break;
    }

    default:
      console.log(`❌ Unknown command: ${command}`);
      console.log('   Run with --help for usage information');
      rl.close();
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  rl.close();
  process.exit(1);
});
