import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function OrbitalGlobe({ mode = "daylight", className = "" }) {
  const layerRef = useRef(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.9, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.9, ease: "power3.out" });

    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      xTo(-nx * 14);
      yTo(-ny * 10);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div
      className={`orbit-globe-backdrop orbit-mode-${mode} ${className}`}
      aria-hidden="true"
    >
      <div ref={layerRef} className="orbit-globe-photo-layer" />
      <div className="orbit-globe-overlay" />
      <div className="orbit-globe-amber-glow" />
    </div>
  );
}
