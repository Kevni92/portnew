import {
  Group,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { PerspectiveCamera } from 'three';
import type { HistoricalPort } from '../data/ports';
import { facesCamera, geographicPosition } from './coordinates';

interface LabelBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const markerRadius = 1.006;

export function createPortLayer(ports: readonly HistoricalPort[], labels: HTMLElement) {
  const group = new Group();
  const geometry = new SphereGeometry(1, 10, 8);
  const material = new MeshBasicMaterial({ color: '#ebc481' });
  const selectedMaterial = new MeshBasicMaterial({ color: '#fff3ce' });
  const raycaster = new Raycaster();
  const screenPosition = new Vector3();
  const markers = ports.map((port) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(geographicPosition(port.latitude, port.longitude, markerRadius));
    group.add(mesh);

    const label = document.createElement('span');
    label.className = 'port-label';
    label.textContent = port.name;
    label.hidden = true;
    labels.append(label);
    return { port, mesh, label, labelWidth: 0 };
  });
  const portByMesh = new Map(markers.map(({ mesh, port }) => [mesh, port] as const));
  let hits: typeof markers[number]['mesh'][] = [];

  function update(camera: PerspectiveCamera, width: number, height: number, selectedId: string): void {
    const viewDistance = camera.position.length();
    const markerMinimum = viewDistance > 4.5 ? 2 : 1;
    const labelMinimum = viewDistance > 3.8 ? 3 : viewDistance > 2.45 ? 2 : 1;
    const candidateLabels = [];
    const unitsPerPixel = 2 * Math.tan(camera.fov * Math.PI / 360) / height;
    hits = [];

    for (const marker of markers) {
      const { port, mesh, label } = marker;
      const selected = port.id === selectedId;
      if (label.classList.contains('is-selected') !== selected) {
        label.classList.toggle('is-selected', selected);
        marker.labelWidth = 0;
      }
      const visible = facesCamera(mesh.position, camera.position);
      screenPosition.copy(mesh.position).project(camera);
      const x = (screenPosition.x + 1) * width / 2;
      const y = (1 - screenPosition.y) * height / 2;
      const inViewport = screenPosition.z >= -1 && screenPosition.z <= 1
        && x >= 0 && x <= width && y >= 0 && y <= height;
      mesh.visible = visible && inViewport && (selected || port.importance >= markerMinimum);
      label.hidden = true;
      if (!mesh.visible) continue;

      mesh.material = selected ? selectedMaterial : material;
      mesh.scale.setScalar(camera.position.distanceTo(mesh.position) * unitsPerPixel * (selected ? 5 : 3.5));
      hits.push(mesh);
      if (selected || port.importance >= labelMinimum) candidateLabels.push({ marker, x, y, selected });
    }

    candidateLabels.sort((a, b) => Number(b.selected) - Number(a.selected)
      || b.marker.port.importance - a.marker.port.importance);
    const occupied: LabelBounds[] = [];
    for (const { marker, x, y, selected } of candidateLabels) {
      const { label } = marker;
      if (!marker.labelWidth) {
        label.hidden = false;
        marker.labelWidth = label.offsetWidth;
        label.hidden = true;
      }
      const left = Math.min(Math.max(4, x + 7), Math.max(4, width - marker.labelWidth - 4));
      const top = y > 22 ? y - 22 : y + 6;
      const bounds = { left, top, right: left + marker.labelWidth, bottom: top + 18 };
      if (bounds.bottom > height || occupied.some((other) =>
        bounds.left < other.right + 3 && bounds.right + 3 > other.left
        && bounds.top < other.bottom + 3 && bounds.bottom + 3 > other.top)) continue;

      occupied.push(bounds);
      label.style.transform = `translate(${left}px, ${top}px)`;
      label.hidden = false;
    }
  }

  function pick(camera: PerspectiveCamera, ndc: Vector2): HistoricalPort | undefined {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hits, false)[0];
    if (hit && hit.object instanceof Mesh) return portByMesh.get(hit.object);
    return undefined;
  }

  return { group, update, pick };
}
