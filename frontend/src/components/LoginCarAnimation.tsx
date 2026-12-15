import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

interface LoginCarAnimationProps {
  cardRef: RefObject<HTMLDivElement | null>;
}

/**
 * Animates a top-down black car entering from the bottom-left, hitting a subtle
 * cracked pothole on the left curve, fishtailing in a wide swerve across the top
 * with darker skid marks, then recovering and exiting off-screen bottom-right.
 */
export default function LoginCarAnimation({ cardRef }: LoginCarAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const carRef = useRef<HTMLDivElement | null>(null);
  const carBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const carEl = carRef.current;
    const cardEl = cardRef.current;
    if (!canvas || !carEl || !cardEl) return;

    // Skip on narrow screens where there is no room around the card
    if (window.innerWidth < 768) {
      carEl.style.opacity = "0";
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      carEl.style.opacity = "0";
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const rect = cardEl.getBoundingClientRect();

    const padX = Math.max(58, Math.min(92, (width - rect.width) * 0.3));
    const padTop = Math.max(48, Math.min(72, rect.top * 0.5));

    const L = rect.left - padX;
    const R = rect.right + padX;
    const T = rect.top - padTop;
    const midX = rect.left + rect.width * 0.5;
    const startY = Math.min(height - 24, rect.bottom + 10);
    const exitY = rect.top + rect.height * 0.86;

    // Pothole placed on the left approach so the car has plenty of room to swerve
    const potholeX = Math.max(70, L - 34);
    const potholeY = rect.top + rect.height * 0.2;

    // Draw a subtle, sketchy cracked-asphalt pothole rather than a solid black circle
    const drawSubtlePothole = (px: number, py: number) => {
      ctx.save();
      ctx.translate(px, py);

      // Soft recessed shadow
      ctx.fillStyle = "rgba(35, 28, 8, 0.16)";
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.lineTo(-10, -10);
      ctx.lineTo(3, -11);
      ctx.lineTo(15, -5);
      ctx.lineTo(17, 4);
      ctx.lineTo(7, 10);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();

      // Deeper inner lip on one edge for subtle depth
      ctx.fillStyle = "rgba(24, 20, 10, 0.28)";
      ctx.beginPath();
      ctx.ellipse(-2, -1, 9, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Jagged broken edge outline
      ctx.strokeStyle = "rgba(20, 20, 20, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-15, -1);
      ctx.lineTo(-9, -9);
      ctx.lineTo(3, -10);
      ctx.lineTo(14, -4);
      ctx.lineTo(15, 4);
      ctx.lineTo(6, 9);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.stroke();

      // Radiating hairline asphalt cracks
      ctx.strokeStyle = "rgba(20, 20, 20, 0.38)";
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      const cracks = [
        [-14, -2, -23, -7],
        [-9, -9, -12, -17],
        [14, -4, 24, -8],
        [15, 4, 23, 9],
        [-7, 8, -13, 16],
      ];
      for (const [x1, y1, x2, y2] of cracks) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.restore();
    };

    drawSubtlePothole(potholeX, potholeY);

    // Path: enter bottom-left -> curve up into pothole -> big wide swerve across top -> exit right
    const svgPath = [
      `M -90 ${startY}`,
      `C ${potholeX - 110} ${startY - 20}, ${potholeX - 10} ${rect.top + rect.height * 0.52}, ${potholeX} ${potholeY}`,
      // Hit pothole: kick wide up-left then swerve dramatically over the top
      `C ${potholeX + 10} ${potholeY - 58}, ${L + 20} ${T - 34}, ${rect.left + rect.width * 0.22} ${T - 26}`,
      // Counter-steer dip toward top-center, then catch the slide toward top-right
      `S ${midX + 40} ${T + 14}, ${rect.right - rect.width * 0.14} ${T - 12}`,
      // Recover smoothly around the right side and exit off-screen
      `S ${R + 28} ${T + 42}, ${R + 28} ${rect.top + rect.height * 0.36}`,
      `S ${R + 120} ${exitY - 10}, ${width + 110} ${exitY}`,
    ].join(" ");

    let prevLeft: { x: number; y: number } | null = null;
    let prevRight: { x: number; y: number } | null = null;
    let hitTriggered = false;

    gsap.set(carEl, {
      x: -90,
      y: startY,
      xPercent: -50,
      yPercent: -50,
      rotation: -20,
      opacity: 1,
    });

    const drawUniformTrack = (
      from: { x: number; y: number },
      to: { x: number; y: number },
      intensity: number,
    ) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.25) return;

      const nx = -dy / dist;
      const ny = dx / dist;
      const ux = dx / dist;
      const uy = dy / dist;

      const fx = from.x - ux * 0.2;
      const fy = from.y - uy * 0.2;
      const tx = to.x + ux * 0.2;
      const ty = to.y + uy * 0.2;

      ctx.save();
      ctx.lineCap = "butt";

      ctx.strokeStyle = `rgba(18, 18, 18, ${0.13 + intensity * 0.26})`;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = `rgba(14, 14, 14, ${0.24 + intensity * 0.44})`;
      ctx.lineWidth = 1.6;
      for (const offset of [-1.9, 1.9]) {
        ctx.beginPath();
        ctx.moveTo(fx + nx * offset, fy + ny * offset);
        ctx.lineTo(tx + nx * offset, ty + ny * offset);
        ctx.stroke();
      }

      ctx.restore();
    };

    const tl = gsap.timeline({ delay: 0.15 });

    tl.to(carEl, {
      duration: 4.2,
      ease: "power1.inOut",
      motionPath: {
        path: svgPath,
        autoRotate: true,
      },
      onUpdate() {
        const progress = this.progress();
        const x = Number(gsap.getProperty(carEl, "x"));
        const y = Number(gsap.getProperty(carEl, "y"));
        const rotDeg = Number(gsap.getProperty(carEl, "rotation"));

        const distToPothole = Math.hypot(x - potholeX, y - potholeY);
        if (!hitTriggered && distToPothole < 28) {
          hitTriggered = true;
          if (carBodyRef.current) {
            gsap.fromTo(
              carBodyRef.current,
              { scale: 1.16 },
              { scale: 1, duration: 0.48, ease: "elastic.out(1, 0.4)" },
            );
          }
        }

        // Smooth bell curve of swerve intensity & fishtail slip after hitting the pothole
        const swerveStart = 0.24;
        const swerveEnd = 0.72;
        let intensity = 0.15;
        let slipDeg = 0;

        if (progress >= swerveStart && progress <= swerveEnd) {
          const t = (progress - swerveStart) / (swerveEnd - swerveStart);
          const envelope = Math.sin(t * Math.PI); // 0 -> 1 -> 0 smoothly
          intensity = 0.15 + envelope * 0.85;
          slipDeg = Math.sin(t * Math.PI * 2.5) * 15 * envelope;
          carEl.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${rotDeg + slipDeg}deg)`;
        }

        const rad = ((rotDeg + slipDeg) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const rearDist = -22;
        const halfTrack = 11.5;

        const leftTire = {
          x: x + cos * rearDist - sin * -halfTrack,
          y: y + sin * rearDist + cos * -halfTrack,
        };
        const rightTire = {
          x: x + cos * rearDist - sin * halfTrack,
          y: y + sin * rearDist + cos * halfTrack,
        };

        if (prevLeft && prevRight) {
          drawUniformTrack(prevLeft, leftTire, intensity);
          drawUniformTrack(prevRight, rightTire, intensity);
        }

        prevLeft = leftTire;
        prevRight = rightTire;
      },
      onComplete() {
        carEl.style.opacity = "0";
      },
    });

    return () => {
      tl.kill();
    };
  }, [cardRef]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden hidden md:block">
      <canvas ref={canvasRef} className="absolute inset-0" />
      <div
        ref={carRef}
        className="absolute top-0 left-0 will-change-transform opacity-0"
        style={{ width: 76, height: 38 }}
        aria-hidden="true"
      >
        <div ref={carBodyRef} className="relative w-full h-full">
          {/* Soft ground shadow */}
          <div className="absolute inset-x-1 inset-y-0.5 rounded-full bg-black/20 blur-[4px] translate-y-1" />
          {/* Top-down plain black car silhouette */}
          <svg
            viewBox="0 0 120 60"
            className="relative w-full h-full drop-shadow-sm"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Side mirrors */}
            <path d="M72 8 C74 3, 78 3, 79 8 Z" fill="#111111" />
            <path d="M72 52 C74 57, 78 57, 79 52 Z" fill="#111111" />

            {/* Main body (front facing right) */}
            <path
              d="M12 14
                 C16 10, 30 9, 55 9
                 L86 10
                 C104 11, 115 17, 116 30
                 C115 43, 104 49, 86 50
                 L55 51
                 C30 51, 16 50, 12 46
                 C8 40, 8 20, 12 14 Z"
              fill="#111111"
            />

            {/* Front windshield */}
            <path
              d="M66 15
                 C74 15, 81 17, 84 21
                 C85 26, 85 34, 84 39
                 C81 43, 74 45, 66 45
                 C68 36, 68 24, 66 15 Z"
              fill="#fde047"
              fillOpacity="0.92"
            />

            {/* Rear windshield */}
            <path
              d="M23 18
                 C27 16, 32 16, 35 17
                 C34 25, 34 35, 35 43
                 C32 44, 27 44, 23 42
                 C21 35, 21 25, 23 18 Z"
              fill="#fde047"
              fillOpacity="0.92"
            />

            {/* Side windows (left & right) */}
            <path
              d="M39 13 L61 13 L59 17 L40 17 Z"
              fill="#fde047"
              fillOpacity="0.88"
            />
            <path
              d="M39 47 L61 47 L59 43 L40 43 Z"
              fill="#fde047"
              fillOpacity="0.88"
            />

            {/* Headlights */}
            <path
              d="M104 14 C110 16, 113 19, 114 23 C110 22, 106 19, 104 14 Z"
              fill="#fef9c3"
            />
            <path
              d="M104 46 C110 44, 113 41, 114 37 C110 38, 106 41, 104 46 Z"
              fill="#fef9c3"
            />

            {/* Taillights */}
            <path
              d="M11 16 C13 14, 16 14, 18 15 C16 18, 13 19, 11 16 Z"
              fill="#ef4444"
              fillOpacity="0.85"
            />
            <path
              d="M11 44 C13 46, 16 46, 18 45 C16 42, 13 41, 11 44 Z"
              fill="#ef4444"
              fillOpacity="0.85"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
