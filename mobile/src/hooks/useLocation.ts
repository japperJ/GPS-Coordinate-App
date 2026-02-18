import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { LOCATION_CONFIG } from '../config/constants';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
  accuracyLevel: 'excellent' | 'good' | 'poor' | 'unknown';
}

export interface UseLocationResult {
  location: LocationData | null;
  errorMsg: string | null;
  isLoading: boolean;
  hasPermission: boolean;
  requestPermission: () => Promise<boolean>;
  getCurrentLocation: () => Promise<LocationData | null>;
}

const getAccuracyLevel = (accuracy: number | null): 'excellent' | 'good' | 'poor' | 'unknown' => {
  if (accuracy === null) return 'unknown';
  if (accuracy <= 20) return 'excellent';
  if (accuracy <= 100) return 'good';
  return 'poor';
};

const getWebLocation = (): Promise<LocationData> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
          accuracyLevel: getAccuracyLevel(position.coords.accuracy),
        });
      },
      (error) => {
        let message = 'Failed to get location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Location permission denied. Please allow location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location unavailable. Try moving to a different area.';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out. Please try again.';
            break;
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,  // Force GPS if available
        timeout: 30000,            // Wait up to 30 seconds
        maximumAge: 0,             // Don't use cached location
      }
    );
  });
};

export const useLocation = (): UseLocationResult => {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      if (!navigator.geolocation) {
        setErrorMsg('Geolocation not supported by this browser');
        return false;
      }
      setHasPermission(true);
      return true;
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      setHasPermission(granted);
      
      if (!granted) {
        setErrorMsg('Location permission denied. Please enable it in settings.');
      } else {
        setErrorMsg(null);
      }
      
      return granted;
    } catch (error) {
      setErrorMsg('Failed to request location permission');
      return false;
    }
  }, []);

  useEffect(() => {
    requestPermission();
  }, [requestPermission]);

  const getCurrentLocation = useCallback(async (): Promise<LocationData | null> => {
    if (!hasPermission) {
      const granted = await requestPermission();
      if (!granted) return null;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      let locationData: LocationData;

      if (Platform.OS === 'web') {
        locationData = await getWebLocation();
      } else {
        const result = await Location.getCurrentPositionAsync({
          accuracy: LOCATION_CONFIG.accuracy,
        });

        locationData = {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          accuracy: result.coords.accuracy,
          timestamp: result.timestamp,
          accuracyLevel: getAccuracyLevel(result.coords.accuracy),
        };
      }

      if (locationData.accuracy && locationData.accuracy > LOCATION_CONFIG.minimumAccuracy) {
        console.warn(`Low accuracy warning: ±${Math.round(locationData.accuracy)}m`);
      }

      setLocation(locationData);
      return locationData;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get location';
      setErrorMsg(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [hasPermission, requestPermission]);

  return {
    location,
    errorMsg,
    isLoading,
    hasPermission,
    requestPermission,
    getCurrentLocation,
  };
};

export default useLocation;
