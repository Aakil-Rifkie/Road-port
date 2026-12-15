import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

interface LoginCarAnimationProps {
  cardRef: RefObject<HTMLDivElement | null>;
}

/**
 * Choreography:
 * 1. Enters from bottom-left and rounds the top-left curve smoothly.
 * 2. Cruises straight and steady above the login card.
 * 3. Hits a subtle cracked pothole mid-straightaway.
 * 4. Jolts, swerves off-line, spins out with dark skid marks, and slides off-frame.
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
    const startY = Math.min(height - 30, rect.top + rect.height * 0.62);

    // Pothole sits in the middle of the straight horizontal cruise above the card
    const potholeX = rect.left + rect.width * 0.44;
    const potholeY = T;

    const drawSubtlePothole = (px: number, py: number) => {
      ctx.save();
      ctx.translate(px, py);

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

      ctx.fillStyle = "rgba(24, 20, 10, 0.28)";
      ctx.beginPath();
      ctx.ellipse(-2, -1, 9, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();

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

    // 1) Drive & turn smoothly onto the straightaway
    // 2) Cruise straight into (potholeX, potholeY)
    // 3) Swerve sharply off-line and slide off the right edge of the frame
    const svgPath = [
      `M -90 ${startY}`,
      `C ${L - 40} ${startY - 10}, ${L - 10} ${rect.top + rect.height * 0.2}, ${L + 10} ${T + 45}`,
      `C ${L + 24} ${T + 6}, ${L + 55} ${T}, ${L + 130} ${T}`,
      `L ${potholeX} ${potholeY}`,
      // Hit pothole -> swerve up, fishtail down-right, and slide off-screen right
      `C ${potholeX + 55} ${T}, ${potholeX + 90} ${T - 34}, ${potholeX + 165} ${T - 26}`,
      `C ${potholeX + 245} ${T - 16}, ${R + 30} ${T + 25}, ${R + 65} ${rect.top + rect.height * 0.35}`,
      `S ${R + 130} ${rect.top + rect.height * 0.68}, ${width + 120} ${rect.top + rect.height * 0.78}`,
    ].join(" ");

    let prevLeft: { x: number; y: number } | null = null;
    let prevRight: { x: number; y: number } | null = null;
    let hitTriggered = false;
    let hitProgress = 1;

    gsap.set(carEl, {
      x: -90,
      y: startY,
      xPercent: -50,
      yPercent: -50,
      rotation: -15,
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

      ctx.strokeStyle = `rgba(18, 18, 18, ${0.1 + intensity * 0.3})`;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = `rgba(14, 14, 14, ${0.2 + intensity * 0.5})`;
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
        const progress = this.progress();
        const x = Number(gsap.getProperty(carEl, "x"));
        const y = Number(gsap.getProperty(carEl, "y"));
        const rotDeg = Number(gsap.getProperty(carEl, "rotation"));

        const distToPothole = Math.hypot(x - potholeX, y - potholeY);
        if (!hitTriggered && distToPothole < 24) {
          hitTriggered = true;
          hitProgress = progress;
          if (carBodyRef.current) {
            gsap.fromTo(
              carBodyRef.current,
              { scale: 1.18 },
              { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.4)" },
            );
          }
        }

        // Before hitting the pothole: steady driving with light tracks.
        // After hitting the pothole: car spins out (~300 deg) off-frame with dark skid marks!
        let intensity = 0.12;
        let spinDeg = 0;

        if (hitTriggered) {
          const postT = Math.min(1, (progress - hitProgress) / (1 - hitProgress));
          // Ease out the spin so it whips sharply right after impact and keeps sliding off-frame
          const easedSpin = 1 - Math.pow(1 - postT, 2.2);
          spinDeg = easedSpin * 310;
          intensity = 0.95;
          carEl.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${rotDeg + spinDeg}deg)`;
        }

        const rad = ((rotDeg + spinDeg) * Math.PI) / 180;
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
