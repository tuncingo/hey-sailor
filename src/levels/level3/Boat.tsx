import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three';
import { session } from '../../sim/session';
import { waveH } from './Sea';

const D2R = Math.PI / 180;
const L = 10, B = 3.3, DECK = 0.95, KEEL = -0.55;

function hullGeometry() {
  const NU = 28, NV = 14;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, t = 2 * u - 1;                        // t -1 (stern) .. 1 (bow)
    const w = (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.1 : 5)), 0.62);
    const d = (DECK - KEEL) * (1 - 0.35 * t * t) * (t > 0.8 ? 1 : 1);
    const sheer = 0.14 * t * t + 0.05 * (t > 0 ? 0 : t * t);
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;                           // -1 port gunwale .. +1 starboard gunwale
      pos.push((L / 2) * t, DECK + sheer - d * (1 - Math.pow(Math.abs(v), 1.7)), w * v);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function deckGeometry() {
  const s = new Shape(); const N = 24;
  const top: [number, number][] = [], bot: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    const w = (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.1 : 5)), 0.62) * 0.985;
    top.push([(L / 2) * t, w]); bot.push([(L / 2) * t, -w]);
  }
  s.moveTo(top[0][0], top[0][1]); top.forEach(([x, z]) => s.lineTo(x, z)); bot.reverse().forEach(([x, z]) => s.lineTo(x, z));
  const g = new ShapeGeometry(s); g.rotateX(-Math.PI / 2); // shape y -> z
  return g;
}
function sailGeometry(tack: [number, number], clew: [number, number], head: [number, number], camber: number) {
  const NX = 6, NY = 10; const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NY; j++) {
    const v = j / NY;
    const lx = tack[0] + (head[0] - tack[0]) * v, ly = tack[1] + (head[1] - tack[1]) * v;
    const rx = clew[0] + (head[0] - clew[0]) * v, ry = clew[1] + (head[1] - clew[1]) * v;
    for (let i = 0; i <= NX; i++) {
      const u = i / NX;
      pos.push(lx + (rx - lx) * u, ly + (ry - ly) * u, camber * Math.sin(Math.PI * u) * (1 - v * 0.75) * Math.sin(Math.PI * (0.15 + 0.7 * (1 - v * 0.5))));
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export default function Boat({ fenders = true, lines = true }: { fenders?: boolean; lines?: boolean }) {
  const root = useRef<Group>(null), roll = useRef<Group>(null), mast = useRef<Group>(null), jibG = useRef<Group>(null);
  const mainMesh = useRef<Mesh>(null), jibMesh = useRef<Mesh>(null), rudder = useRef<Group>(null), wheel = useRef<Mesh>(null);
  const hull = useMemo(hullGeometry, []), deck = useMemo(deckGeometry, []);
  const mainG = useMemo(() => sailGeometry([0, 1.5], [-4.0, 1.5], [0.0, 12.6], 0.55), []);
  const jibGeo = useMemo(() => sailGeometry([0, 0], [-3.5, 0.6], [-3.9, 11.4], 0.4), []);
  const axis = useMemo(() => new Vector3(-3.9, 11.4, 0).normalize(), []);
  const q = useMemo(() => new Quaternion(), []);

  useFrame(({ clock }) => {
    const b = session.boat, t = clock.elapsedTime;
    const r = root.current, ro = roll.current;
    if (!r || !ro) return;
    // bob on the waves: sample heights at bow / stern / port / starboard
    const h = b.heading * D2R, fx = Math.sin(h), fz = -Math.cos(h), sx = Math.cos(h), sz = Math.sin(h);
    const px = b.x, pz = -b.y;
    const hb = waveH(px + fx * 4, pz + fz * 4, t), hs = waveH(px - fx * 4, pz - fz * 4, t);
    const hst = waveH(px + sx * 1.5, pz + sz * 1.5, t), hpt = waveH(px - sx * 1.5, pz - sz * 1.5, t);
    r.position.set(px, (hb + hs + hst + hpt) / 4 - 0.1, pz);
    r.rotation.set(0, Math.PI / 2 - h, 0);
    ro.rotation.x = b.heel * D2R + (hst - hpt) / 3 * 0.7;
    ro.rotation.z = Math.atan2(hb - hs, 8) * 0.9;
    // mast & boom
    if (mast.current) mast.current.rotation.y = b.boom * D2R;
    const furled = session.input.motor;   // sails are lowered under engine
    if (mainMesh.current) mainMesh.current.visible = !furled;
    if (jibG.current) jibG.current.visible = !furled;
    const flutter = b.luffMain && session.canMove ? Math.sin(t * 22) * 0.09 : 0;
    const sgnM = Math.sign(b.boom) || 1;
    if (mainMesh.current) { mainMesh.current.scale.z = sgnM * (b.luffMain ? 0.35 : 1); mainMesh.current.rotation.x = flutter; mainMesh.current.rotation.y = flutter * 0.5; }
    if (jibG.current) { q.setFromAxisAngle(axis, b.jibAngle * D2R); jibG.current.quaternion.copy(q); }
    const flutterJ = b.luffJib && session.canMove ? Math.sin(t * 27 + 1) * 0.1 : 0;
    const sgnJ = Math.sign(b.jibAngle) || 1;
    if (jibMesh.current) { jibMesh.current.scale.z = sgnJ * (b.luffJib ? 0.3 : 1); jibMesh.current.rotation.x = flutterJ; }
    if (rudder.current) rudder.current.rotation.y = -b.rudder * 0.5;
    if (wheel.current) wheel.current.rotation.x = b.rudder * 3.2;
  });

  const white = '#f7f9fc', navy = '#12385e';
  return (
    <group ref={root}>
      <group ref={roll}>
        <mesh geometry={hull}><meshStandardMaterial color={white} roughness={0.35} side={DoubleSide} /></mesh>
        <mesh geometry={deck} position={[0, DECK + 0.05, 0]}><meshStandardMaterial color="#c9b58a" roughness={0.8} side={DoubleSide} /></mesh>
        {/* navy sheer stripe */}
        <mesh position={[0.2, DECK - 0.28, 0]}><boxGeometry args={[0.001, 0.001, 0.001]} /><meshBasicMaterial visible={false} /></mesh>
        {/* cabin */}
        <mesh position={[0.2, DECK + 0.42, 0]}><boxGeometry args={[3.0, 0.75, 1.75]} /><meshStandardMaterial color={white} roughness={0.4} /></mesh>
        <mesh position={[0.2, DECK + 0.5, 0]}><boxGeometry args={[2.6, 0.22, 1.8]} /><meshStandardMaterial color={navy} roughness={0.3} /></mesh>
        <mesh position={[-1.8, DECK + 0.1, 0]}><boxGeometry args={[1.2, 0.5, 1.4]} /><meshStandardMaterial color="#e7ebf1" /></mesh>
        {/* keel */}
        <mesh position={[0.3, KEEL - 0.55, 0]}><boxGeometry args={[1.7, 1.3, 0.12]} /><meshStandardMaterial color="#222c3a" /></mesh>
        {/* rudder */}
        <group ref={rudder} position={[-4.55, DECK - 1.2, 0]}><mesh position={[-0.2, -0.45, 0]}><boxGeometry args={[0.5, 1.2, 0.07]} /><meshStandardMaterial color="#222c3a" /></mesh></group>
        {/* pedestal + wheel */}
        <mesh position={[-3.1, DECK + 0.45, 0]}><cylinderGeometry args={[0.07, 0.09, 0.8, 8]} /><meshStandardMaterial color="#9aa5b4" metalness={0.5} roughness={0.4} /></mesh>
        <mesh ref={wheel} position={[-3.1, DECK + 0.95, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.38, 0.03, 6, 20]} /><meshStandardMaterial color="#6b4a2b" /></mesh>
        {/* mast + boom + main */}
        <group position={[1.1, DECK + 0.05, 0]}>
          <mesh position={[0, 6.4, 0]}><cylinderGeometry args={[0.07, 0.1, 12.9, 8]} /><meshStandardMaterial color="#c7ced8" metalness={0.6} roughness={0.35} /></mesh>
          <group ref={mast}>
            <mesh position={[-2.0, 1.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 4.0, 8]} /><meshStandardMaterial color="#c7ced8" metalness={0.6} /></mesh>
            <mesh ref={mainMesh} geometry={mainG}><meshStandardMaterial color="#fbfbf8" roughness={0.9} side={DoubleSide} /></mesh>
          </group>
        </group>
        {/* jib */}
        <group position={[4.5, DECK + 0.35, 0]}>
          <group ref={jibG}><mesh ref={jibMesh} geometry={jibGeo}><meshStandardMaterial color="#ff8a7d" roughness={0.9} side={DoubleSide} /></mesh></group>
        </group>
        {/* stays */}
        <lineSegments>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array([
            4.5, DECK + 0.35, 0, 1.1, DECK + 12.6, 0, 1.1, DECK + 12.6, 0, -4.6, DECK + 0.3, 0,
            1.1, DECK + 8, 0, 1.0, DECK + 0.1, 1.5, 1.1, DECK + 8, 0, 1.0, DECK + 0.1, -1.5,
          ]), 3]} /></bufferGeometry>
          <lineBasicMaterial color="#9aa5b4" />
        </lineSegments>
        {fenders && [-1, 1].flatMap((s) => [-2, 0, 2].map((x) => (
          <mesh key={`${s}${x}`} position={[x, DECK - 0.45, s * (B / 2 + 0.08)]} rotation={[0, 0, 0]}><capsuleGeometry args={[0.1, 0.42, 4, 8]} /><meshStandardMaterial color="#f2f4f7" roughness={0.6} /></mesh>
        )))}
        {lines && (
          <lineSegments>
            <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array([
              3.4, DECK + 0.1, 1.3, 5.5, 0.35, 3.2, -3.4, DECK + 0.1, 1.3, -5.5, 0.35, 3.2,
              1.5, DECK + 0.1, 1.55, 2.6, 0.35, 3.2,
            ]), 3]} /></bufferGeometry>
            <lineBasicMaterial color="#e9d9b6" />
          </lineSegments>
        )}
      </group>
    </group>
  );
}
