import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Coordinate, CreateCoordinateRequest, CoordinateResponse, CoordinatesListResponse } from '../types';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { latitude, longitude, deviceId, metadata }: CreateCoordinateRequest = req.body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ 
        success: false, 
        error: 'latitude and longitude are required and must be numbers' 
      });
    }

    if (latitude < -90 || latitude > 90) {
      return res.status(400).json({ 
        success: false, 
        error: 'latitude must be between -90 and 90' 
      });
    }

    if (longitude < -180 || longitude > 180) {
      return res.status(400).json({ 
        success: false, 
        error: 'longitude must be between -180 and 180' 
      });
    }

    const result = await query(
      `INSERT INTO locations (latitude, longitude, device_id, metadata) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, created_at`,
      [latitude, longitude, deviceId || null, JSON.stringify(metadata || {})]
    );

    const row = result.rows[0];
    const response: CoordinateResponse = {
      success: true,
      id: row.id,
      timestamp: row.created_at.toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error saving coordinate:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 1000);
    const offset = parseInt(req.query.offset as string) || 0;

    const result = await query(
      `SELECT id, latitude, longitude, device_id, metadata, created_at 
       FROM locations 
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const coordinates: Coordinate[] = result.rows.map((row) => ({
      id: row.id,
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      deviceId: row.device_id,
      metadata: row.metadata,
      createdAt: row.created_at,
    }));

    const response: CoordinatesListResponse = {
      coordinates,
      count: coordinates.length,
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching coordinates:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, latitude, longitude, device_id, metadata, created_at 
       FROM locations 
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Coordinate not found' });
    }

    const row = result.rows[0];
    const coordinate: Coordinate = {
      id: row.id,
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      deviceId: row.device_id,
      metadata: row.metadata,
      createdAt: row.created_at,
    };

    res.json({ success: true, coordinate });
  } catch (error) {
    console.error('Error fetching coordinate:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

export default router;
