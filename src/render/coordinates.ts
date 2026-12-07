import { MathUtils, Vector3 } from 'three';

/** Matches SphereGeometry's UVs and the equirectangular texture, with 0° at the center. */
export function geographicPosition(latitude: number, longitude: number, radius = 1): Vector3 {
  const phi = MathUtils.degToRad(latitude);
  const lambda = MathUtils.degToRad(longitude);
  const horizontal = radius * Math.cos(phi);
  return new Vector3(horizontal * Math.cos(lambda), radius * Math.sin(phi), -horizontal * Math.sin(lambda));
}

export function facesCamera(point: Vector3, observer: Vector3): boolean {
  return point.dot(observer) > point.lengthSq();
}
