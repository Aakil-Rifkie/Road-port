import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

interface LoginCarAnimationProps {
  cardRef: RefObject<HTMLDivElement | null>;
}

/**
 * Animates a top-down black car driving around the login card on page load,
 * leaving behind dual tire skid marks on a high-DPI canvas, before parking smoothly.
 */
export default function LoginCarAnimation({ cardRef }: LoginCarAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const carRef = useRef<HTMLDivElement | null>(null);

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

    // Waypoints arching from bottom-left, over the top of the card, and parking on the right
    const padX = Math.max(46, Math.min(78, (width - rect.width) * 0.28));
    const padTop = Math.max(44, Math.min(68, rect.top * 0.45));

    const points = [
      { x: -60, y: rect.top + rect.height * 0.56 },
      { x: rect.left - padX * 1.15, y: rect.top + rect.height * 0.22 },
      { x: rect.left - padX * 0.55, y: rect.top - padTop * 0.85 },
      { x: rect.left + rect.width * 0.5, y: rect.top - padTop },
      { x: rect.right + padX * 0.65, y: rect.top - padTop * 0.78 },
      { x: rect.right + padX * 1.05, y: rect.top + rect.height * 0.14 },
      { x: rect.right + padX * 0.92, y: rect.top + rect.height * 0.54 },
    ];

    if (prefersReducedMotion) {
      const last = points[points.length - 1];
      gsap.set(carEl, {
        x: last.x,
        y: last.y,
        rotation: 92,
        opacity: 1,
      });
      return;
    }

    let prevLeft: { x: number; y: number } | null = null;
    let prevRight: { x: number; y: number } | null = null;
    let prevX = points[0].x;
    let prevY = points[0].y;
    let stepCount = 0;

    // Initialize car off-screen on the left
    gsap.set(carEl, {
      x: points[0].x,
      y: points[0].y,
      xPercent: -50,
      yPercent: -50,
      rotation: -45,
      opacity: 1,
    });

    const drawTreadSegment = (
      from: { x: number; y: number },
      to: { x: number; y: number },
      alpha: number,
      treadPhase: number,
    ) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.4) return;

      const nx = -dy / dist;
      const ny = dx / dist;

      // Outer rubber edge lines + subtle center rib for a realistic tire tread feel
      ctx.save();
      ctx.lineCap = "round";

      // Main soft rubber smudge
      ctx.strokeStyle = `rgba(18, 18, 18, ${alpha * 0.42})`;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      // Dual crisp tread ribs
      ctx.strokeStyle = `rgba(12, 12, 12, ${alpha * 0.72})`;
      ctx.lineWidth = 1.6;
      for (const offset of [-2.1, 2.1]) {
        ctx.beginPath();
        ctx.moveTo(from.x + nx * offset, from.y + ny * offset);
        ctx.lineTo(to.x + nx * offset, to.y + ny * offset);
        ctx.stroke();
      }

      // Periodic chevron/tread ticks
      if (treadPhase % 2 === 0) {
        ctx.strokeStyle = `rgba(15, 15, 15, ${alpha * 0.55})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(from.x - nx * 3.1, from.y - ny * 3.1);
        ctx.lineTo(to.x + nx * 3.1, to.y + ny * 3.1);
        ctx.stroke();
      }

      ctx.restore();
    };

    const tl = gsap.timeline({ delay: 0.15 });

    tl.to(carEl, {
      duration: 3.1,
      ease: "power2.inOut",
      motionPath: {
        path: points,
        curviness: 1.45,
        autoRotate: true,
      },
      onUpdate() {
        const progress = this.progress();
        const x = Number(gsap.getProperty(carEl, "x"));
        const y = Number(gsap.getProperty(carEl, "y"));
        const rotDeg = Number(gsap.getProperty(carEl, "rotation"));

        // Subtle slip/drift angle on the two main cornering arcs
        const corner1 = Math.exp(-Math.pow((progress - 0.24) / 0.1, 2));
        const corner2 = Math.exp(-Math.pow((progress - 0.72) / 0.11, 2));
        const driftDeg = corner1 * 8 - corner2 * 10;

        // Apply slight visual oversteer without fighting MotionPath's next frame
        carEl.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${rotDeg + driftDeg}deg)`;

        const speed = Math.hypot(x - prevX, y - prevY);
        prevX = x;
        prevY = y;

        // Compute rear-left and rear-right tire world positions
        const rad = ((rotDeg + driftDeg) * Math.PI) / 180;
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

        // Fade in at entry, stronger during corners, fade out gently before parking
        const entryFade = Math.min(1, progress / 0.08);
        const parkFade = progress > 0.84 ? Math.max(0, 1 - (progress - 0.84) / 0.14) : 1;
        const cornerBoost = 0.22 + (corner1 + corner2) * 0.48 + Math.min(0.18, speed * 0.012);
        const alpha = Math.min(0.82, entryFade * parkFade * cornerBoost);

        if (prevLeft && prevRight && alpha > 0.02) {
          stepCount++;
          drawTreadSegment(prevLeft, leftTire, alpha, stepCount);
          drawTreadSegment(prevRight, rightTire, alpha, stepCount);
        }

        prevLeft = leftTire;
        prevRight = rightTire;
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
        {/* Soft ground shadow */}
        <div
          className="absolute inset-x-1 inset-y-0.5 rounded-full bg-black/20 blur-[4px] translate-y-1"
        />
        {/* Top-down plain black car silhouette */}
        <svg
          viewBox="0 0 120 60"
          className="relative w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Side mirrors */}
          <path
            d="M72 8 C74 3, 78 3, 79 8 Z"
            fill="#111111"
          />
          <path
            d="M72 52 C74 57, 78 57, 79 52 Z"
            fill="#111111"
          />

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
  );
}
