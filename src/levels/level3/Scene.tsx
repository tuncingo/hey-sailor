import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Vector3, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import Sea from './Sea';
import Sky from './Sky';
import Boat from './Boat';
import { publishHud, session, tick } from '../../sim/session';
import { waveH } from './Sea';

export type View = 'chase' | 'helm' | 'top';
const D2R = Math.PI / 180;


function Pontoon() {
  const posts: number[] = []; for (let x = -9; x <= 9; x += 3) posts.push(x);
  return (
    <group position={[0, 0, 3.95]}>
      <mesh position={[0, 0.25, 0]}><boxGeometry args={[22, 0.4, 1.7]} /><meshStandardMaterial color="#9c8466" roughness={0.9} /></mesh>
      {posts.map((x) => <mesh key={x} position={[x, 0.8, 0.6]}><cylinderGeometry args={[0.1, 0.12, 1.4, 8]} /><meshStandardMaterial color="#3d3a37" /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 6, 0.45, 1.4]}><boxGeometry args={[0.4, 0.5, 3.6]} /><meshStandardMaterial color="#9c8466" /></mesh>)}
    </group>
  );
}
function Markers() {
  const refs = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < 4; i++) {
      const g = refs.current[i]; if (!g) continue;
      const m = session.marks[i];
      g.visible = !!m;
      if (!m) continue;
      g.position.set(m.x, m.kind === 'berth' ? 0.12 : waveH(m.x, -m.y, t) + 0.3, -m.y);
      (g.children[0] as Mesh).visible = m.kind === 'buoy'; (g.children[1] as Mesh).visible = m.kind === 'person'; (g.children[2] as Mesh).visible = m.kind === 'berth';
      if (m.kind === 'buoy') ((g.children[0] as Mesh).material as MeshStandardMaterial).color.set(m.color ?? '#ff6b5b');
    }
  });
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} visible={false}>
          <mesh><cylinderGeometry args={[0.45, 0.6, 1.3, 12]} /><meshStandardMaterial color="#ff6b5b" roughness={0.5} /></mesh>
          <mesh><sphereGeometry args={[0.45, 12, 10]} /><meshStandardMaterial color="#ff3b30" emissive="#ff3b30" emissiveIntensity={0.6} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[11.5, 3.6]} /><meshBasicMaterial color="#37d39a" transparent opacity={0.35} depthWrite={false} /></mesh>
        </group>
      ))}
    </>
  );
}

function Rig({ view, quality }: { view: View; quality: 'low' | 'high' }) {
  const { camera, gl } = useThree();
  const yaw = useRef(0), pitch = useRef(0), idle = useRef(0), drag = useRef<{ x: number; y: number } | null>(null);
  const look = useRef(new Vector3());
  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY }; };
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d) return;
      yaw.current -= (e.clientX - d.x) * 0.006; pitch.current = Math.max(-0.5, Math.min(0.9, pitch.current + (e.clientY - d.y) * 0.004));
      drag.current = { x: e.clientX, y: e.clientY }; idle.current = 0;
    };
    const up = () => { drag.current = null; };
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [gl]);
  useFrame((_, dt) => {
    tick(dt);
    publishHud(performance.now());
    const b = session.boat; const h = b.heading * D2R;
    const px = b.x, pz = -b.y, fx = Math.sin(h), fz = -Math.cos(h);
    idle.current += dt;
    if (!drag.current && idle.current > 2.5) { yaw.current *= Math.exp(-dt * 1.5); pitch.current *= Math.exp(-dt * 1.5); }
    const hh = h - yaw.current;
    if (view === 'chase') {
      const dist = 24, ht = 7.5 + pitch.current * 14;
      const tx = px - Math.sin(hh) * dist, tz = pz + Math.cos(hh) * dist;
      camera.position.lerp(new Vector3(tx, Math.max(2.2, ht), tz), Math.min(1, dt * 4));
      look.current.set(px + fx * 3, 2.4, pz + fz * 3);
    } else if (view === 'helm') {
      const cx = px - Math.sin(h) * 4.3, cz = pz + Math.cos(h) * 4.3;
      camera.position.set(cx, 3.3 + (waveH(px, pz, performance.now() / 1000) * 0.3), cz);
      look.current.set(cx + Math.sin(hh) * 20, 2.1 - pitch.current * 6, cz - Math.cos(hh) * 20);
    } else {
      camera.position.set(px, 60, pz + 0.01);
      look.current.set(px, 0, pz);
    }
    camera.lookAt(look.current);
    if (view === 'top') { camera.up.set(fx, 0, fz); camera.lookAt(look.current); } else camera.up.set(0, 1, 0);
  });
  void quality;
  return null;
}

export default function Scene({ view, quality, fenders = false, lines = false, dock = true, extra }: { view: View; quality: 'low' | 'high'; fenders?: boolean; lines?: boolean; dock?: boolean; extra?: ReactNode }) {
  const [dpr, setDpr] = useState(quality === 'low' ? 1 : 1.5);
  return (
    <Canvas dpr={dpr} camera={{ fov: 58, near: 0.5, far: 2500, position: [-20, 8, 0] }} gl={{ antialias: quality === 'high', powerPreference: 'high-performance', alpha: false }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.8, +(d - 0.25).toFixed(2)))} onIncline={() => setDpr((d) => Math.min(quality === 'low' ? 1 : 2, +(d + 0.25).toFixed(2)))} flipflops={3} />
      <color attach="background" args={['#cfe6f5']} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[40, 60, -60]} intensity={1.6} />
      <hemisphereLight args={['#bcdcff', '#3d6a8a', 0.5]} />
      <Sky />
      <Sea quality={quality} />
      {dock && <Pontoon />}
      {dock && <Markers />}
      {extra}
      <Boat fenders={fenders} lines={lines} />
      <Rig view={view} quality={quality} />
    </Canvas>
  );
}
