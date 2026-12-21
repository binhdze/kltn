/** @typedef {{ latitude: number, longitude: number }} Coordinates */
/** @typedef {{ x: number, y: number, z: number }} SensorVector */
/** @typedef {{ trueHeading: number, magHeading: number, accuracy: number }} CompassSample */
/** @typedef {{ degrees: number, approximate: boolean }} CameraHeading */

/** @param {number} value */
const toRadians = (value) => value * Math.PI / 180;
/** @param {number} degrees */
const normalizeAngle = (degrees) => ((degrees % 360) + 360) % 360;

/** @param {{ latitude?: unknown, longitude?: unknown } | null | undefined} value */
export function getCoordinates(value) {
  const { latitude, longitude } = value ?? {};
  if (![latitude, longitude].every((part) =>
    typeof part === 'number' || typeof part === 'string' && part.trim() !== ''
  )) return null;

  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

/** @param {number} lat1 @param {number} lng1 @param {number} lat2 @param {number} lng2 */
export function distanceKm(lat1, lng1, lat2, lng2) {
  const deltaLat = toRadians(lat2 - lat1);
  const deltaLng = toRadians(lng2 - lng1);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(deltaLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

/** @param {Coordinates} origin @param {Coordinates} destination @param {number} heading */
export function directionTo(origin, destination, heading) {
  const originLat = toRadians(origin.latitude);
  const destinationLat = toRadians(destination.latitude);
  const deltaLng = toRadians(destination.longitude - origin.longitude);
  const east = Math.sin(deltaLng) * Math.cos(destinationLat);
  const north = Math.cos(originLat) * Math.sin(destinationLat)
    - Math.sin(originLat) * Math.cos(destinationLat) * Math.cos(deltaLng);
  const bearing = normalizeAngle(Math.atan2(east, north) * 180 / Math.PI);
  return normalizeAngle(bearing - heading + 180) - 180;
}

/** @param {SensorVector} acceleration @param {SensorVector} field @param {number} upSign */
export function cameraMagneticBearing(acceleration, field, upSign) {
  const magnitude = Math.hypot(acceleration.x, acceleration.y, acceleration.z);
  if (!Number.isFinite(magnitude) || magnitude < 0.7 || magnitude > 1.3) return null;
  const upX = upSign * acceleration.x / magnitude;
  const upY = upSign * acceleration.y / magnitude;
  const upZ = upSign * acceleration.z / magnitude;
  if (Math.abs(upZ) > 0.94) return null;

  const verticalField = field.x * upX + field.y * upY + field.z * upZ;
  const northX = field.x - verticalField * upX;
  const northY = field.y - verticalField * upY;
  const northZ = field.z - verticalField * upZ;
  const horizontalField = Math.hypot(northX, northY, northZ);
  if (!Number.isFinite(horizontalField) || horizontalField < 1) return null;

  // Project the rear camera (-Z) on the horizontal north/east basis.
  const eastZ = northX * upY - northY * upX;
  return normalizeAngle(Math.atan2(-eastZ, -northZ) * 180 / Math.PI);
}

/** @param {number | null} magneticBearing @param {CompassSample | null} sample @returns {CameraHeading | null} */
export function correctCameraHeading(magneticBearing, sample) {
  if (magneticBearing == null || sample?.accuracy === 0) return null;
  const trueHeading = sample?.trueHeading;
  const magHeading = sample?.magHeading;
  const declinationKnown = typeof trueHeading === 'number' && Number.isFinite(trueHeading) && trueHeading >= 0
    && typeof magHeading === 'number' && Number.isFinite(magHeading) && magHeading >= 0;
  return {
    degrees: normalizeAngle(magneticBearing + (declinationKnown ? trueHeading - magHeading : 0)),
    approximate: !declinationKnown || sample?.accuracy === 1,
  };
}
