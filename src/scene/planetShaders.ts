import * as THREE from 'three';

const ORBITAL_GLOBE_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  uniform vec3 uPlanetCenterRTE;
  uniform float uPlanetRadius;

  varying vec3 vCamRelPos;
  varying vec3 vUnitDir;

  void main() {
    vec3 unitDir = normalize(position);
    vUnitDir = unitDir;
    vec3 camRel = uPlanetCenterRTE + unitDir * uPlanetRadius;
    vCamRelPos = camRel;
    vec4 mvPosition = viewMatrix * vec4(camRel, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const ORBITAL_GLOBE_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform sampler2D uAlbedoMap;
  uniform sampler2D uElevMap;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform vec3 uCastleDirs[8];
  uniform int uCastleCount;

  varying vec3 vCamRelPos;
  varying vec3 vUnitDir;

  vec2 dirToEquirectUV(vec3 d) {
    float lat = asin(clamp(d.y, -1.0, 1.0));
    float lon = atan(d.z, d.x);
    return vec2((lon + PI) / (2.0 * PI), 0.5 - lat / PI);
  }

  void main() {
    vec3 d = normalize(vUnitDir);
    vec2 uv = dirToEquirectUV(d);
    vec3 albedo = texture2D(uAlbedoMap, uv).rgb;
    float elevMask = texture2D(uElevMap, uv).r;
    bool isOcean = elevMask < 0.15;

    // Relief shading from finite differences on the baked elevation map
    vec2 texel = vec2(1.0 / 1024.0, 1.0 / 512.0);
    float hR = texture2D(uElevMap, uv + vec2(texel.x, 0.0)).r;
    float hL = texture2D(uElevMap, uv - vec2(texel.x, 0.0)).r;
    float hU = texture2D(uElevMap, uv - vec2(0.0, texel.y)).r;
    float hD = texture2D(uElevMap, uv + vec2(0.0, texel.y)).r;

    vec3 refAxis = abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 east = normalize(cross(refAxis, d));
    vec3 north = normalize(cross(d, east));
    vec3 n = isOcean ? d : normalize(d - east * (hR - hL) * 2.8 - north * (hU - hD) * 2.8);

    vec3 sun = normalize(uSunDir);
    vec3 viewDir = normalize(-vCamRelPos);
    float sunElev = dot(d, sun);
    float ndotl = max(dot(n, sun), 0.0);
    float dayMask = smoothstep(-0.18, 0.22, sunElev);
    float sunsetBand = exp(-pow((sunElev + 0.01) * 7.5, 2.0));

    vec3 sunCol = mix(vec3(1.0, 0.52, 0.26), vec3(1.06, 1.0, 0.94), smoothstep(-0.04, 0.3, sunElev));
    sunCol += vec3(0.42, 0.18, 0.05) * sunsetBand;
    vec3 ambient = mix(vec3(0.012, 0.02, 0.045), vec3(0.14, 0.22, 0.35), dayMask);

    vec3 lit = albedo * (ambient + sunCol * ndotl * 1.18);

    // Specular ocean glint & Fresnel atmospheric rim sheen
    float viewDot = max(dot(d, viewDir), 0.0);
    float fresnel = pow(1.0 - viewDot, 3.6);
    if (isOcean) {
      vec3 halfVec = normalize(sun + viewDir);
      float spec = pow(max(dot(d, halfVec), 0.0), 72.0) * 0.95 * dayMask;
      lit += vec3(1.0, 0.94, 0.82) * spec;
      lit = mix(lit, vec3(0.24, 0.54, 0.92) * dayMask, fresnel * 0.42);
    } else {
      lit = mix(lit, vec3(0.36, 0.62, 0.96) * dayMask, fresnel * 0.28);
    }

    // Golden kingdom night-lights visible on the dark hemisphere around built castles
    float nightMask = smoothstep(0.06, -0.18, sunElev);
    if (nightMask > 0.01 && uCastleCount > 0) {
      float glow = 0.0;
      for (int i = 0; i < 8; i++) {
        if (i >= uCastleCount) break;
        float angularDist = length(d - uCastleDirs[i]);
        glow += exp(-angularDist * 130.0) * 1.1 + exp(-angularDist * 34.0) * 0.25;
      }
      lit += vec3(1.0, 0.74, 0.30) * glow * nightMask;
    }

    gl_FragColor = vec4(lit, 1.0);
    #include <logdepthbuf_fragment>
  }
`;

const SURFACE_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  attribute vec3 color;
  uniform vec3 uPlanetCenterRTE;
  uniform float uPlanetRadius;

  varying vec3 vCamRelPos;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying vec3 vUnitDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vCamRelPos = worldPos.xyz;
    vNormal = normalize(normal);
    vColor = color;
    vUnitDir = normalize(worldPos.xyz - uPlanetCenterRTE);

    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const SURFACE_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uSunDir;
  uniform vec3 uPlanetCenterRTE;
  uniform float uPlanetRadius;
  uniform vec3 uCastleDirs[8];
  uniform int uCastleCount;

  varying vec3 vCamRelPos;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying vec3 vUnitDir;

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 sun = normalize(uSunDir);
    vec3 n = normalize(vNormal);
    vec3 up = normalize(vUnitDir);
    float dist = length(vCamRelPos);

    // Subtle procedural micro-grain for close-up grass/earth tactility
    float microFade = 1.0 - smoothstep(45.0, 320.0, dist);
    float grainA = (hash13(floor(vCamRelPos * 1.8)) - 0.5) * 0.085;
    float grainB = (hash13(floor(vCamRelPos * 0.45)) - 0.5) * 0.06;
    vec3 albedo = clamp(vColor + vec3(grainA + grainB) * microFade, 0.0, 1.0);

    float ndotl = max(dot(n, sun), 0.0);
    float sunElev = dot(up, sun);
    float dayMask = smoothstep(-0.18, 0.22, sunElev);
    float sunsetBand = exp(-pow((sunElev + 0.01) * 7.5, 2.0));

    float hemi = 0.5 + 0.5 * dot(n, up);
    vec3 skyFill = mix(vec3(0.03, 0.045, 0.085), vec3(0.32, 0.46, 0.66), dayMask) * hemi;
    vec3 sunCol = mix(vec3(1.0, 0.52, 0.26), vec3(1.08, 1.02, 0.94), smoothstep(-0.04, 0.30, sunElev));
    sunCol += vec3(0.40, 0.18, 0.05) * sunsetBand;

    vec3 lit = albedo * (skyFill + sunCol * ndotl * 1.12);

    // Soft atmospheric horizon mist when walking on surface
    float camAlt = max(0.0, length(-uPlanetCenterRTE) - uPlanetRadius);
    float surfaceProximity = 1.0 - smoothstep(15000.0, 140000.0, camAlt);
    float fogAmt = (1.0 - exp(-dist * 0.0022)) * surfaceProximity;
    vec3 hazeCol = mix(vec3(0.03, 0.05, 0.11), vec3(0.56, 0.76, 0.95), dayMask);
    hazeCol = mix(hazeCol, vec3(0.92, 0.54, 0.28), sunsetBand * 0.65);
    lit = mix(lit, hazeCol, clamp(fogAmt * 0.72, 0.0, 0.85));

    gl_FragColor = vec4(lit, 1.0);
    #include <logdepthbuf_fragment>
  }
`;

const OCEAN_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  uniform vec3 uPlanetCenterRTE;
  uniform float uPlanetRadius;

  varying vec3 vCamRelPos;
  varying vec3 vUnitDir;

  void main() {
    vec3 unitDir = normalize(position);
    vUnitDir = unitDir;
    vec3 camRel = uPlanetCenterRTE + unitDir * uPlanetRadius;
    vCamRelPos = camRel;
    vec4 mvPosition = viewMatrix * vec4(camRel, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const OCEAN_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uSunDir;
  uniform float uTime;

  varying vec3 vCamRelPos;
  varying vec3 vUnitDir;

  void main() {
    vec3 sun = normalize(uSunDir);
    vec3 n = normalize(vUnitDir);
    vec3 viewDir = normalize(-vCamRelPos);

    vec3 wp = n * 240.0;
    float wave1 = sin(wp.x + uTime * 0.9) * cos(wp.z - uTime * 0.7);
    float wave2 = sin(wp.y * 1.4 - uTime * 0.6) * cos(wp.x * 1.2 + uTime * 0.8);
    vec3 perturbed = normalize(n + vec3(wave1, wave2, -wave1) * 0.018);

    float sunElev = dot(n, sun);
    float dayMask = smoothstep(-0.16, 0.22, sunElev);
    float ndotl = max(dot(perturbed, sun), 0.0);
    float fresnel = pow(1.0 - max(dot(perturbed, viewDir), 0.0), 4.0);

    vec3 halfVec = normalize(sun + viewDir);
    float spec = pow(max(dot(perturbed, halfVec), 0.0), 110.0) * 1.45 * dayMask;

    vec3 deepSea = vec3(0.025, 0.12, 0.30);
    vec3 skyReflect = mix(vec3(0.03, 0.06, 0.14), vec3(0.28, 0.56, 0.88), dayMask);
    vec3 col = mix(deepSea * (0.18 + 0.88 * ndotl), skyReflect, clamp(0.14 + fresnel * 0.72, 0.0, 0.9));
    col += vec3(1.0, 0.93, 0.80) * spec;

    gl_FragColor = vec4(col, 0.88);
    #include <logdepthbuf_fragment>
  }
`;

const CLOUD_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  uniform vec3 uPlanetCenterRTE;
  uniform float uCloudRadius;

  varying vec3 vUnitDir;

  void main() {
    vec3 unitDir = normalize(position);
    vUnitDir = unitDir;
    vec3 camRel = uPlanetCenterRTE + unitDir * uCloudRadius;
    vec4 mvPosition = viewMatrix * vec4(camRel, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const CLOUD_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uCloudOpacity;
  uniform float uCamAltMeters;

  varying vec3 vUnitDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(13.1, 7.7, 5.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float altFade = smoothstep(8000.0, 220000.0, uCamAltMeters);
    if (altFade * uCloudOpacity < 0.01) discard;

    float rot = uTime * 0.008;
    float cr = cos(rot);
    float sr = sin(rot);
    vec3 d = vec3(vUnitDir.x * cr - vUnitDir.z * sr, vUnitDir.y, vUnitDir.x * sr + vUnitDir.z * cr);

    vec3 swirl = vec3(d.x * 4.2 + sin(d.y * 5.2) * 0.45, d.y * 5.0, d.z * 4.2 + cos(d.y * 5.2) * 0.45);
    float n = fbm(swirl);
    float density = smoothstep(0.51, 0.79, n);
    if (density < 0.02) discard;

    vec3 sun = normalize(uSunDir);
    float sunDot = dot(normalize(vUnitDir), sun);
    float dayMask = smoothstep(-0.18, 0.25, sunDot);
    float sunset = exp(-pow((sunDot + 0.02) * 7.0, 2.0));

    vec3 col = mix(vec3(0.05, 0.07, 0.13), vec3(0.96, 0.98, 1.0), dayMask);
    col = mix(col, vec3(1.0, 0.62, 0.36), sunset * 0.55);

    gl_FragColor = vec4(col, density * 0.62 * uCloudOpacity * altFade);
    #include <logdepthbuf_fragment>
  }
`;

const ATMO_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  uniform vec3 uPlanetCenterRTE;
  uniform float uAtmoRadius;

  varying vec3 vCamRelPos;

  void main() {
    vec3 camRel = uPlanetCenterRTE + normalize(position) * uAtmoRadius;
    vCamRelPos = camRel;
    vec4 mvPosition = viewMatrix * vec4(camRel, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const ATMO_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uPlanetCenterRTE;
  uniform float uPlanetRadius;
  uniform float uAtmoRadius;
  uniform vec3 uSunDir;

  varying vec3 vCamRelPos;

  vec2 raySphere(vec3 ro, vec3 rd, float r) {
    float b = dot(ro, rd);
    float c = dot(ro, ro) - r * r;
    float d = b * b - c;
    if (d < 0.0) return vec2(1e30, -1e30);
    float s = sqrt(d);
    return vec2(-b - s, -b + s);
  }

  void main() {
    vec3 rd = normalize(vCamRelPos);
    vec3 ro = -uPlanetCenterRTE;
    vec3 sun = normalize(uSunDir);

    float camDist = length(ro);
    float camAlt = max(0.0, camDist - uPlanetRadius);
    vec3 localUp = ro / max(camDist, 1.0);

    // 1. Orbital Rayleigh Limb Halo (when viewing planet from space)
    float invR = 1.0 / uPlanetRadius;
    vec3 roN = ro * invR;
    float atmoRN = uAtmoRadius * invR;
    vec2 atmoHit = raySphere(roN, rd, atmoRN);
    if (atmoHit.y < 0.0) discard;

    float tStart = max(0.0, atmoHit.x);
    float tEnd = atmoHit.y;
    vec2 planetHit = raySphere(roN, rd, 0.9992);
    if (planetHit.x > 0.0) {
      tEnd = min(tEnd, planetHit.x);
    }

    float atmoH = atmoRN - 1.0;
    float scaleH = atmoH * 0.24;
    const int STEPS = 8;
    float stepLen = (tEnd - tStart) / float(STEPS);

    vec3 betaR = vec3(2.4, 6.4, 15.8) / atmoH;
    float betaM = 1.6 / atmoH;

    float mu = dot(rd, sun);
    float phaseR = 0.0596831 * (1.0 + mu * mu);
    float g = 0.74;
    float phaseM = 0.0795775 * ((1.0 - g * g) / pow(max(0.02, 1.0 + g * g - 2.0 * g * mu), 1.5));

    vec3 totalR = vec3(0.0);
    vec3 totalM = vec3(0.0);
    float optR = 0.0;
    float optM = 0.0;

    for (int i = 0; i < STEPS; i++) {
      vec3 p = roN + rd * (tStart + (float(i) + 0.5) * stepLen);
      float h = max(0.0, length(p) - 1.0);
      float dR = exp(-h / scaleH) * stepLen;
      float dM = exp(-h / (scaleH * 0.35)) * stepLen;
      optR += dR;
      optM += dM;

      float sunZen = dot(normalize(p), sun);
      float sunPath = atmoH * clamp(1.0 / max(sunZen + 0.22, 0.08), 0.35, 6.0);
      float sunR = exp(-h / scaleH) * sunPath * 0.14;
      float sunM = exp(-h / (scaleH * 0.35)) * sunPath * 0.10;
      vec3 tau = betaR * (optR + sunR) + vec3(betaM * (optM + sunM));
      vec3 atten = exp(-tau) * smoothstep(-0.24, 0.14, sunZen);

      totalR += atten * dR;
      totalM += atten * dM;
    }

    vec3 orbitalCol = (totalR * betaR * phaseR + totalM * betaM * phaseM) * 14.0;

    // 2. Crisp Earth Daytime / Golden Sunset Sky Dome when inside atmosphere (< 180 km)
    float inAtmo = 1.0 - smoothstep(18000.0, 220000.0, camAlt);
    if (inAtmo > 0.001) {
      float sunElev = dot(localUp, sun);
      float dayFactor = smoothstep(-0.14, 0.26, sunElev);
      float sunsetFactor = exp(-pow((sunElev + 0.02) * 6.5, 2.0));
      float viewElev = clamp(dot(rd, localUp), 0.0, 1.0);

      vec3 zenithDay = vec3(0.11, 0.34, 0.78);
      vec3 horizonDay = vec3(0.54, 0.77, 0.96);
      vec3 zenithNight = vec3(0.01, 0.02, 0.055);
      vec3 horizonNight = vec3(0.03, 0.055, 0.12);

      vec3 skyZenith = mix(zenithNight, zenithDay, dayFactor);
      vec3 skyHorizon = mix(horizonNight, horizonDay, dayFactor);
      skyHorizon = mix(skyHorizon, vec3(0.95, 0.50, 0.22), sunsetFactor * 0.75);

      float horizonGlow = pow(1.0 - viewElev, 2.6);
      vec3 surfaceSky = mix(skyZenith, skyHorizon, horizonGlow);

      // Solar disc & Mie aureole glow in the sky
      float sunGlow = pow(max(dot(rd, sun), 0.0), 48.0) * 0.55 + pow(max(dot(rd, sun), 0.0), 6.0) * 0.18;
      surfaceSky += vec3(1.0, 0.88, 0.65) * sunGlow * dayFactor;

      vec3 finalCol = mix(orbitalCol, surfaceSky, inAtmo);
      gl_FragColor = vec4(finalCol, 1.0);
    } else {
      gl_FragColor = vec4(orbitalCol, 1.0);
    }

    #include <logdepthbuf_fragment>
  }
`;

const VOXEL_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  attribute vec3 color;

  varying vec3 vCamRelPos;
  varying vec2 vVoxelUv;
  varying vec3 vNormal;
  varying vec3 vColor;

  void main() {
    vVoxelUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vCamRelPos = worldPos.xyz;
    vNormal = normalize(normal);
    vColor = color;
    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const VOXEL_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uSunDir;
  uniform float uTime;

  varying vec3 vCamRelPos;
  varying vec2 vVoxelUv;
  varying vec3 vNormal;
  varying vec3 vColor;

  void main() {
    vec3 sun = normalize(uSunDir);
    vec3 n = normalize(vNormal);

    // Axis-aligned ashlar masonry mortar joints from voxel grid UVs
    vec2 grid = abs(fract(vVoxelUv) - 0.5);
    float edge = smoothstep(0.455, 0.495, max(grid.x, grid.y));
    vec3 baseCol = vColor * (1.0 - edge * 0.16);

    // Glowing BrazierFire blocks
    bool isFire = (vColor.r > 0.90 && vColor.g > 0.42 && vColor.g < 0.70 && vColor.b < 0.28);
    if (isFire) {
      float flicker = 0.88 + 0.16 * sin(uTime * 7.5 + vVoxelUv.x * 3.0);
      gl_FragColor = vec4(vec3(1.35, 0.62, 0.16) * flicker, 1.0);
      #include <logdepthbuf_fragment>
      return;
    }

    float ndotl = max(dot(n, sun), 0.0);
    float backFill = max(dot(n, -sun), 0.0) * 0.22;
    vec3 ambient = vec3(0.38, 0.44, 0.56);
    vec3 sunCol = vec3(1.12, 1.02, 0.90);
    vec3 lit = baseCol * (ambient + sunCol * ndotl * 1.12 + vec3(0.30, 0.38, 0.50) * backFill);

    gl_FragColor = vec4(lit, 1.0);
    #include <logdepthbuf_fragment>
  }
`;

export function createOrbitalGlobeMaterial(
  planetRadius: number,
  albedoMap: THREE.Texture,
  elevMap: THREE.Texture,
): THREE.ShaderMaterial {
  const castleDirs = Array.from({ length: 8 }, () => new THREE.Vector3(0, 1, 0));
  return new THREE.ShaderMaterial({
    uniforms: {
      uAlbedoMap: { value: albedoMap },
      uElevMap: { value: elevMap },
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
      uPlanetCenterRTE: { value: new THREE.Vector3(0, 0, -planetRadius * 2.4) },
      uPlanetRadius: { value: planetRadius },
      uTime: { value: 0 },
      uCastleDirs: { value: castleDirs },
      uCastleCount: { value: 0 },
    },
    vertexShader: ORBITAL_GLOBE_VERT,
    fragmentShader: ORBITAL_GLOBE_FRAG,
    side: THREE.FrontSide,
  });
}

export function createPlanetSurfaceMaterial(planetRadius: number): THREE.ShaderMaterial {
  const castleDirs = Array.from({ length: 8 }, () => new THREE.Vector3(0, 1, 0));
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
      uPlanetCenterRTE: { value: new THREE.Vector3(0, 0, -planetRadius * 2.4) },
      uPlanetRadius: { value: planetRadius },
      uCastleDirs: { value: castleDirs },
      uCastleCount: { value: 0 },
    },
    vertexShader: SURFACE_VERT,
    fragmentShader: SURFACE_FRAG,
    side: THREE.FrontSide,
  });
}

export function createOceanMaterial(planetRadius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
      uPlanetCenterRTE: { value: new THREE.Vector3(0, 0, -planetRadius * 2.4) },
      uPlanetRadius: { value: planetRadius },
      uTime: { value: 0 },
    },
    vertexShader: OCEAN_VERT,
    fragmentShader: OCEAN_FRAG,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

export function createCloudMaterial(planetRadius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
      uPlanetCenterRTE: { value: new THREE.Vector3(0, 0, -planetRadius * 2.4) },
      uCloudRadius: { value: planetRadius * 1.007 },
      uTime: { value: 0 },
      uCloudOpacity: { value: 0.9 },
      uCamAltMeters: { value: planetRadius * 1.4 },
    },
    vertexShader: CLOUD_VERT,
    fragmentShader: CLOUD_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createAtmosphereMaterial(planetRadius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPlanetCenterRTE: { value: new THREE.Vector3(0, 0, -planetRadius * 2.4) },
      uPlanetRadius: { value: planetRadius },
      uAtmoRadius: { value: planetRadius * 1.036 },
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
    },
    vertexShader: ATMO_VERT,
    fragmentShader: ATMO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
}

export function createVoxelMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: VOXEL_VERT,
    fragmentShader: VOXEL_FRAG,
    side: THREE.FrontSide,
  });
}
