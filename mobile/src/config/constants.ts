import { Platform } from 'react-native';
import Constants from 'expo-constants';

const ANDROID_EMULATOR_URL = 'http://10.0.2.2:3002';
const IOS_SIMULATOR_URL = 'http://localhost:3002';
const WEB_URL = 'http://localhost:3002';
const PHYSICAL_DEVICE_URL = 'http://192.168.0.12:3002';

const getApiUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl;

  if (Platform.OS === 'web') {
    return WEB_URL;
  }
  
  const isDevice = Constants.isDevice;
  
  if (Platform.OS === 'android') {
    return isDevice ? PHYSICAL_DEVICE_URL : ANDROID_EMULATOR_URL;
  }
  
  if (Platform.OS === 'ios') {
    return isDevice ? PHYSICAL_DEVICE_URL : IOS_SIMULATOR_URL;
  }
  
  return PHYSICAL_DEVICE_URL;
};

export const API_URL = getApiUrl();

export const API_URLS = {
  androidEmulator: ANDROID_EMULATOR_URL,
  iosSimulator: IOS_SIMULATOR_URL,
  web: WEB_URL,
  physicalDevice: PHYSICAL_DEVICE_URL,
};

export const COLORS = {
  primary: '#2196F3',
  primaryDark: '#1976D2',
  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  background: '#F5F5F5',
  card: '#FFFFFF',
  text: '#212121',
  textSecondary: '#757575',
  border: '#E0E0E0',
};

export const LOCATION_CONFIG = {
  accuracy: 1,
  minimumAccuracy: 100,
  timeInterval: 5000,
  distanceInterval: 10,
};
