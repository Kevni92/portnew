import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';

export function paintSpace(canvas: HTMLCanvasElement, width: number, height: number, ratio: number): void {
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const backdrop = context.createRadialGradient(width * 0.52, height * 0.45, 70,
    width * 0.52, height * 0.45, Math.max(width, height) * 0.62);
  backdrop.addColorStop(0, '#0b111c');
  backdrop.addColorStop(1, '#030509');
  context.fillStyle = backdrop;
  context.fillRect(0, 0, width, height);

  let seed = 193781;
  function sample(): number {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const count = Math.ceil(115 * width * height / 850000);
  for (let i = 0; i < count; i += 1) {
    const x = sample() * width;
    const y = sample() * height;
    const brightness = sample();
    const radius = 0.32 + brightness ** 4 * 0.66;
    context.fillStyle = `rgba(198,216,248,${0.20 + brightness ** 2 * 0.53})`;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    if (brightness > 0.965) {
      const glow = context.createRadialGradient(x, y, 0, x, y, 4.2);
      glow.addColorStop(0, '#a3c6ff40');
      glow.addColorStop(1, '#a3c6ff00');
      context.fillStyle = glow;
      context.fillRect(x - 5, y - 5, 10, 10);
    }
  }
}

export function createAtmosphere() {
  const material = new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 1 } },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vDirection;
      void main() {
        vec4 transformed = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vDirection = -transformed.xyz;
        gl_Position = projectionMatrix * transformed;
      }`,
    fragmentShader: `
      uniform float strength;
      varying vec3 vNormalView;
      varying vec3 vDirection;
      void main() {
        float angle = abs(dot(normalize(vNormalView), normalize(vDirection)));
        float rim = pow(1.0 - angle, 4.0);
        gl_FragColor = vec4(vec3(0.22, 0.43, 0.75), rim * 0.59 * strength);
        #include <colorspace_fragment>
      }`,
  });
  const shell = new Mesh(new SphereGeometry(1.024, 128, 64), material);
  shell.renderOrder = 1;
  return shell;
}
