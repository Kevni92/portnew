export const earthRadiusKm = 6371;
export const overviewSpanKm = 9800;
export const minimumSpanKm = 0.35;
export const maximumSpanKm = 16500;
export const terrainSpanKm = 2300;

const radiansPerDegree = Math.PI / 180;
const minimumCameraAltitude = 0.012;
const baseHalfFieldOfView = 19 * radiansPerDegree;

export interface MapView {
  latitude: number;
  longitude: number;
  spanKm: number;
}

export interface GeoBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export function zoomSpan(spanKm: number, factor: number): number {
  return Math.max(minimumSpanKm, Math.min(maximumSpanKm, spanKm * factor));
}

export function panView(view: MapView, deltaX: number, deltaY: number, referencePixels: number): MapView {
  const scale = view.spanKm / (earthRadiusKm * radiansPerDegree * Math.max(1, referencePixels));
  const latitude = Math.max(-89.5, Math.min(89.5, view.latitude + deltaY * scale));
  const longitude = view.longitude - deltaX * scale / Math.max(0.012, Math.cos(view.latitude * radiansPerDegree));
  return { ...view, latitude, longitude: wrapLongitude(longitude) };
}

export function wrapLongitude(longitude: number): number {
  return ((longitude + 180) % 360 + 360) % 360 - 180;
}

export function cameraFrame(spanKm: number, width: number, height: number) {
  const aspect = width / height;
  const verticalSpan = spanKm / earthRadiusKm / Math.min(1, aspect);
  const referenceSlope = Math.tan(baseHalfFieldOfView) / Math.min(1, aspect);
  const altitude = Math.max(minimumCameraAltitude, verticalSpan / (2 * referenceSlope));
  const tilt = Math.max(0, Math.min(1, (140 - spanKm) / 135)) * 0.84;
  const targetDistance = altitude / Math.cos(tilt);
  const fov = 2 * Math.atan(verticalSpan / (2 * targetDistance)) / radiansPerDegree;
  return { altitude, tilt, fov, aspect };
}

export function detailBounds(view: MapView, width: number, height: number, current?: GeoBounds): GeoBounds {
  const diagonal = Math.hypot(width, height) / Math.min(width, height);
  const latitudePadding = view.spanKm * diagonal * 0.89 / (earthRadiusKm * radiansPerDegree);
  const edgeLatitude = Math.min(89.7, Math.abs(view.latitude) + latitudePadding);
  const longitudePadding = Math.min(170, latitudePadding / Math.max(0.035, Math.cos(edgeLatitude * radiansPerDegree)));
  if (current) {
    const center = (current.west + current.east) / 2;
    const longitude = center + wrapLongitude(view.longitude - center);
    const enoughNorth = current.north === 90 || view.latitude + latitudePadding < current.north;
    const enoughSouth = current.south === -90 || view.latitude - latitudePadding > current.south;
    const longitudeWidth = current.east - current.west;
    const enoughLongitude = longitudeWidth >= 359.999
      || (longitude - longitudePadding > current.west && longitude + longitudePadding < current.east);
    if (enoughNorth && enoughSouth && enoughLongitude
      && current.north - current.south <= latitudePadding * 5
      && longitudeWidth <= longitudePadding * 5) return current;
  }

  const latitudeStep = 2 ** Math.floor(Math.log2(latitudePadding));
  const longitudeStep = 2 ** Math.floor(Math.log2(longitudePadding));
  const latCenter = Math.round(view.latitude / latitudeStep) * latitudeStep;
  const lonCenter = Math.round(view.longitude / longitudeStep) * longitudeStep;
  const halfLon = Math.min(180, longitudePadding + longitudeStep * 1.25);
  return {
    west: lonCenter - halfLon,
    east: lonCenter + halfLon,
    south: Math.max(-90, latCenter - (latitudePadding + latitudeStep * 1.25)),
    north: Math.min(90, latCenter + (latitudePadding + latitudeStep * 1.25)),
  };
}
