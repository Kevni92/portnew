import { Group, Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Vector2, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { HistoricalPort } from '../data/ports';
import { facesCamera, geographicPosition } from './coordinates';

interface LabelBounds { left: number; top: number; right: number; bottom: number }

export function createPortLayer(
  ports: readonly HistoricalPort[],
  labels: HTMLElement,
  onSelect: (port: HistoricalPort) => void,
) {
  const group = new Group();
  const geometry = new SphereGeometry(1, 10, 8);
  const material = new MeshBasicMaterial({ color: '#ebc481', depthTest: false });
  const selectedMaterial = new MeshBasicMaterial({ color: '#fff3ce', depthTest: false });
  const raycaster = new Raycaster();
  const screenPosition = new Vector3();
  const markers = ports.map((port) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(geographicPosition(port.latitude, port.longitude, 1.000012));
    mesh.renderOrder = 2;
    group.add(mesh);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'port-label';
    label.textContent = port.name;
    label.setAttribute('aria-pressed', 'false');
    label.hidden = true;
    label.addEventListener('click', () => onSelect(port));
    labels.append(label);
    return { port, mesh, label, labelWidth: 0, x: 0, y: 0 };
  });
  const portByMesh = new Map(markers.map(({ mesh, port }) => [mesh, port] as const));
  let hits: typeof markers[number][] = [];

  function update(camera: PerspectiveCamera, width: number, height: number, selectedId: string, spanKm: number): void {
    const markerMinimum = spanKm > 12800 ? 2 : 1;
    const labelMinimum = spanKm > 11000 ? 3 : spanKm > 4800 ? 2 : 1;
    const candidateLabels = [];
    const unitsPerPixel = 2 * Math.tan(camera.fov * Math.PI / 360) / height;
    hits = [];

    for (const marker of markers) {
      const { port, mesh, label } = marker;
      const selected = port.id === selectedId;
      if (label.classList.contains('is-selected') !== selected) {
        label.classList.toggle('is-selected', selected);
        label.setAttribute('aria-pressed', String(selected));
        marker.labelWidth = 0;
      }
      screenPosition.copy(mesh.position).project(camera);
      const x = (screenPosition.x + 1) * width / 2;
      const y = (1 - screenPosition.y) * height / 2;
      const inViewport = screenPosition.z >= -1 && screenPosition.z <= 1
        && x >= 0 && x <= width && y >= 0 && y <= height;
      mesh.visible = facesCamera(mesh.position, camera.position) && inViewport
        && (selected || port.importance >= markerMinimum);
      if (!mesh.visible) {
        label.hidden = true;
        continue;
      }

      mesh.material = selected ? selectedMaterial : material;
      mesh.scale.setScalar(camera.position.distanceTo(mesh.position) * unitsPerPixel * (selected ? 5 : 4));
      marker.x = x;
      marker.y = y;
      hits.push(marker);
      if (selected || port.importance >= labelMinimum) candidateLabels.push({ marker, selected });
      else label.hidden = true;
    }

    candidateLabels.sort((a, b) => Number(b.selected) - Number(a.selected)
      || b.marker.port.importance - a.marker.port.importance);
    const occupied: LabelBounds[] = [];
    for (const { marker: { label, x, y }, marker } of candidateLabels) {
      if (!marker.labelWidth) {
        label.hidden = false;
        marker.labelWidth = label.offsetWidth;
      }
      const left = Math.min(Math.max(5, x + 7), Math.max(5, width - marker.labelWidth - 5));
      const top = y > 30 ? y - 27 : y + 7;
      const bounds = { left, top, right: left + marker.labelWidth, bottom: top + Math.max(26, label.offsetHeight) };
      if (bounds.bottom > height || occupied.some((other) =>
        bounds.left < other.right + 3 && bounds.right + 3 > other.left
        && bounds.top < other.bottom + 3 && bounds.bottom + 3 > other.top)) {
        label.hidden = true;
        continue;
      }

      occupied.push(bounds);
      label.style.transform = `translate(${left}px, ${top}px)`;
      label.hidden = false;
    }
  }

  function pick(camera: PerspectiveCamera, x: number, y: number, width: number, height: number,
    hitRadius = 12): HistoricalPort | undefined {
    raycaster.setFromCamera(new Vector2(2 * x / width - 1, 1 - 2 * y / height), camera);
    const hit = raycaster.intersectObjects(hits.map((marker) => marker.mesh), false)[0];
    if (hit && hit.object instanceof Mesh) return portByMesh.get(hit.object);

    let closest: HistoricalPort | undefined;
    let distance = hitRadius;
    for (const marker of hits) {
      const offset = Math.hypot(x - marker.x, y - marker.y);
      if (offset >= distance) continue;
      distance = offset;
      closest = marker.port;
    }
    return closest;
  }

  return { group, update, pick };
}
