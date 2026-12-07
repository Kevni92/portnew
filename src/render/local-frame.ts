import { Matrix4, Vector3 } from 'three';
import type { Object3D } from 'three';
import { geographicPosition } from './coordinates';
import { earthRadiusKm } from './map-view';

// Local +x points east, +y is altitude in meters, and -z points north.
export function locateInMeters(object: Object3D, latitude: number, longitude: number): void {
  const up = geographicPosition(latitude, longitude);
  const north = geographicPosition(latitude + 90, longitude);
  const east = new Vector3().crossVectors(north, up);
  object.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(east, up, north.negate()));
  object.position.copy(up);
  object.scale.setScalar(1 / (earthRadiusKm * 1000));
}
