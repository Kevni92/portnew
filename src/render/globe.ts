import {
  Color,
  Group,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  BufferGeometry,
} from 'three';

const GRID_RADIUS = 1.005;
const GRID_SEGMENTS = 120;

function createGrid(): Group {
  const grid = new Group();
  const material = new LineBasicMaterial({ color: new Color('#418c8b') });

  for (let latitude = -75; latitude <= 75; latitude += 15) {
    const radians = (latitude * Math.PI) / 180;
    const ringRadius = GRID_RADIUS * Math.cos(radians);
    const height = GRID_RADIUS * Math.sin(radians);
    const points = Array.from({ length: GRID_SEGMENTS }, (_, index) => {
      const angle = (index * 2 * Math.PI) / GRID_SEGMENTS;
      return new Vector3(ringRadius * Math.cos(angle), height, ringRadius * Math.sin(angle));
    });
    grid.add(new LineLoop(new BufferGeometry().setFromPoints(points), material));
  }

  for (let longitude = 0; longitude < 180; longitude += 15) {
    const radians = (longitude * Math.PI) / 180;
    const points = Array.from({ length: GRID_SEGMENTS }, (_, index) => {
      const angle = (index * 2 * Math.PI) / GRID_SEGMENTS;
      const horizontal = GRID_RADIUS * Math.sin(angle);
      return new Vector3(
        horizontal * Math.cos(radians),
        GRID_RADIUS * Math.cos(angle),
        horizontal * Math.sin(radians),
      );
    });
    grid.add(new LineLoop(new BufferGeometry().setFromPoints(points), material));
  }

  return grid;
}

export function mountGlobe(canvas: HTMLCanvasElement, onAvailability: (available: boolean) => void): void {
  let renderer: WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) {
      onAvailability(false);
      return;
    }
    renderer = new WebGLRenderer({ canvas, context });
  } catch {
    onAvailability(false);
    return;
  }

  const scene = new Scene();
  const camera = new OrthographicCamera();
  camera.position.z = 4;
  const globe = new Group();
  globe.add(
    new Mesh(new SphereGeometry(1, 64, 32), new MeshBasicMaterial({ color: '#14363c' })),
    createGrid(),
  );
  globe.rotation.set(0.25, 0.12, -0.3);
  scene.add(globe);

  const viewport = canvas.parentElement;
  if (!viewport) return;

  const render = () => {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height || canvas.hidden) return;
    const aspect = width / height;
    const halfHeight = Math.max(1.23, 1.23 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  let frame: number | undefined;
  const scheduleRender = () => {
    if (frame !== undefined) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      render();
    });
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    onAvailability(false);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    onAvailability(true);
    scheduleRender();
  });

  new ResizeObserver(scheduleRender).observe(viewport);
  onAvailability(true);
  scheduleRender();
}
