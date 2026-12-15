import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

interface LoginCarAnimationProps {
  cardRef: RefObject<HTMLDivElement | null>;
}

/**
 * Animates a top-down black car driving around the login card, hitting a
 * pothole along the top stretch, jolting & swerving with dark skid marks
 * before recovering and exiting off-screen.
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

    const padX = Math.max(54, Math.min(82, (width - rect.width) * 0.28));
    const padTop = Math.max(46, Math.min(68, rect.top * 0.48));

    const L = rect.left - padX;
    const R = rect.right + padX;
    const T = rect.top - padTop;
    const startY = rect.top + rect.height * 0.45;
    const exitY = rect.top + rect.height * 0.92;

    // Pothole sits on the upper road stretch before the swerve
    const potholeX = rect.left + rect.width * 0.3;
    const potholeY = T - 6;

    // Draw the pothole crater & small road cracks on the canvas
    const drawPothole = (px: number, py: number) => {
      ctx.save();
      ctx.translate(px, py);

      // Outer cracked asphalt rim
      ctx.fillStyle = "rgba(25, 25, 25, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 13, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Irregular jagged pothole hole
      ctx.fillStyle = "#18181b";
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.bezierCurveTo(-14, -10, -3, -11, 5, -9);
      ctx.bezierCurveTo(14, -7, 18, -1, 15, 5);
      ctx.bezierCurveTo(11, 10, -2, 10, -11, 7);
      ctx.bezierCurveTo(-17, 5, -18, 2, -16, -2);
      ctx.closePath();
      ctx.fill();

      // Inner shadow depth
      ctx.fillStyle = "#09090b";
      ctx.beginPath();
      ctx.ellipse(-1, 1, 9, 4.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Radiating hairline asphalt cracks
      ctx.strokeStyle = "rgba(24, 24, 27, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      const cracks = [
        [-15, -3, -24, -8],
        [14, -4, 23, -9],
        [12, 6, 21, 11],
        [-10, 7, -18, 12],
      ];
      for (const [x1, y1, x2, y2] of cracks) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.restore();
    };

    drawPothole(potholeX, potholeY);

    // Smooth path into the pothole, then a realistic swerve up & counter-steer
    // before recovering around the right side and exiting off-screen
    const svgPath = [
      `M -90 ${startY}`,
      `C ${L - 140} ${rect.top + rect.height * 0.78}, ${L - 8} ${rect.top + rect.height * 0.68}, ${L - 26} ${rect.top + rect.height * 0.24}`,
      `S ${potholeX - 110} ${potholeY}, ${potholeX} ${potholeY}`,
      `C ${potholeX + 42} ${potholeY}, ${potholeX + 52} ${T - 38}, ${potholeX + 95} ${T - 34}`,
      `S ${potholeX + 165} ${T + 6}, ${potholeX + 215} ${T + 4}`,
      `S ${R + 26} ${T + 40}, ${R + 26} ${rect.top + rect.height * 0.34}`,
      `S ${R + 130} ${rect.top + rect.height * 0.82}, ${width + 110} ${exitY}`,
    ].join(" ");

    let prevLeft: { x: number; y: number } | null = null;
    let prevRight: { x: number; y: number } | null = null;
    let hitTriggered = false;

    gsap.set(carEl, {
      x: -90,
      y: startY,
      xPercent: -50,
      yPercent: -50,
      rotation: 0,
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

      ctx.strokeStyle = `rgba(18, 18, 18, ${0.14 + intensity * 0.26})`;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = `rgba(14, 14, 14, ${0.26 + intensity * 0.44})`;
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
      duration: 4.1,
      ease: "power1.inOut",
      motionPath: {
        path: svgPath,
        autoRotate: true,
      },
      onUpdate() {
        const x = Number(gsap.getProperty(carEl, "x"));
        const y = Number(gsap.getProperty(carEl, "y"));
        const rotDeg = Number(gsap.getProperty(carEl, "rotation"));

        // Detect pothole impact when the car passes over (potholeX, potholeY)
        const distToPothole = Math.hypot(x - potholeX, y - potholeY);
        if (!hitTriggered && distToPothole < 24) {
          hitTriggered = true;
          // Quick suspension jolt on the inner car body so it doesn't conflict with position/rotation
          if (carBodyRef.current) {
            gsap.fromTo(
              carBodyRef.current,
              { scale: 1.15 },
              { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.45)" },
            );
          }
        }

        // Stronger, darker skid marks during the pothole swerve & recovery
        const swerveWindow =
          x >= potholeX - 10 && x <= potholeX + 280 && y < rect.top;
        const intensity = swerveWindow ? 0.95 : 0.18;

        // Slight counter-steer slip angle while swerving out of the pothole
        let slipDeg = 0;
        if (swerveWindow) {
          const swerveT = Math.max(0, Math.min(1, (x - potholeX) / 260));
          slipDeg = Math.sin(swerveT * Math.PI * 2) * 9 * (1 - swerveT * 0.4);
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
