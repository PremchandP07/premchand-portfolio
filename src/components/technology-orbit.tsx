import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, RoundedBox } from '@react-three/drei';
import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { siDocker, siKubernetes, siJenkins, siGithub, siLinux, siTerraform, siGrafana, siPrometheus, siPython } from 'simple-icons';

const technologies = [
  { name: 'AWS', path: '' }, { name: 'Docker', path: siDocker.path },
  { name: 'Kubernetes', path: siKubernetes.path }, { name: 'Jenkins', path: siJenkins.path },
  { name: 'GitHub', path: siGithub.path }, { name: 'Linux', path: siLinux.path },
  { name: 'Terraform', path: siTerraform.path }, { name: 'Grafana', path: siGrafana.path },
  { name: 'Prometheus', path: siPrometheus.path }, { name: 'Python', path: siPython.path },
];

type OrbitPalette = [string, string, string];

function Tile({ name, path, index, palette, reduced }: { name: string; path: string; index: number; palette: OrbitPalette; reduced: boolean }) {
  const ref = useRef<Group>(null);
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = palette[1] ?? 'gold';
      if (path) { ctx.save(); ctx.translate(64, 40); ctx.scale(5.33, 5.33); ctx.fill(new Path2D(path)); ctx.restore(); }
      else { ctx.font = 'bold 68px Arial'; ctx.textAlign = 'center'; ctx.fillText('aws', 128, 128); ctx.lineWidth = 5; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(66, 145); ctx.quadraticCurveTo(126, 177, 191, 142); ctx.stroke(); }
      ctx.font = '19px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = palette[2] ?? 'white'; ctx.fillText(name.toUpperCase(), 128, 220);
    }
    const result = new CanvasTexture(canvas); result.colorSpace = SRGBColorSpace; return result;
  }, [name, path, palette]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(({ clock }) => { if (ref.current && !reduced) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.25 + index) * 0.08; });
  return <Billboard><group ref={ref}>
    <RoundedBox args={[0.95, 0.95, 0.2]} radius={0.08} smoothness={3}><meshStandardMaterial color={palette[0]} roughness={0.32} metalness={0.65} /></RoundedBox>
    <RoundedBox args={[0.96, 0.96, 0.17]} radius={0.08} smoothness={2}><meshBasicMaterial color={palette[1]} wireframe transparent opacity={0.15} /></RoundedBox>
    <mesh position={[0, 0, 0.112]}><planeGeometry args={[0.82, 0.82]} /><meshBasicMaterial map={texture} transparent depthWrite={false} /></mesh>
  </group></Billboard>;
}

function Orbit({ reduced, palette }: { reduced: boolean; palette: OrbitPalette }) {
  const group = useRef<Group>(null);
  const tiles = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!group.current || !tiles.current) return;
    group.current.rotation.y += ((reduced ? 0 : pointer.x * 0.18) - group.current.rotation.y) * 0.025;
    group.current.rotation.x += ((reduced ? -0.1 : -pointer.y * 0.12 - 0.1) - group.current.rotation.x) * 0.025;
    const scroll = Math.min(window.scrollY / 1500, 1);
    group.current.position.y = scroll * 0.22;
    const time = reduced ? 0 : clock.elapsedTime * 0.065;
    tiles.current.children.forEach((tile, i) => {
      const angle = i / technologies.length * Math.PI * 2 + time;
      tile.position.set(Math.cos(angle) * 2.9, Math.sin(angle) * 2.05, Math.sin(angle + 0.4) * 1.1);
    });
  });
  return <group ref={group} rotation={[0, 0, -0.15]}>
    {[0, 1, 2].map((i) => <mesh key={i} rotation={[0.2 + i * 0.48, i * 0.45, 0.2]}><torusGeometry args={[2.75 + i * 0.2, 0.007, 6, 128]} /><meshStandardMaterial color={palette[1]} transparent opacity={0.2 + i * 0.035} roughness={0.5} metalness={0.8} /></mesh>)}
    <group ref={tiles}>{technologies.map((tech, index) => <group key={tech.name}><Tile {...tech} index={index} palette={palette} reduced={reduced} /></group>)}</group>
  </group>;
}

export default function TechnologyOrbit() {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const palette = useMemo<OrbitPalette>(() => {
    const css = getComputedStyle(document.documentElement);
    const canvas = document.createElement('canvas'); canvas.width = 1; canvas.height = 1;
    const ctx = canvas.getContext('2d');
    const convert = (name: string) => {
      if (!ctx) return css.getPropertyValue(name).trim();
      ctx.fillStyle = css.getPropertyValue(name).trim(); ctx.fillRect(0, 0, 1, 1);
      const pixel = ctx.getImageData(0, 0, 1, 1).data;
      return `rgb(${pixel[0] ?? 0}, ${pixel[1] ?? 0}, ${pixel[2] ?? 0})`;
    };
    return [convert('--orbit-surface'), convert('--primary'), convert('--foreground')];
  }, []);
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.3, 8.6], fov: 43 }} gl={{ alpha: true, antialias: true }} aria-label="Rotating three-dimensional orbit of AWS, Docker, Kubernetes and DevOps technologies">
    <ambientLight intensity={1.8} /><directionalLight position={[3, 5, 5]} intensity={4} color={palette[1]} /><pointLight position={[-4, -2, 3]} intensity={18} color={palette[0]} />
    <Orbit reduced={reduced} palette={palette} />
  </Canvas>;
}