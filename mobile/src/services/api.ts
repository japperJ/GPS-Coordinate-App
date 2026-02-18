import axios from 'axios';
import { API_URL } from '../config/constants';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export interface CoordinatePayload {
  latitude: number;
  longitude: number;
  deviceId?: string;
  metadata?: Record<string, unknown>;
}

export interface CoordinateResponse {
  success: boolean;
  id: string;
  timestamp: string;
}

export interface CoordinatesListResponse {
  coordinates: Array<{
    id: string;
    latitude: number;
    longitude: number;
    deviceId?: string;
    createdAt: string;
  }>;
  count: number;
}

export const sendCoordinates = async (payload: CoordinatePayload): Promise<CoordinateResponse> => {
  const response = await api.post<CoordinateResponse>('/api/coordinates', payload);
  return response.data;
};

export const getCoordinates = async (limit = 10): Promise<CoordinatesListResponse> => {
  const response = await api.get<CoordinatesListResponse>('/api/coordinates', {
    params: { limit },
  });
  return response.data;
};

export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await api.get('/health');
    return response.data.status === 'ok';
  } catch {
    return false;
  }
};

export default api;
