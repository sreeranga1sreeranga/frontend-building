import { useEffect, useRef } from "react";
import * as THREE from "three";

const DAYMAP_URL =
  "https://raw.githubusercontent.com/itsron717/earthtextures/master/2k_earth_daymap.jpg";
const BUMP_URL =
  "https://raw.githubusercontent.com/itsron717/earthtextures/master/2k_earth_bump.jpg";
const SPECULAR_URL =
  "https://raw.githubusercontent.com/itsron717/earthtextures/master/2k_earth_specular_map.png";

function createFallbackDayTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const ocean = ctx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, "#0d2b52");
  ocean.addColorStop(0.5, "#154c79");
  ocean.addColorStop(1, "#091c36");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = "#2d6a4f";
  const continents = [
    [130, 110, 185, 115, 34],
    [225, 235, 115, 155, 28],
    [475, 105, 130, 85, 22],
    [490, 205, 135, 155, 28],
    [640, 115, 245, 130, 36],
    [775, 325, 120, 75, 20],
  ];
  continents.forEach(([x, y, w, h, r]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  });

  return new THREE.CanvasTexture(canvas);
}

export default function OrbitalGlobe({ mode = "daylight", className = "" }) {
  const mountRef = useRef(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });
  const lightRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let frameId;
    let renderer;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 1000);
      camera.position.set(0, 0, 2.75);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 1.35);
      directionalLight.position.set(5, 3, 5);
      scene.add(directionalLight);
      lightRef.current = directionalLight;

      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");

      const fallbackTex = createFallbackDayTexture();
      const earthTexture = loader.load(DAYMAP_URL, undefined, undefined, () => {
        material.map = fallbackTex;
        material.needsUpdate = true;
      });
      const bumpMap = loader.load(BUMP_URL);
      const specularMap = loader.load(SPECULAR_URL);

      const geometry = new THREE.SphereGeometry(1.18, 64, 64);
      const material = new THREE.MeshPhongMaterial({
        map: earthTexture,
        bumpMap,
        bumpScale: 0.05,
        specularMap,
        shininess: 12,
      });

      const globe = new THREE.Mesh(geometry, material);
      globe.position.set(0, -0.58, 0);
      scene.add(globe);

      // Subtle atmospheric rim
      const atmoGeo = new THREE.SphereGeometry(1.22, 64, 64);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
      });
      const atmo = new THREE.Mesh(atmoGeo, atmoMat);
      atmo.position.copy(globe.position);
      scene.add(atmo);

      const onPointerMove = (e) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        pointerRef.current.targetX = nx;
        pointerRef.current.targetY = ny;
      };
      window.addEventListener("pointermove", onPointerMove);

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      const animate = () => {
        frameId = requestAnimationFrame(animate);

        // Slow continuous rotation
        globe.rotation.y += 0.0008;

        // Smooth cursor-driven tilt & subtle follow
        const p = pointerRef.current;
        p.curX += (p.targetX - p.curX) * 0.05;
        p.curY += (p.targetY - p.curY) * 0.05;

        globe.rotation.x = p.curY * 0.28;
        globe.rotation.z = -p.curX * 0.14;
        globe.position.x = p.curX * 0.14;
        globe.position.y = -0.58 - p.curY * 0.08;
        atmo.position.copy(globe.position);

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("resize", onResize);
        geometry.dispose();
        material.dispose();
        atmoGeo.dispose();
        atmoMat.dispose();
        renderer.dispose();
      };
    } catch {
      // CSS horizon glow remains visible
    }
  }, []);

  useEffect(() => {
    if (lightRef.current) {
      lightRef.current.intensity = mode === "night" ? 0.65 : 1.35;
    }
  }, [mode]);

  return (
    <div className={`orbit-globe-wrap orbit-mode-${mode} ${className}`} aria-hidden="true">
      <div ref={mountRef} className="orbit-three-canvas" />
      <div className="orbit-horizon-glow" />
    </div>
  );
}