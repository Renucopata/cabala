/**
 * Waving-flag shaders. The plane hangs from its top edge like a fans' banner
 * on a stadium railing: the top is pinned, the cloth waves more towards the
 * bottom. Scroll speed and touch add extra movement.
 */
export const flagVertex = /* glsl */ `
uniform float uTime;
uniform float uStrength;
uniform float uScrollVel;
uniform vec2 uPointer;
uniform float uPointerAmp;
uniform vec2 uSize;

varying vec2 vUv;
varying float vShade;

void main() {
  vUv = uv;
  vec3 pos = position;

  // 0 at the pinned top edge, 1 at the free bottom edge.
  float free = smoothstep(0.0, 1.0, 1.0 - uv.y);
  float amp = (uStrength + min(abs(uScrollVel) * 0.04, 1.2)) * free;

  float phase = uv.x * 5.5 + uv.y * 2.0 - uTime * 1.7;
  float wave = sin(phase) * 0.65 + sin(uv.x * 12.0 - uTime * 2.6) * 0.2;
  float slope = cos(phase) * 0.65;

  // Touch / pointer ripple, in aspect-correct space.
  vec2 aspect = vec2(uSize.x / uSize.y, 1.0);
  float d = distance(uv * aspect, uPointer * aspect);
  float ripple = sin(d * 28.0 - uTime * 9.0) * exp(-d * 5.0) * uPointerAmp;

  float z = (wave * amp + ripple * 0.6) * uSize.y * 0.07;
  pos.z += z;
  // Cloth shortens a little where it folds.
  pos.y += abs(wave) * amp * 0.018;
  pos.x += sin(phase * 0.5) * amp * 0.008;

  vShade = (slope * amp + ripple * 0.4);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

export const flagFragment = /* glsl */ `
uniform sampler2D uTexture;
uniform vec2 uSize;
uniform vec2 uImageSize;
uniform vec2 uObjectPos;
uniform float uOpacity;

varying vec2 vUv;
varying float vShade;

void main() {
  // object-fit: cover with object-position
  float planeAspect = uSize.x / uSize.y;
  float imageAspect = uImageSize.x / uImageSize.y;
  vec2 scale = planeAspect > imageAspect
    ? vec2(1.0, imageAspect / planeAspect)
    : vec2(planeAspect / imageAspect, 1.0);
  vec2 uv = (vUv - 0.5) * scale + 0.5;
  uv += (uObjectPos - 0.5) * (1.0 - scale);

  vec4 color = texture2D(uTexture, uv);
  // Light the folds so the cloth reads.
  color.rgb *= 1.0 + clamp(vShade, -1.0, 1.0) * 0.22;
  gl_FragColor = vec4(color.rgb, color.a * uOpacity);
  #include <colorspace_fragment>
}
`
