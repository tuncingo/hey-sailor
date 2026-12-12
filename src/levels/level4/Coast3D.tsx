import { useMemo } from 'react';
import { DoubleSide, ExtrudeGeometry, Shape, ShapeGeometry } from 'three';
import type { Geo, XY } from './geo';

// Low-poly coast in our own style. World mapping matches the boat scene: sim (x, y) → three (x, up, -y).
const sh = (p: XY[]) => { const s = new Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };

function Land({ pts, h }: { pts: XY[]; h: number }) {
  const geo = useMemo(() => new ExtrudeGeometry(sh(pts), { depth: h, bevelEnabled: false }), [pts, h]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -3, 0]}>
      <meshStandardMaterial attach="material-0" color="#9cc27a" flatShading roughness={1} />
      <meshStandardMaterial attach="material-1" color="#b99f63" flatShading roughness={1} />
    </mesh>
  );
}
function Shoal({ pts }: { pts: XY[] }) {
  const geo = useMemo(() => new ShapeGeometry(sh(pts)), [pts]);
  return <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}><meshBasicMaterial color="#9fe8dc" transparent opacity={0.55} side={DoubleSide} depthWrite={false} /></mesh>;
}

export default function Coast3D({ g }: { g: Geo }) {
  const [fx, fy] = g.finish;
  return (
    <group>
      {g.land.map((p, i) => <Land key={i} pts={p} h={i === 2 ? 18 : 38} />)}
      {g.shoals.map((p, i) => <Shoal key={i} pts={p} />)}
      {/* finish: green ring on the water + a tall flag buoy */}
      <mesh position={[fx, 0.35, -fy]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[g.finishR - 1.5, g.finishR, 48]} /><meshBasicMaterial color="#37d39a" transparent opacity={0.8} side={DoubleSide} /></mesh>
      <group position={[fx, 0, -fy]}>
        <mesh position={[0, 6, 0]}><cylinderGeometry args={[0.25, 0.25, 12, 8]} /><meshStandardMaterial color="#fff" /></mesh>
        <mesh position={[1.6, 10.5, 0]}><boxGeometry args={[3.2, 1.8, 0.1]} /><meshStandardMaterial color="#37d39a" emissive="#37d39a" emissiveIntensity={0.4} /></mesh>
      </group>
    </group>
  );
}
