import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db';
import coordinatesRouter from './routes/coordinates';
import { HealthResponse } from './types';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req: Request, res: Response) => {
  const response: HealthResponse = {
    status: 'ok',
    timestamp: new Date().toISOString(),
  };
  res.json(response);
});

app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'GPS Coordinates API',
    version: '1.0.0',
    endpoints: {
      'POST /api/coordinates': 'Save GPS coordinates',
      'GET /api/coordinates': 'List all coordinates',
      'GET /api/coordinates/:id': 'Get specific coordinate',
      'GET /health': 'Health check',
    },
  });
});

app.use('/api/coordinates', coordinatesRouter);

const startServer = async () => {
  try {
    await initDb();
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`API docs: http://localhost:${PORT}/`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
