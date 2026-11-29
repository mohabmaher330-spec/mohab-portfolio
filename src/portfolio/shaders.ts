export const CARD_VERTEX_SHADER = /* glsl */ `
uniform float uX;
uniform vec2 uRes;
uniform float uS;
uniform float uGrid;
uniform vec4 uGR;
uniform float uMobile;
uniform float uCardW;

varying vec2 vUv;
varying vec2 vSize;

void main() {
  float topDistMul = mix(1.0, 1.1, uMobile);
  float botDistMul = mix(1.0, 1.6, uMobile);
  float topBase = mix(0.217, 0.26, uMobile);
  float botBase = mix(0.659, 0.60, uMobile);

  float localX = position.x * uCardW * uS;
  float stripX = uRes.x * 0.5 + uX * uRes.x + localX;
  float dxn = (stripX - uRes.x * 0.5) / uRes.x;

  float topY = uRes.y * (topBase - 0.03 * smoothstep(0.30, 0.45, abs(dxn) * topDistMul));
  float botY = uRes.y * (botBase - 0.135 * smoothstep(0.12, 0.39, abs(uX) * botDistMul));
  float midY = 0.5 * (topY + botY);
  float halfH = 0.5 * (botY - topY) * uS;

  float vTopDown = 1.0 - uv.y;
  float stripY = midY + (vTopDown - 0.5) * 2.0 * halfH;

  float gridX = uGR.x + position.x * uGR.z * uS;
  float gridY = uGR.y + (vTopDown - 0.5) * uGR.w * uS;

  vec2 cssPos = mix(vec2(stripX, stripY), vec2(gridX, gridY), uGrid);

  vec2 stripSize = vec2(uCardW * uS, max(1.0, (botY - topY) * uS));
  vec2 gridSize = vec2(uGR.z * uS, uGR.w * uS);
  vSize = mix(stripSize, gridSize, uGrid);
  vUv = uv;

  vec3 worldPos = vec3(cssPos.x, uRes.y - cssPos.y, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
}
`;

export const CARD_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uMap;
uniform vec2 uTexRes;
uniform float uRev;
uniform float uSeed;
uniform float uLoaded;
uniform float uHover;
uniform float uGrid;
uniform float uGridKeep;

varying vec2 vUv;
varying vec2 vSize;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 coverUv(vec2 uv, vec2 cardSize, vec2 texSize) {
  float cardAspect = cardSize.x / max(cardSize.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (cardAspect > texAspect) {
    scale.y = texAspect / cardAspect;
  } else {
    scale.x = cardAspect / texAspect;
  }
  return clamp((uv - 0.5) * scale + 0.5, 0.001, 0.999);
}

void main() {
  float copyAlpha = mix(1.0, uGridKeep, smoothstep(0.0, 0.45, uGrid));
  if (copyAlpha < 0.005) discard;

  // Rounded corners SDF in real CSS pixels
  vec2 p = (vUv - 0.5) * vSize;
  float rad = 0.048 * vSize.x;
  vec2 q = abs(p) - (vSize * 0.5 - vec2(rad));
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float alpha = (1.0 - smoothstep(-0.8, 0.8, d)) * copyAlpha;
  if (alpha < 0.002) discard;

  vec3 col;
  if (uLoaded < 0.5) {
    col = vec3(0.05);
  } else {
    vec2 grid = vec2(5.0, 7.0);
    vec2 cell = floor(vUv * grid);
    float r = hash21(cell + vec2(uSeed, uSeed * 1.37)) * 0.92 + 0.04;
    float prog = uRev * 1.12;

    if (r > prog) {
      col = vec3(0.043, 0.043, 0.058);
    } else {
      vec3 texCol = texture2D(uMap, coverUv(vUv, vSize, uTexRes)).rgb;
      if (prog - r < 0.12) {
        vec2 cellUv = (cell + 0.5) / grid;
        vec3 pix = texture2D(uMap, coverUv(cellUv, vSize, uTexRes)).rgb * 0.8;
        col = mix(texCol, pix, 0.85);
      } else {
        col = texCol;
      }
    }
  }

  // Hover brightens by 8%
  col *= (1.0 + 0.08 * uHover);

  gl_FragColor = vec4(col, alpha);
}
`;

export const GLASS_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const GLASS_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D tScene;
uniform vec2 uRes;
uniform vec3 uBase;
uniform float uTime;

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

// Negative inside the rounded viewport, 0 on boundary, positive outside
float sdRoundedViewport(vec2 px, vec2 res, float rad) {
  vec2 halfSize = res * 0.5;
  vec2 q = abs(px - halfSize) - (halfSize - vec2(rad));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}

void main() {
  vec2 px = vUv * uRes;
  float m = min(uRes.x, uRes.y);

  // Background base with faint centre lift
  vec2 centered = (vUv - 0.5) * 2.0;
  float radDist = clamp(length(centered), 0.0, 1.0);
  vec3 bg = uBase * (1.0 + 0.25 * (1.0 - radDist));

  // 1. Rounded-rect SDF of viewport
  float cornerRad = 0.22 * m;
  float sd = sdRoundedViewport(px, uRes, cornerRad);
  float d = max(-sd, 0.0);
  float rim = 0.17 * m * (1.0 + 0.30 * smoothstep(0.25, 0.0, vUv.y));
  float t = clamp(1.0 - d / max(rim, 1.0), 0.0, 1.0);

  vec3 col;
  if (t < 0.001) {
    vec4 s = texture2D(tScene, vUv);
    col = mix(bg, s.rgb, s.a);
  } else {
    // 2. Outward normal from finite differences
    float eps = 1.0;
    vec2 grad = vec2(
      sdRoundedViewport(px + vec2(eps, 0.0), uRes, cornerRad) -
        sdRoundedViewport(px - vec2(eps, 0.0), uRes, cornerRad),
      sdRoundedViewport(px + vec2(0.0, eps), uRes, cornerRad) -
        sdRoundedViewport(px - vec2(0.0, eps), uRes, cornerRad)
    );
    float gLen = length(grad);
    vec2 n = gLen > 1e-5 ? (grad / gLen) : vec2(0.0);
    vec2 tang = vec2(-n.y, n.x);

    // 3. Refraction & RGB dispersion with 5-tap tangential blur
    vec2 disp = n * (t * t) * rim * 0.46;
    float spread = (t * t * t) * 0.003 * m;

    vec2 baseR = px - disp * 1.06;
    vec2 baseG = px - disp * 1.00;
    vec2 baseB = px - disp * 0.94;

    float rAcc = 0.0;
    float gAcc = 0.0;
    float bAcc = 0.0;

    for (int i = -2; i <= 2; i++) {
      vec2 tap = tang * (float(i) * spread);

      vec2 uvR = clamp((baseR + tap) / uRes, 0.001, 0.999);
      vec2 uvG = clamp((baseG + tap) / uRes, 0.001, 0.999);
      vec2 uvB = clamp((baseB + tap) / uRes, 0.001, 0.999);

      vec4 sR = texture2D(tScene, uvR);
      vec4 sG = texture2D(tScene, uvG);
      vec4 sB = texture2D(tScene, uvB);

      rAcc += mix(bg.r, sR.r, sR.a);
      gAcc += mix(bg.g, sG.g, sG.a);
      bAcc += mix(bg.b, sB.b, sB.a);
    }

    col = vec3(rAcc, gAcc, bAcc) * 0.2;
  }

  // 4. Three independent drifting R, G, B light patches around screen perimeter
  float ang = atan((px.y - uRes.y * 0.5) / uRes.y, (px.x - uRes.x * 0.5) / uRes.x);
  float lr = 0.5 + 0.5 * (0.62 * sin(2.0 * ang + 0.55 * uTime) + 0.38 * sin(3.0 * ang - 0.41 * uTime + 1.7));
  float lg = 0.5 + 0.5 * (0.62 * sin(2.0 * ang - 0.47 * uTime + 2.3) + 0.38 * sin(ang - 0.33 * uTime + 4.1));
  float lb = 0.5 + 0.5 * (0.62 * sin(ang + 0.38 * uTime + 4.6) + 0.38 * sin(3.0 * ang + 0.52 * uTime + 0.9));

  lr = smoothstep(0.32, 0.9, lr);
  lg = smoothstep(0.32, 0.9, lg);
  lb = smoothstep(0.32, 0.9, lb);
  lg *= (1.0 - 0.65 * lr);

  vec3 L = vec3(lr, lg, lb);

  float xEdge = min(px.x, uRes.x - px.x);
  float bottom = px.y;
  float top = uRes.y - px.y;
  float k = clamp(
    min(xEdge / (0.12 * uRes.x), min(bottom / (0.19 * uRes.y), top / (0.09 * uRes.y))),
    0.0,
    1.0
  );
  float mask = pow(smoothstep(0.0, 1.0, 1.0 - k), 1.7);

  vec3 light = L + vec3(0.16, 0.15, 0.34);
  float lum = dot(light, vec3(0.299, 0.587, 0.114));
  light = mix(light, vec3(lum), 0.12);

  col += light * mask * 0.34;

  // 5. Subtle film grain (±0.006)
  float grain = (hash21(px + fract(uTime * 11.37) * 100.0) - 0.5) * 0.012;
  col = clamp(col + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;
