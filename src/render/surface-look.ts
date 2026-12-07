import type { MeshPhongMaterial, Texture } from 'three';

export interface SurfaceClock {
  seconds: { value: number };
  span: { value: number };
}

export interface CoastLayer {
  texture: Texture;
  ready: { value: number };
  distanceReady: { value: number };
}

const materialFunctions = /* glsl */ `
float mapHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float mapNoise(vec3 point) {
  vec3 cell = floor(point);
  vec3 f = fract(point);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(mapHash(cell), mapHash(cell + vec3(1,0,0)), f.x),
        mix(mapHash(cell + vec3(0,1,0)), mapHash(cell + vec3(1,1,0)), f.x), f.y),
    mix(mix(mapHash(cell + vec3(0,0,1)), mapHash(cell + vec3(1,0,1)), f.x),
        mix(mapHash(cell + vec3(0,1,1)), mapHash(cell + vec3(1,1,1)), f.x), f.y), f.z);
}
float mapGrain(float scale) {
  vec3 point = vMapPoint * scale;
  float footprint = max(length(dFdx(point)), length(dFdy(point)));
  if (footprint > 1.05) return 0.0;
  return (mapNoise(point) - 0.5) * (1.0 - smoothstep(0.35, 1.05, footprint));
}
float filteredWave(float phase) {
  return sin(phase) * (1.0 - smoothstep(0.32, 2.1, fwidth(phase)));
}
vec3 oceanSurface(vec3 world, vec3 normalView, vec3 viewDirection) {
  vec3 deepBlue = vec3(0.0050, 0.0150, 0.0330);
  float reflection = pow(1.0 - clamp(dot(normalView, viewDirection), 0.0, 1.0), 3.2);
  if (mapSpan > 700.0) return deepBlue + vec3(0.005, 0.010, 0.017) * reflection;

  vec3 p = (world - vec3(0.6077, 0.7925, -0.0486)) * 6371000.0;
  float crossWarp = mapNoise(p * 0.015 + vec3(9.4, 1.7, 5.2)) - 0.5;
  float swellWarp = mapNoise(p * 0.008 + vec3(3.1, 5.7, 0.9)) - 0.5;
  float gust = mapNoise(p * 0.023 + vec3(0.0, mapSeconds * 0.08, 0.0));
  float crossSwell = filteredWave(dot(p, vec3(0.18, 0.12, -0.25)) + crossWarp * 4.2 - mapSeconds * 1.5);
  float swell = filteredWave(dot(p, vec3(-0.15, 0.32, -0.38)) + crossSwell * 0.9 + swellWarp * 5.1 - mapSeconds * 2.4);
  float ripple = filteredWave(dot(p, vec3(0.53, -0.42, 0.76)) + swell * 1.1 + crossWarp * 3.2 + mapSeconds * 3.5);
  float fine = filteredWave(dot(p, vec3(-1.3, 0.52, 1.53)) + ripple * 0.8 - mapSeconds * 4.1);
  float lightBands = (0.25 * swell + 0.15 * crossSwell + 0.12 * ripple + 0.06 * fine) * (0.65 + gust * 0.65);
  float sparkle = pow(max(0.0, (swell * 0.37 + ripple * 0.36 + fine * 0.2)), 3.5) * gust;
  return deepBlue * (1.16 + lightBands)
    + vec3(0.018, 0.029, 0.045) * reflection
    + vec3(0.029, 0.062, 0.092) * sparkle;
}
`;

export function applySurfaceLook(material: MeshPhongMaterial, landMask: Texture, clock: SurfaceClock, coast?: CoastLayer): void {
  material.customProgramCacheKey = () => coast ? 'portnew-coastal-surface' : 'portnew-world-surface';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.overviewLand = { value: landMask };
    shader.uniforms.mapSeconds = clock.seconds;
    shader.uniforms.mapSpan = clock.span;
    if (coast) {
      shader.uniforms.nearCoast = { value: coast.texture };
      shader.uniforms.coastReady = coast.ready;
      shader.uniforms.shoreDistanceReady = coast.distanceReady;
    }

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vMapPoint;
${coast ? 'attribute vec2 coastUv; varying vec2 vCoast;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vMapPoint = position;
${coast ? 'vCoast = coastUv;' : ''}`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D overviewLand;
uniform float mapSeconds;
uniform float mapSpan;
varying vec3 vMapPoint;
${coast ? 'uniform sampler2D nearCoast; uniform float coastReady; uniform float shoreDistanceReady; varying vec2 vCoast;' : ''}
${materialFunctions}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float bakedLand = texture2D(overviewLand, vMapUv).r;
float landCoverage = smoothstep(0.32, 0.68, bakedLand);
float shoreMeters = -1000.0;
float beachRegion = 0.0;
vec3 landColor = diffuseColor.rgb;
${coast ? `
vec2 coastSample = texture2D(nearCoast, vCoast).rg;
float signedDistance = (coastSample.g * 255.0 - 128.0) / 127.0;
shoreMeters = signedDistance * abs(signedDistance) * 250.0;
float edge = max(0.95, fwidth(shoreMeters) * 0.74);
float coastCoverage = mix(smoothstep(0.28, 0.72, coastSample.r),
  smoothstep(-edge, edge, shoreMeters), shoreDistanceReady);
landCoverage = mix(landCoverage, coastCoverage, coastReady);
shoreMeters = mix(-1000.0, shoreMeters, shoreDistanceReady * coastReady);

float lon = fract(vMapUv.x) * 360.0 - 180.0;
float lat = vMapUv.y * 180.0 - 90.0;
float holland = smoothstep(51.5, 52.15, lat) * (1.0 - smoothstep(52.8, 53.1, lat))
  * smoothstep(3.9, 4.35, lon) * (1.0 - smoothstep(5.18, 5.38, lon));
beachRegion = holland * (1.0 - smoothstep(4.62, 4.72, lon)) * shoreDistanceReady * coastReady;
landColor = mix(vec3(0.082, 0.112, 0.048), landColor, smoothstep(0.15, 0.93, bakedLand));
landColor *= 1.0 + mapGrain(4600.0) * 0.21 + mapGrain(72000.0) * 0.27 + mapGrain(530000.0) * 0.17;

vec2 meters = vec2((lon - 4.90) * 67700.0, (lat - 52.37) * 111200.0);
vec2 strips = mat2(0.945, -0.327, 0.327, 0.945) * meters;
float row = floor(strips.y / 38.0);
float offset = mapHash(vec3(row, 3.1, 5.7)) * 91.0;
vec2 parcel = vec2((strips.x + offset) / 123.0, strips.y / 38.0);
parcel += (vec2(mapNoise(vec3(meters * 0.013, 8.3)), mapNoise(vec3(meters * 0.011, 1.1))) - 0.5) * 0.16;
vec2 border = min(fract(parcel), 1.0 - fract(parcel));
float plot = mapHash(vec3(floor(parcel), 6.7));
float rowsVisible = holland * (1.0 - smoothstep(14.0, 72.0, mapSpan));
float hedgeWidth = max(0.075, max(fwidth(parcel.x), fwidth(parcel.y)));
float fields = rowsVisible * (1.0 - smoothstep(0.15, 0.7, hedgeWidth))
  * mix(1.0, smoothstep(105.0, 200.0, shoreMeters), beachRegion);
vec3 meadow = mix(vec3(0.095, 0.134, 0.052), vec3(0.177, 0.177, 0.074), plot);
float hedge = (1.0 - smoothstep(0.015, 0.05 + hedgeWidth * 0.65, min(border.x, border.y))) * fields;
landColor = mix(landColor, meadow, fields * 0.57) * (1.0 - 0.18 * hedge);

float duneBlend = beachRegion * (1.0 - smoothstep(38.0, 189.0, shoreMeters));
float sandWidth = 34.0 + 34.0 * mapGrain(54000.0);
float sandBand = beachRegion * (1.0 - smoothstep(sandWidth - 8.0, sandWidth + 12.0, shoreMeters));
float sandyNoise = mapGrain(160000.0) * 1.4 + mapGrain(900000.0) * 0.6;
vec3 dune = mix(vec3(0.12, 0.138, 0.060), vec3(0.297, 0.245, 0.137), 0.48 + sandyNoise * 0.44);
vec3 sand = mix(vec3(0.214, 0.162, 0.086), vec3(0.433, 0.362, 0.217), smoothstep(1.0, 24.0, shoreMeters));
landColor = mix(mix(landColor, dune, duneBlend * 0.69), sand * (1.0 + sandyNoise * 0.22), sandBand);
` : ''}
diffuseColor.rgb = landColor;
`)
      .replace('#include <opaque_fragment>', `
vec3 radial = normalize(mat3(viewMatrix) * vMapPoint);
vec3 water = oceanSurface(vMapPoint, radial, normalize(vViewPosition));
${coast ? `
if (shoreMeters > -77.0) {
  float depthShading = beachRegion * (1.0 - smoothstep(0.0, 70.0, abs(shoreMeters)));
  water = mix(water, vec3(0.012, 0.041, 0.057), depthShading * 0.34);
  float breaking = abs(shoreMeters + 7.8 + 4.5 * sin(mapSeconds * 1.9 + mapGrain(260000.0) * 6.6));
  float foam = (1.0 - smoothstep(0.7, 3.2 + fwidth(shoreMeters), breaking))
    * smoothstep(-28.0, -2.0, shoreMeters) * beachRegion;
  float foamFlecks = 0.45 + 0.5 * mapGrain(800000.0);
  water += vec3(0.17, 0.20, 0.19) * foam * foamFlecks * (1.0 - smoothstep(9.0, 27.0, mapSpan));
}
` : ''}
outgoingLight = mix(water, outgoingLight, landCoverage);
#include <opaque_fragment>
`);
  };
}
