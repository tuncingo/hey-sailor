import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, Vector2, Vector3, type Mesh } from 'three';
import { session } from '../../sim/session';

// Shared wave function (also used by the boat to bob on the waves)
const W = [
  { dx: 0.8, dz: 0.6, l: 38, a: 0.34, s: 0.9 },
  { dx: -0.5, dz: 0.85, l: 22, a: 0.2, s: 1.1 },
  { dx: 0.95, dz: -0.3, l: 12, a: 0.09, s: 1.4 },
  { dx: -0.2, dz: -0.97, l: 6.5, a: 0.04, s: 1.9 },
];
export function waveH(x: number, z: number, t: number): number {
  let h = 0;
  for (const w of W) { const k = (Math.PI * 2) / w.l; h += w.a * Math.sin(k * (w.dx * x + w.dz * z) - w.s * t); }
  return h;
}

const vert = /* glsl */ `
uniform float uTime; uniform vec2 uOff;
varying vec3 vW; varying vec3 vN; varying float vH;
const vec4 A0 = vec4(0.8,0.6,38.0,0.34); const vec4 A1 = vec4(-0.5,0.85,22.0,0.2);
const vec4 A2 = vec4(0.95,-0.3,12.0,0.09); const vec4 A3 = vec4(-0.2,-0.97,6.5,0.04);
void wave(vec4 w, float s, vec2 p, inout float h, inout vec2 g){
  float k = 6.28318/w.z; float ph = k*dot(w.xy,p) - s*uTime;
  h += w.w*sin(ph); g += w.w*k*cos(ph)*w.xy;
}
void main(){
  vec2 p = position.xz + uOff; float h = 0.0; vec2 g = vec2(0.0);
  wave(A0,0.9,p,h,g); wave(A1,1.1,p,h,g); wave(A2,1.4,p,h,g); wave(A3,1.9,p,h,g);
  vec3 pos = vec3(position.x, h, position.z);
  vW = vec3(p.x, h, p.y); vN = normalize(vec3(-g.x, 1.0, -g.y)); vH = h;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;
const frag = /* glsl */ `
uniform vec3 uSun; uniform vec3 uCam; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uHorizon; uniform vec3 uSky;
varying vec3 vW; varying vec3 vN; varying float vH;
void main(){
  vec3 V = normalize(uCam - vec3(vW.x, vH, vW.z)); vec3 N = normalize(vN);
  float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N);
  vec3 sky = mix(uHorizon, uSky, clamp(R.y * 1.6, 0.0, 1.0));
  vec3 base = mix(uDeep, uShallow, clamp(0.5 + vH * 1.1 + N.x * 0.1, 0.0, 1.0));
  vec3 col = mix(base, sky, clamp(fr * 0.85 + 0.06, 0.0, 1.0));
  float sp = pow(max(dot(R, uSun), 0.0), 220.0);
  col += vec3(1.0, 0.93, 0.8) * sp * 1.4;
  col += vec3(0.8, 0.95, 1.0) * smoothstep(0.34, 0.5, vH) * 0.28; // foamy crests
  float d = distance(uCam.xz, vW.xz);
  col = mix(col, uHorizon, smoothstep(140.0, 760.0, d));
  gl_FragColor = vec4(col, 1.0);
}`;

function disc(rings: number, segs: number, R: number) {
  const pos: number[] = [0, 0, 0];
  for (let i = 1; i <= rings; i++) {
    const r = R * Math.pow(i / rings, 2.3);
    for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  }
  const idx: number[] = [];
  for (let j = 0; j < segs; j++) idx.push(0, 1 + j, 1 + ((j + 1) % segs));
  for (let i = 1; i < rings; i++) {
    const a = 1 + (i - 1) * segs, b = 1 + i * segs;
    for (let j = 0; j < segs; j++) {
      const j2 = (j + 1) % segs;
      idx.push(a + j, b + j, b + j2, a + j, b + j2, a + j2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

export const SUN = new Vector3(0.45, 0.5, -0.74).normalize();

export default function Sea({ quality }: { quality: 'low' | 'high' }) {
  const mesh = useRef<Mesh>(null);
  const geo = useMemo(() => (quality === 'low' ? disc(30, 64, 900) : disc(46, 112, 900)), [quality]);
  const mat = useMemo(() => new ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: DoubleSide,
    uniforms: {
      uTime: { value: 0 }, uOff: { value: new Vector2() }, uSun: { value: SUN.clone() }, uCam: { value: new Vector3() },
      uDeep: { value: new Color('#0b3d6e') }, uShallow: { value: new Color('#1d7fa8') }, uHorizon: { value: new Color('#cfe6f5') }, uSky: { value: new Color('#5f9fd8') },
    },
  }), []);
  useFrame(({ clock, camera }) => {
    const b = session.boat;
    const m = mesh.current; if (!m) return;
    m.position.set(b.x, 0, -b.y);
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uOff.value.set(b.x, -b.y);
    mat.uniforms.uCam.value.set(camera.position.x, camera.position.y, camera.position.z).sub(new Vector3(b.x, 0, -b.y)).add(new Vector3(b.x, 0, -b.y));
    // the shader works in world xz = position.xz + uOff, so camera must be compared in the same space
    mat.uniforms.uCam.value.set(camera.position.x, camera.position.y, camera.position.z);
  });
  return <mesh ref={mesh} geometry={geo} material={mat} frustumCulled={false} />;
}
