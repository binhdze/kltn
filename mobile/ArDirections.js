import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Linking, Modal, Platform, Pressable,
  SafeAreaView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { cameraMagneticBearing, correctCameraHeading, directionTo, distanceKm, getCoordinates } from './geo';

/** @typedef {import('./geo').Coordinates} Coordinates */
/** @typedef {Coordinates & { accuracy: number | null }} PositionFix */
/** @typedef {{ remove: () => void }} Subscription */

export const supportsArDirections = Platform.OS === 'android' || Platform.OS === 'ios';
const SpatialAr = supportsArDirections && requireOptionalNativeModule('VinTravelSpatialAr')
  ? requireNativeView('VinTravelSpatialAr') : null;
// Core Motion reports gravity toward the ground, Android reports the supporting acceleration.
const upSign = Platform.OS === 'ios' ? -1 : 1;
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

/**
 * @param {PositionFix | null} fix
 * @param {import('./geo').CameraHeading | null} heading
 * @param {Coordinates} destination
 * @param {boolean} waiting
 */
function guidanceFor(fix, heading, destination, waiting) {
  if (!fix) {
    return { message: waiting ? 'Đang lấy vị trí GPS…' : 'Chưa lấy được vị trí. Hãy ra nơi thoáng hoặc mở bản đồ.' };
  }

  const km = distanceKm(fix.latitude, fix.longitude, destination.latitude, destination.longitude);
  const meters = km * 1000;
  const distance = km < 1 ? `${Math.round(meters)} m` : `${decimal.format(km)} km`;
  if (fix.accuracy != null && fix.accuracy > 100) {
    return { message: 'Tín hiệu GPS yếu. Hãy ra nơi thoáng hoặc mở bản đồ.' };
  }
  if (meters <= Math.max(15, fix.accuracy ?? 0)) {
    return { distance, message: 'Bạn đang ở gần điểm đến', arrived: true };
  }
  if (!heading) {
    return { distance, message: waiting ? 'Hướng camera về phía trước…' : 'Chưa xác định được hướng camera. Hãy dựng điện thoại hoặc mở bản đồ.' };
  }

  const angle = directionTo(fix, destination, heading.degrees);
  const absolute = Math.abs(angle);
  let message = 'Điểm đến ở phía trước';
  if (absolute >= 150) message = 'Điểm đến ở phía sau';
  else if (absolute > 15) message = angle > 0 ? 'Xoay điện thoại sang phải' : 'Xoay điện thoại sang trái';
  return { angle, distance, message, approximate: heading.approximate };
}

/** @param {{ icon: React.ComponentProps<typeof Ionicons>['name'], title: string, action?: string, onPress?: () => void, busy?: boolean }} props */
function ArNotice({ icon, title, action, onPress, busy }) {
  return (
    <View style={styles.notice}>
      <Ionicons name={icon} color="#91BCFF" size={36} />
      <Text style={styles.noticeText}>{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onPress} disabled={busy} style={styles.permissionButton}>
          {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{action}</Text>}
        </Pressable>
      ) : null}
    </View>
  );
}

/** @param {{ destination: Coordinates }} props */
function LiveDirections({ destination }) {
  const [camera, requestCamera, getCamera] = useCameraPermissions();
  const [location, requestLocation, getLocation] = Location.useForegroundPermissions();
  const [foreground, setForeground] = useState(() => !AppState.currentState || AppState.currentState === 'active');
  const [requesting, setRequesting] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const [cameraFailed, setCameraFailed] = useState(false);
  const [mode, setMode] = useState(SpatialAr ? 'spatial' : 'compass');
  const [anchorRequest, setAnchorRequest] = useState(0);
  const [tracking, setTracking] = useState(/** @type {{status: string, anchored?: boolean, x?: number, y?: number}} */ ({ status: 'scanning' }));
  const [fix, setFix] = useState(/** @type {PositionFix | null} */ (null));
  const [bearing, setBearing] = useState(/** @type {number | null} */ (null));
  const [compass, setCompass] = useState(/** @type {Location.LocationHeadingObject | null} */ (null));
  const [waiting, setWaiting] = useState(true);
  const mounted = useRef(false);
  const permissionGranted = Boolean(camera?.granted && location?.granted);
  const running = permissionGranted && foreground && !cameraFailed;

  useEffect(() => {
    mounted.current = true;
    const listener = AppState.addEventListener('change', (state) => {
      const active = state === 'active';
      setForeground(active);
      if (active) {
        setTracking({ status: 'scanning' });
        getCamera().catch(() => {});
        getLocation().catch(() => {});
      }
    });
    return () => {
      mounted.current = false;
      listener.remove();
    };
  }, [getCamera, getLocation]);

  useEffect(() => {
    if (!running) return undefined;
    let active = true;
    /** @type {Subscription[]} */
    const subscriptions = [];
    /** @param {Subscription} subscription */
    const keep = (subscription) => {
      if (active) subscriptions.push(subscription);
      else subscription.remove();
    };
    setFix(null);
    setBearing(null);
    setCompass(null);
    setWaiting(true);
    const timer = setTimeout(() => setWaiting(false), 12000);

    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 2, timeInterval: 1000 },
      ({ coords }) => {
        if (!active) return;
        const coordinates = getCoordinates(coords);
        if (coordinates) setFix({ ...coordinates, accuracy: coords.accuracy });
      },
      () => { if (active) setWaiting(false); }
    ).then(keep).catch(() => { if (active) setWaiting(false); });

    Location.watchHeadingAsync(
      (sample) => { if (active) setCompass(sample); },
    ).then(keep).catch(() => {});

    Promise.all([Accelerometer.isAvailableAsync(), Magnetometer.isAvailableAsync()])
      .then(([hasAccelerometer, hasMagnetometer]) => {
        if (!active) return;
        if (!hasAccelerometer || !hasMagnetometer) {
          setWaiting(false);
          return;
        }
        Accelerometer.setUpdateInterval(120);
        Magnetometer.setUpdateInterval(120);
        /** @type {import('./geo').SensorVector | null} */
        let acceleration = null;
        keep(Accelerometer.addListener((sample) => { acceleration = sample; }));
        keep(Magnetometer.addListener((field) => {
          if (active && acceleration) setBearing(cameraMagneticBearing(acceleration, field, upSign));
        }));
      })
      .catch(() => { if (active) setWaiting(false); });

    return () => {
      active = false;
      clearTimeout(timer);
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [running]);

  async function enableAr() {
    setRequesting(true);
    setPermissionError('');
    try {
      const cameraResult = camera?.granted ? camera : await requestCamera();
      if (cameraResult.granted && mounted.current && !location?.granted) await requestLocation();
    } catch {
      if (mounted.current) setPermissionError('Không kiểm tra được quyền thiết bị. Hãy thử lại hoặc mở bản đồ.');
    } finally {
      if (mounted.current) setRequesting(false);
    }
  }

  if (!permissionGranted) {
    const blocked = !camera?.granted && camera?.canAskAgain === false
      || !location?.granted && location?.canAskAgain === false;
    return (
      <ArNotice
        icon="camera-outline"
        title={permissionError || 'Cho phép camera và vị trí để xem hướng đến điểm này.'}
        action={blocked ? 'Mở cài đặt quyền' : 'Cho phép camera và vị trí'}
        onPress={blocked ? () => Linking.openSettings().catch(() => {
          if (mounted.current) setPermissionError('Hãy mở Cài đặt của điện thoại và cấp quyền cho VinTravel.');
        }) : enableAr}
        busy={requesting}
      />
    );
  }

  if (cameraFailed && mode === 'compass') {
    return <ArNotice icon="camera-outline" title="Không mở được camera. Hãy thử lại hoặc mở bản đồ."
      action="Thử lại camera" onPress={() => setCameraFailed(false)} />;
  }

  if (!foreground) return null;

  const guidance = guidanceFor(fix, correctCameraHeading(bearing, compass), destination, waiting);
  const spatial = mode === 'spatial' && SpatialAr;
  const markerVisible = spatial && tracking.status === 'tracking'
    && Number.isFinite(tracking.x) && Number.isFinite(tracking.y);
  const spatialUnavailable = ['unsupported', 'unavailable', 'install_required'].includes(tracking.status);
  const switchMode = () => {
    setCameraFailed(false);
    setTracking({ status: 'scanning' });
    setMode((current) => current === 'spatial' ? 'compass' : 'spatial');
  };
  const spatialMessage = guidance.arrived ? guidance.message : tracking.status !== 'tracking'
    ? 'Di chuyển camera chậm để nhận diện không gian.'
    : !tracking.anchored ? (guidance.angle == null ? guidance.message : 'Đang đặt mốc vào không gian…')
      : markerVisible ? 'Đi theo hướng mốc để tới điểm đến.' : guidance.message;
  return (
    <View style={styles.cameraFrame}>
      {spatial ? (
        <SpatialAr style={StyleSheet.absoluteFill} bearing={guidance.angle ?? null} anchorRequest={anchorRequest}
          onTracking={({ nativeEvent }) => setTracking(nativeEvent)} />
      ) : (
        <CameraView style={StyleSheet.absoluteFill} facing="back" onMountError={() => setCameraFailed(true)} />
      )}
      {spatial && markerVisible && !guidance.arrived ? (
        <View pointerEvents="none" accessibilityLabel="Mốc chỉ hướng"
          style={[styles.spatialMarker, { left: `${tracking.x * 100}%`, top: `${tracking.y * 100}%` }]}>
          <Ionicons name="location" color="#fff" size={38} />
        </View>
      ) : null}
      {spatial && spatialUnavailable ? (
        <View style={styles.unavailable}>
          <ArNotice icon="cube-outline"
            title={tracking.status === 'install_required' ? 'Cập nhật Google Play Services for AR để đặt mốc trong không gian.'
              : 'Phiên AR không gian chưa chạy được trên thiết bị này.'}
            action={tracking.status === 'install_required' ? 'Mở Google Play' : 'Dùng camera và la bàn'}
            onPress={tracking.status === 'install_required'
              ? () => Linking.openURL('https://play.google.com/store/apps/details?id=com.google.ar.core').catch(switchMode)
              : switchMode} />
        </View>
      ) : (
      <View pointerEvents="none" style={[styles.cameraShade, spatial && styles.spatialShade]}>
        {!spatial || (!markerVisible && tracking.anchored && !guidance.arrived) ? <View style={[styles.compass, spatial && styles.spatialCompass]}>
          {guidance.angle != null ? (
            <View style={{ transform: [{ rotate: `${guidance.angle}deg` }] }}>
              <Ionicons name="arrow-up" size={66} color="#FFFFFF" />
            </View>
          ) : (
            <Ionicons name={guidance.arrived ? 'location' : 'compass-outline'} size={55} color="#91BCFF" />
          )}
        </View> : null}
        <View style={styles.directionCard}>
          <Text style={styles.directionText}>{spatial ? spatialMessage : guidance.message}</Text>
          {guidance.distance ? <Text style={styles.distance}>{guidance.distance} đường chim bay</Text> : null}
          {guidance.approximate ? <Text style={styles.distance}>Hướng ước lượng từ la bàn</Text> : null}
        </View>
      </View>)}
      {SpatialAr ? <View style={styles.arActions} pointerEvents="box-none">
        <Pressable accessibilityRole="button" style={styles.arAction} onPress={switchMode}>
          <Text style={styles.buttonText}>{spatial ? 'Camera + la bàn' : 'AR không gian'}</Text>
        </Pressable>
        {spatial && tracking.anchored && guidance.angle != null ? (
          <Pressable accessibilityRole="button" style={styles.arAction} onPress={() => setAnchorRequest((value) => value + 1)}>
            <Text style={styles.buttonText}>Đặt lại mốc</Text>
          </Pressable>
        ) : null}
      </View> : null}
    </View>
  );
}

/** @param {{ destination: Coordinates, name: string, onClose: () => void, onOpenMaps: () => void }} props */
export default function ArDirections({ destination, name, onClose, onOpenMaps }) {
  if (!supportsArDirections) return null;
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng AR" onPress={onClose} style={styles.close}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>Chỉ hướng bằng AR</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.viewport}>
          <LiveDirections destination={destination} />
        </View>
        <View style={styles.footer}>
          <Text style={styles.destination}>{name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Mở tuyến đường trên bản đồ"
            onPress={onOpenMaps} style={styles.mapsButton}>
            <Ionicons name="map-outline" size={19} color="#FFFFFF" />
            <Text style={styles.buttonText}>Mở tuyến đường trên bản đồ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A1B3D' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#203558' },
  headerSpacer: { width: 44 },
  title: { flex: 1, textAlign: 'center', color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  viewport: { flex: 1, marginHorizontal: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: '#10274A' },
  notice: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 20 },
  noticeText: { textAlign: 'center', color: '#DFE9F9', fontSize: 16, lineHeight: 23 },
  permissionButton: { paddingHorizontal: 18, paddingVertical: 12, minHeight: 46, borderRadius: 13, backgroundColor: '#0A68FF', justifyContent: 'center' },
  cameraFrame: { flex: 1 },
  cameraShade: { flex: 1, backgroundColor: 'rgba(7,20,44,0.23)', alignItems: 'center', justifyContent: 'center', gap: 18, padding: 14 },
  spatialShade: { justifyContent: 'flex-end', backgroundColor: 'transparent', paddingBottom: 68 },
  spatialCompass: { width: 88, height: 88, borderRadius: 44 },
  spatialMarker: { position: 'absolute', width: 54, height: 54, marginLeft: -27, marginTop: -27, borderRadius: 27,
    backgroundColor: '#0A68FF', borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  unavailable: { ...StyleSheet.absoluteFillObject, backgroundColor: '#10274A' },
  arActions: { position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  arAction: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 14, backgroundColor: '#203558' },
  compass: { width: 124, height: 124, borderRadius: 62, borderColor: '#91BCFF', borderWidth: 2, backgroundColor: 'rgba(10,58,144,0.83)', alignItems: 'center', justifyContent: 'center' },
  directionCard: { borderRadius: 16, backgroundColor: 'rgba(8,22,49,0.93)', alignItems: 'center', gap: 5, paddingHorizontal: 15, paddingVertical: 12 },
  directionText: { color: '#FFFFFF', textAlign: 'center', fontSize: 16, fontWeight: '700' },
  distance: { color: '#C4DCFF', textAlign: 'center', fontSize: 13 },
  footer: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, gap: 10 },
  destination: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  mapsButton: { minHeight: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, backgroundColor: '#0A68FF' },
  buttonText: { color: '#FFFFFF', textAlign: 'center', fontSize: 14, fontWeight: '800' },
});
