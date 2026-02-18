export interface Coordinate {
  id: string;
  latitude: number;
  longitude: number;
  deviceId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface CreateCoordinateRequest {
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
  coordinates: Coordinate[];
  count: number;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
}
