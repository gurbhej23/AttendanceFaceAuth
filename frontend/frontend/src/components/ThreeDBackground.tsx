import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Global Three.js interactive 3D background with mouse-driven parallax,
 * left/right orbital 3D wireframe assemblies, and glowing particle depth field.
 */
export default function ThreeDBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    camera.position.z = 18;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Particle field
    const particleCount = 460;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x38bdf8), // cyan-400
      new THREE.Color(0x3b82f6), // blue-500
      new THREE.Color(0x818cf8), // indigo-400
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 26;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.18,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const disposables: { dispose: () => void }[] = [particleGeo, particleMat];

    // Left-side 3D cluster (clearly visible beside centered cards)
    const leftGroup = new THREE.Group();
    leftGroup.position.set(-12.5, 1.2, -1);

    const leftOuterGeo = new THREE.IcosahedronGeometry(2.4, 1);
    const leftOuterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const leftOuter = new THREE.Mesh(leftOuterGeo, leftOuterMat);

    const leftInnerGeo = new THREE.OctahedronGeometry(1.25, 0);
    const leftInnerMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const leftInner = new THREE.Mesh(leftInnerGeo, leftInnerMat);

    const leftRingGeo = new THREE.TorusGeometry(3.2, 0.045, 16, 80);
    const leftRingMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.3,
    });
    const leftRing = new THREE.Mesh(leftRingGeo, leftRingMat);
    leftRing.rotation.x = Math.PI / 3;

    leftGroup.add(leftOuter, leftInner, leftRing);
    scene.add(leftGroup);
    disposables.push(
      leftOuterGeo,
      leftOuterMat,
      leftInnerGeo,
      leftInnerMat,
      leftRingGeo,
      leftRingMat,
    );

    // Right-side 3D cluster (clearly visible beside centered cards)
    const rightGroup = new THREE.Group();
    rightGroup.position.set(12.5, -1.0, -1);

    const rightKnotGeo = new THREE.TorusKnotGeometry(1.85, 0.46, 80, 14);
    const rightKnotMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const rightKnot = new THREE.Mesh(rightKnotGeo, rightKnotMat);

    const rightRingGeo = new THREE.TorusGeometry(3.25, 0.045, 16, 80);
    const rightRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    const rightRing = new THREE.Mesh(rightRingGeo, rightRingMat);
    rightRing.rotation.x = -Math.PI / 3.2;

    rightGroup.add(rightKnot, rightRing);
    scene.add(rightGroup);
    disposables.push(rightKnotGeo, rightKnotMat, rightRingGeo, rightRingMat);

    const updateClusterPositions = () => {
      const aspect = window.innerWidth / window.innerHeight;
      const spreadX = Math.max(7.2, Math.min(13.5, aspect * 7.2));
      leftGroup.position.x = -spreadX;
      rightGroup.position.x = spreadX;
    };
    updateClusterPositions();

    let targetX = 0;
    let targetY = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      updateClusterPositions();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      camera.position.x += (targetX * 1.9 - camera.position.x) * 0.045;
      camera.position.y += (targetY * 1.3 - camera.position.y) * 0.045;
      camera.lookAt(0, 0, 0);

      particles.rotation.y = elapsed * 0.035 + targetX * 0.14;
      particles.rotation.x = targetY * 0.09;

      leftOuter.rotation.x += 0.003;
      leftOuter.rotation.y += 0.004;
      leftInner.rotation.x -= 0.005;
      leftInner.rotation.y -= 0.003;
      leftRing.rotation.z += 0.004;
      leftGroup.position.y = 1.2 + Math.sin(elapsed * 0.9) * 0.7;
      leftGroup.rotation.y = targetX * 0.25;
      leftGroup.rotation.x = targetY * 0.2;

      rightKnot.rotation.x += 0.0025;
      rightKnot.rotation.y -= 0.0035;
      rightRing.rotation.z -= 0.004;
      rightGroup.position.y = -1.0 + Math.cos(elapsed * 0.85) * 0.7;
      rightGroup.rotation.y = targetX * 0.25;
      rightGroup.rotation.x = targetY * 0.2;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
