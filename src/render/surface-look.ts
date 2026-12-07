import type { MeshPhongMaterial, Texture } from 'three';

export interface SurfaceClock {
  seconds: { value: number };
  span: { value: number };
}

export interface SurfaceTextures {
  waveSlopes: { value: Texture };
  woodCover: { value: Texture };
  iberiaColor: { value: Texture };
  iberiaReady: { value: number };
  waveReady: { value: number };
  coverReady: { value: number };
}

export interface CoastLayer {
  texture: Texture;
  ready: { value: number };
  distanceReady: { value: number };
  texelMeters: { value: number };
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
vec3 cubicLand(sampler2D source, vec2 uv) {
  vec2 size = vec2(textureSize(source, 0));
  vec2 pixel = uv * size - 0.5;
  vec2 base = floor(pixel);
  vec2 f = fract(pixel);
  vec2 remaining = 1.0 - f;
  vec2 a = remaining * remaining * remaining / 6.0;
  vec2 b = (3.0 * f * f * f - 6.0 * f * f + 4.0) / 6.0;
  vec2 d = f * f * f / 6.0;
  vec2 c = 1.0 - a - b - d;
  vec2 left = (base - 0.5 + b / (a + b)) / size;
  vec2 right = (base + 1.5 + d / (c + d)) / size;
  vec2 weight = a + b;
  return mix(
    mix(texture2D(source, vec2(right.x, right.y)).rgb, texture2D(source, vec2(left.x, right.y)).rgb, weight.x),
    mix(texture2D(source, vec2(right.x, left.y)).rgb, texture2D(source, vec2(left.x, left.y)).rgb, weight.x),
    weight.y);
}
vec3 oceanSurface(vec3 world, vec3 viewDirection, float inland) {
  vec3 deepBlue = vec3(0.005, 0.015, 0.033);
  vec3 unperturbed = normalize(world);
  vec3 normalView = normalize(mat3(viewMatrix) * unperturbed);
  float reflection = pow(1.0 - clamp(dot(normalView, viewDirection), 0.0, 1.0), 3.2);
  if (mapSpan > 190.0 || waveReady < 0.5) return deepBlue + vec3(0.004, 0.008, 0.016) * reflection;

  vec3 p = world * 6371000.0;
  vec2 mapMeters = vec2(dot(p, vec3(0.87, 0.14, 0.46)), dot(p, vec3(-0.25, 0.96, 0.09)));
  vec2 drift = vec2(mapSeconds * 1.75, mapSeconds * 0.88);
  mat2 direction = mat2(0.53, -0.85, 0.85, 0.53);
  vec2 swell = texture2D(waveSlopes, (mapMeters + drift) / 520.0).rg - 0.5;
  vec2 wind = texture2D(waveSlopes, (direction * mapMeters - drift * 0.84) / 146.0 + swell * 0.12).rg - 0.5;
  vec2 ripples = texture2D(waveSlopes, (mapMeters - direction * drift * 1.7) / 41.0 + wind * 0.16).rg - 0.5;
  float gust = texture2D(waveSlopes, (mapMeters + drift * 0.36) / 920.0).b;
  float closeRange = 1.0 - smoothstep(25.0, 185.0, mapSpan);
  vec2 slope = (swell * 0.46 + direction * wind * 0.47 + ripples * 0.16)
    * smoothstep(0.19, 0.81, gust) * closeRange * (1.0 - inland * 0.84);
  vec3 tilted = unperturbed + vec3(0.87, 0.14, 0.46) * slope.x + vec3(-0.25, 0.96, 0.09) * slope.y;
  vec3 waterNormal = normalize(mat3(viewMatrix) * tilted);
  vec3 halfVector = normalize(viewDirection + normalize(vec3(-0.26, 0.52, 0.85)));
  float sheen = pow(max(dot(waterNormal, halfVector), 0.0), 26.0);
  float glint = pow(max(dot(waterNormal, halfVector), 0.0), 79.0) * smoothstep(0.54, 0.75, gust);
  float rippleShading = 1.1 + slope.x * 0.95 - slope.y * 0.37;
  return deepBlue * rippleShading + vec3(0.008, 0.016, 0.028) * reflection
    + (vec3(0.023, 0.039, 0.057) * sheen + vec3(0.058, 0.073, 0.09) * glint) * closeRange;
}
`;

export function applySurfaceLook(material: MeshPhongMaterial, landMask: Texture, clock: SurfaceClock, textures: SurfaceTextures, coast?: CoastLayer): void {
  material.customProgramCacheKey = () => coast ? 'portnew-coastal-surface' : 'portnew-world-surface';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.overviewLand = { value: landMask };
    shader.uniforms.mapSeconds = clock.seconds;
    shader.uniforms.mapSpan = clock.span;
    shader.uniforms.waveSlopes = textures.waveSlopes;
    shader.uniforms.woodCover = textures.woodCover;
    shader.uniforms.iberiaColor = textures.iberiaColor;
    shader.uniforms.iberiaReady = textures.iberiaReady;
    shader.uniforms.waveReady = textures.waveReady;
    shader.uniforms.coverReady = textures.coverReady;
    if (coast) {
      shader.uniforms.nearCoast = { value: coast.texture };
      shader.uniforms.coastReady = coast.ready;
      shader.uniforms.shoreDistanceReady = coast.distanceReady;
      shader.uniforms.shoreTexelMeters = coast.texelMeters;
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
uniform sampler2D waveSlopes;
uniform sampler2D woodCover;
uniform sampler2D iberiaColor;
uniform float iberiaReady;
uniform float waveReady;
uniform float coverReady;
varying vec3 vMapPoint;
${coast ? 'uniform sampler2D nearCoast; uniform float coastReady; uniform float shoreDistanceReady; uniform float shoreTexelMeters; varying vec2 vCoast;' : ''}
${materialFunctions}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float bakedLand = texture2D(overviewLand, vMapUv).r;
float landCoverage = smoothstep(0.32, 0.68, bakedLand);
float shoreMeters = -1000.0;
float beachRegion = 0.0;
float inlandWater = 0.0;
float woodland = texture2D(woodCover, vMapUv).r * coverReady;
vec3 landColor = diffuseColor.rgb;
if (mapSpan < 4100.0) landColor = mix(landColor, cubicLand(map, vMapUv), 0.72);
if (iberiaReady > 0.5 && mapSpan < 2800.0) {
  vec2 geo = vMapUv * vec2(360.0, 180.0) - vec2(180.0, 90.0);
  vec2 uvIberia = (geo - vec2(-15.0, 25.0)) / vec2(31.0, 24.0);
  vec2 iberiaEdge = min(uvIberia, 1.0 - uvIberia);
  float tileMix = smoothstep(0.0, 0.10, min(iberiaEdge.x, iberiaEdge.y))
    * (1.0 - smoothstep(1850.0, 2800.0, mapSpan));
  if (tileMix > 0.0) landColor = mix(landColor, cubicLand(iberiaColor, uvIberia), tileMix * 0.94);
}
float soilTone = dot(landColor, vec3(0.27, 0.59, 0.14));
float snowGuard = 1.0 - smoothstep(0.35, 0.67, soilTone);
landColor = mix(landColor, soilTone * vec3(1.24, 1.04, 0.76), (0.32 - woodland * 0.18) * snowGuard);
${coast ? `
vec3 coastSample = texture2D(nearCoast, vCoast).rgb;
inlandWater = clamp(coastSample.b - coastSample.r, 0.0, 1.0) * coastReady;
float signedDistance = (coastSample.g * 255.0 - 128.0) / 127.0;
shoreMeters = signedDistance * abs(signedDistance) * 250.0;
// Geographic, band-limited detail: coast, beach and surf share the same edge.
float shoreVariation = 0.0;
if (abs(shoreMeters) < 240.0) shoreVariation = mapGrain(28000.0) * 8.0 + mapGrain(95000.0) * 3.0;
shoreMeters += shoreVariation * (1.0 - inlandWater) * (1.0 - smoothstep(160.0, 240.0, abs(shoreMeters)));
float edge = max(0.95, fwidth(shoreMeters) * 0.74);
float coastCoverage = mix(smoothstep(0.28, 0.72, coastSample.r),
  smoothstep(-edge, edge, shoreMeters), shoreDistanceReady);
landCoverage = mix(landCoverage, coastCoverage, coastReady);
shoreMeters = mix(-1000.0, shoreMeters, shoreDistanceReady * coastReady);

float lon = fract(vMapUv.x) * 360.0 - 180.0;
float lat = vMapUv.y * 180.0 - 90.0;
float holland = smoothstep(51.5, 52.15, lat) * (1.0 - smoothstep(52.8, 53.1, lat))
  * smoothstep(3.9, 4.35, lon) * (1.0 - smoothstep(5.18, 5.38, lon));
beachRegion = shoreDistanceReady * coastReady * (1.0 - smoothstep(30.0, 120.0, shoreTexelMeters))
  * (1.0 - smoothstep(12.0, 75.0, mapSpan));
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
float landscape = mapNoise(vec3(meters * 0.0015, 5.2));
float windbreaks = smoothstep(0.42, 0.7, landscape);
float fertile = smoothstep(0.055, 0.13, landColor.g) * (1.0 - smoothstep(0.10, 0.20, landColor.r - landColor.g));
float rowsVisible = max(holland, fertile * 0.48) * (1.0 - smoothstep(14.0, 72.0, mapSpan))
  * (1.0 - windbreaks * 0.9) * (1.0 - smoothstep(0.14, 0.48, woodland));
float hedgeWidth = max(0.075, max(fwidth(parcel.x), fwidth(parcel.y)));
float fields = rowsVisible * (1.0 - smoothstep(0.15, 0.7, hedgeWidth))
  * mix(1.0, smoothstep(105.0, 200.0, shoreMeters), beachRegion);
vec3 meadow = mix(vec3(0.085, 0.116, 0.054), vec3(0.237, 0.185, 0.087), smoothstep(0.12, 0.99, plot));
float grove = smoothstep(0.26, 0.55, woodland) * (0.45 + windbreaks * 0.55);
float foliage = 0.82 + mapGrain(82000.0) * 0.59 + mapGrain(440000.0) * 0.34;
landColor = mix(landColor, vec3(0.052, 0.088, 0.040) * foliage, grove * 0.45);
float hedge = (1.0 - smoothstep(0.015, 0.05 + hedgeWidth * 0.65, min(border.x, border.y))) * fields;
landColor = mix(landColor, meadow, fields * 0.57) * (1.0 - 0.18 * hedge);
// Woodland follows the geographic cover layer; noise adds canopy-scale variation.
float canopy = smoothstep(0.16, 0.62, woodland) * (1.0 - smoothstep(120.0, 600.0, mapSpan));
float canopyGrain = mapGrain(46000.0) * 0.50 + mapGrain(180000.0) * 0.45;
landColor = mix(landColor, landColor * vec3(0.65, 0.85, 0.57) * (1.0 + canopyGrain), canopy * 0.55);
// Arid colours retain their geography and receive subtle dune-like detail.
float arid = smoothstep(0.025, 0.105, landColor.r - landColor.g) * (1.0 - smoothstep(0.12, 0.38, woodland));
float duneGrain = mapGrain(21000.0) * 0.27 + mapGrain(125000.0) * 0.16;
landColor *= 1.0 + arid * duneGrain;

float beachForm = 0.5;
if (beachRegion > 0.0 && abs(shoreMeters) < 250.0) {
vec3 coastDomain = vMapPoint * 11000.0;
vec3 coastWarp = vec3(mapNoise(coastDomain + vec3(7.1, 2.3, 5.4)),
  mapNoise(coastDomain + vec3(3.7, 9.2, 1.8)), mapNoise(coastDomain + vec3(8.6, 4.1, 6.5))) - 0.5;
beachForm = mapNoise(coastDomain * 2.3 + coastWarp * 2.6);
}
float duneBlend = beachRegion * (1.0 - smoothstep(38.0, 125.0 + beachForm * 90.0, shoreMeters));
float sandWidth = mix(20.0, 76.0, beachForm) + 10.0 * mapGrain(54000.0);
float sandBand = beachRegion * (1.0 - smoothstep(sandWidth - 8.0, sandWidth + 12.0, shoreMeters));
float sandyNoise = mapGrain(160000.0) * 1.4 + mapGrain(900000.0) * 0.6;
vec3 dune = mix(vec3(0.12, 0.138, 0.060), vec3(0.297, 0.245, 0.137), 0.48 + sandyNoise * 0.44);
vec3 sand = mix(vec3(0.214, 0.162, 0.086), vec3(0.433, 0.362, 0.217), smoothstep(1.0, 24.0, shoreMeters));
landColor = mix(mix(landColor, dune, duneBlend * 0.69), sand * (1.0 + sandyNoise * 0.22), sandBand);
` : ''}
diffuseColor.rgb = landColor;
`)
      .replace('#include <opaque_fragment>', `
vec3 water = oceanSurface(vMapPoint, normalize(vViewPosition), inlandWater);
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
