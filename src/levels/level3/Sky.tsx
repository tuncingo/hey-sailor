import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, ShaderMaterial, type Mesh } from 'three';
import { SUN } from './Sea';

const vert = `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const frag = `
uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uHor; varying vec3 vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 d = normalize(vD);
  float t = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHor, uTop, pow(t, 0.55));
  float s = max(dot(d, uSun), 0.0);
  c += vec3(1.0,0.9,0.7) * (pow(s, 600.0) * 2.0 + pow(s, 12.0) * 0.18);
  if (d.y > 0.02) {
    vec2 p = d.xz / (d.y + 0.25) * 2.2;
    float cl = n(p * 1.3) * 0.6 + n(p * 3.1) * 0.3 + n(p * 6.5) * 0.1;
    cl = smoothstep(0.55, 0.85, cl) * smoothstep(0.02, 0.25, d.y);
    c = mix(c, vec3(1.0), cl * 0.85);
  }
  if (d.y < 0.0) c = uHor;
  gl_FragColor = vec4(c, 1.0);
}`;

export default function Sky() {
  const ref = useRef<Mesh>(null);
  const mat = useMemo(() => new ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: BackSide, depthWrite: false,
    uniforms: { uSun: { value: SUN.clone() }, uTop: { value: new Color('#3f86cf') }, uHor: { value: new Color('#cfe6f5') } },
  }), []);
  useFrame(({ camera }) => { ref.current?.position.copy(camera.position); });
  return <mesh ref={ref} material={mat} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1400, 24, 12]} /></mesh>;
}
