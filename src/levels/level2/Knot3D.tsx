import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { TubeGeometry, type Mesh, type Vector3 } from 'three';
import { ROPE_R, buildKnot, knotById, type BuiltRope } from './knots';

const SEG = 360, RAD = 10;
const ease = (t: number) => t * t * (3 - 2 * t);

function Rope({ rope, frac }: { rope: BuiltRope; frac: number }) {
  const geo = useMemo(() => new TubeGeometry(rope.curve, SEG, ROPE_R, RAD, false), [rope]);
  const tip = useRef<Mesh>(null);
  const body = useRef<Mesh>(null);
  useEffect(() => () => geo.dispose(), [geo]);
  const idxPerSeg = RAD * 6;
  const total = geo.index ? geo.index.count : 0;
  useFrame(() => {
    const f = Math.max(0, Math.min(1, frac));
    const cnt = Math.floor((f * SEG)) * idxPerSeg;
    geo.setDrawRange(0, Math.min(total, cnt));
    if (tip.current) {
      tip.current.visible = f > 0.003;
      if (f > 0.003) tip.current.position.copy(rope.curve.getPointAt(f) as Vector3);
    }
    if (body.current) body.current.visible = f > 0.003;
  });
  return (
    <>
      <mesh ref={body} geometry={geo}><meshStandardMaterial color={rope.fill === '#ffffff' ? '#f4efe6' : rope.fill} roughness={0.7} /></mesh>
      <mesh ref={tip}><sphereGeometry args={[ROPE_R * 1.02, 12, 10]} /><meshStandardMaterial color={rope.color} roughness={0.5} /></mesh>
    </>
  );
}

/** p in 0..4: p=n shows the state after step n; in between it interpolates */
function Knot({ id, p }: { id: string; p: number }) {
  const k = useMemo(() => buildKnot(knotById(id)), [id]);
  const post = k.def.post;
  const sc = k.def.scale ?? 1;
  const i = Math.min(3, Math.floor(p)), t = ease(Math.min(1, p - i));
  const frac = (r: BuiltRope) => p >= 4 ? 1 : r.fracs[i] + (r.fracs[i + 1] - r.fracs[i]) * t;
  return (
    <group>
      {post && (
        <mesh position={[0, ((post.y0 + post.y1) / 2) * sc, 0]}>
          <cylinderGeometry args={[post.r * sc, post.r * sc, Math.abs(post.y1 - post.y0) * sc, 20]} />
          <meshStandardMaterial color="#b88c5a" roughness={0.8} />
        </mesh>
      )}
      {k.ropes.map((r, ri) => <Rope key={ri} rope={r} frac={frac(r)} />)}
    </group>
  );
}

export default function Knot3D({ id, step, playing, onStep, onEnd }: {
  id: string; step: number; playing: boolean; onStep: (n: number) => void; onEnd: () => void;
}) {
  const k = useMemo(() => buildKnot(knotById(id)), [id]);
  const [x0, y0, x1, y1] = k.def.view;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const w = Math.max(x1 - x0, (y1 - y0) * 1.3);
  const target = useRef(step);
  target.current = step;
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, w * 1.15], fov: 45 }} gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'none', background: 'linear-gradient(#eaf4fd,#d3e8f8)', borderRadius: 18 }}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 10]} intensity={1.4} />
      <directionalLight position={[-6, -4, -5]} intensity={0.5} />
      <group position={[-cx, -cy, 0]}>
        <Player id={id} target={target} playing={playing} onStep={onStep} onEnd={onEnd} />
      </group>
      <OrbitControls enablePan={false} minDistance={4} maxDistance={w * 2} makeDefault />
    </Canvas>
  );
}

function Player({ id, target, playing, onStep, onEnd }: {
  id: string; target: React.MutableRefObject<number>; playing: boolean; onStep: (n: number) => void; onEnd: () => void;
}) {
  const [p, setP] = useState(target.current);
  const pr = useRef(target.current);
  const last = useRef(-1);
  const ended = useRef(false);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    let np = pr.current;
    if (playing) {
      if (np >= 4) { if (!ended.current) { ended.current = true; onEnd(); } }
      else { np = Math.min(4, np + d / 2.4); ended.current = false; }
    } else {
      ended.current = false;
      const diff = target.current - np;
      np = Math.abs(diff) < 0.003 ? target.current : np + diff * Math.min(1, d * 5);
    }
    if (np !== pr.current) { pr.current = np; setP(np); }
    const n = Math.round(np);
    if (n !== last.current) { last.current = n; onStep(n); }
  });
  return <Knot id={id} p={p} />;
}
