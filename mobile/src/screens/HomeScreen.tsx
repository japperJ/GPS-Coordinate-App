import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Device from 'expo-device';
import { useLocation, LocationData } from '../hooks/useLocation';
import { sendCoordinates, healthCheck } from '../services/api';
import { COLORS, LOCATION_CONFIG } from '../config/constants';

const HomeScreen: React.FC = () => {
  const { location, errorMsg, isLoading, hasPermission, getCurrentLocation } = useLocation();
  const [isSending, setIsSending] = useState(false);
  const [lastSentLocation, setLastSentLocation] = useState<{ latitude: number; longitude: number; timestamp: string; accuracy: number | null } | null>(null);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    checkServerHealth();
  }, []);

  const checkServerHealth = async () => {
    const isHealthy = await healthCheck();
    setServerStatus(isHealthy ? 'online' : 'offline');
  };

  const handleSendLocation = async () => {
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Please grant location permission to send coordinates.');
      return;
    }

    setIsSending(true);

    try {
      const currentLocation = await getCurrentLocation();
      
      if (!currentLocation) {
        Alert.alert('Error', 'Could not get current location. Please try again.');
        return;
      }

      if (currentLocation.accuracy && currentLocation.accuracy > LOCATION_CONFIG.minimumAccuracy) {
        Alert.alert(
          'Low Accuracy Warning',
          `Accuracy is ±${Math.round(currentLocation.accuracy)}m which is poor.\n\nFor best results:\n• Go outside\n• Wait for GPS fix\n• Move away from tall buildings\n\nSend anyway?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Send Anyway', 
              onPress: () => sendToServer(currentLocation) 
            }
          ]
        );
        return;
      }

      await sendToServer(currentLocation);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send location';
      Alert.alert('Error', `Failed to send location: ${message}`);
    } finally {
      setIsSending(false);
    }
  };

  const sendToServer = async (currentLocation: LocationData) => {
    const deviceId = Device.modelName || Device.osName || 'unknown-device';
    
    const response = await sendCoordinates({
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      deviceId,
      metadata: {
        platform: Platform.OS,
        deviceModel: Device.modelName,
        osVersion: Device.osVersion,
        accuracy: currentLocation.accuracy,
        accuracyLevel: currentLocation.accuracyLevel,
      },
    });

    if (response.success) {
      setLastSentLocation({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        timestamp: response.timestamp,
        accuracy: currentLocation.accuracy,
      });
      Alert.alert('Success', `Location sent successfully!\nID: ${response.id}`);
    }
  };

  const formatCoordinate = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '---';
    return value.toFixed(6);
  };

  const getAccuracyColor = (accuracy: number | null): string => {
    if (accuracy === null) return COLORS.textSecondary;
    if (accuracy <= 20) return COLORS.success;
    if (accuracy <= 100) return COLORS.warning;
    return COLORS.error;
  };

  const getAccuracyLabel = (accuracy: number | null): string => {
    if (accuracy === null) return 'Unknown';
    if (accuracy <= 20) return 'Excellent';
    if (accuracy <= 100) return 'Good';
    return 'Poor';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>GPS Tracker</Text>
          <Text style={styles.subtitle}>Treasure Hunt & Tour Guide</Text>
        </View>

        <View style={[styles.statusBadge, serverStatus === 'online' ? styles.statusOnline : serverStatus === 'offline' ? styles.statusOffline : styles.statusChecking]}>
          <Text style={styles.statusText}>
            Server: {serverStatus === 'checking' ? 'Checking...' : serverStatus}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Location</Text>
          
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Getting GPS fix...</Text>
            </View>
          ) : errorMsg ? (
            <Text style={styles.errorText}>{errorMsg}</Text>
          ) : location ? (
            <View style={styles.coordinatesContainer}>
              <View style={styles.coordinateRow}>
                <Text style={styles.coordinateLabel}>Latitude:</Text>
                <Text style={styles.coordinateValue}>{formatCoordinate(location.latitude)}</Text>
              </View>
              <View style={styles.coordinateRow}>
                <Text style={styles.coordinateLabel}>Longitude:</Text>
                <Text style={styles.coordinateValue}>{formatCoordinate(location.longitude)}</Text>
              </View>
              {location.accuracy && (
                <>
                  <View style={styles.coordinateRow}>
                    <Text style={styles.coordinateLabel}>Accuracy:</Text>
                    <View style={styles.accuracyContainer}>
                      <Text style={[styles.coordinateValue, { color: getAccuracyColor(location.accuracy) }]}>
                        ±{Math.round(location.accuracy)}m
                      </Text>
                      <View style={[styles.accuracyBadge, { backgroundColor: getAccuracyColor(location.accuracy) }]}>
                        <Text style={styles.accuracyBadgeText}>{getAccuracyLabel(location.accuracy)}</Text>
                      </View>
                    </View>
                  </View>
                  {location.accuracy > 100 && (
                    <View style={styles.warningBox}>
                      <Text style={styles.warningText}>
                        ⚠️ Low accuracy. Go outside for better GPS signal.
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          ) : (
            <Text style={styles.placeholderText}>Press "Get Location" to retrieve GPS coordinates</Text>
          )}
        </View>

        {lastSentLocation && (
          <View style={[styles.card, styles.successCard]}>
            <Text style={styles.cardTitle}>Last Sent Location</Text>
            <View style={styles.coordinatesContainer}>
              <View style={styles.coordinateRow}>
                <Text style={styles.coordinateLabel}>Latitude:</Text>
                <Text style={styles.coordinateValue}>{formatCoordinate(lastSentLocation.latitude)}</Text>
              </View>
              <View style={styles.coordinateRow}>
                <Text style={styles.coordinateLabel}>Longitude:</Text>
                <Text style={styles.coordinateValue}>{formatCoordinate(lastSentLocation.longitude)}</Text>
              </View>
              {lastSentLocation.accuracy && (
                <View style={styles.coordinateRow}>
                  <Text style={styles.coordinateLabel}>Accuracy:</Text>
                  <Text style={[styles.coordinateValue, { color: getAccuracyColor(lastSentLocation.accuracy) }]}>
                    ±{Math.round(lastSentLocation.accuracy)}m
                  </Text>
                </View>
              )}
              <Text style={styles.timestampText}>
                Sent: {new Date(lastSentLocation.timestamp).toLocaleString()}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={getCurrentLocation}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Text style={styles.secondaryButtonText}>Get Location</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.primaryButton, (!hasPermission || isSending) && styles.buttonDisabled]}
            onPress={handleSendLocation}
            disabled={!hasPermission || isSending}
          >
            {isSending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Send to Server</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Accuracy Guide:</Text>
          <View style={styles.accuracyLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
              <Text style={styles.legendText}>Excellent (±0-20m) - Best for treasure hunt</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
              <Text style={styles.legendText}>Good (±20-100m) - OK for tour guide</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.error }]} />
              <Text style={styles.legendText}>Poor (±100m+) - Try going outside</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statusBadge: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 20,
  },
  statusOnline: {
    backgroundColor: COLORS.success,
  },
  statusOffline: {
    backgroundColor: COLORS.error,
  },
  statusChecking: {
    backgroundColor: COLORS.textSecondary,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  successCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  coordinatesContainer: {
    gap: 8,
  },
  coordinateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coordinateLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  coordinateValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  accuracyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accuracyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  accuracyBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  warningBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
  },
  warningText: {
    color: '#E65100',
    fontSize: 12,
  },
  timestampText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
    textAlign: 'center',
  },
  placeholderText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  buttonContainer: {
    gap: 12,
    marginTop: 8,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  secondaryButton: {
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  infoContainer: {
    marginTop: 24,
    paddingHorizontal: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  accuracyLegend: {
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});

export default HomeScreen;
