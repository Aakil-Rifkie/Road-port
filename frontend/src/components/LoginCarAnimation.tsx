import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

interface LoginCarAnimationProps {
  cardRef: RefObject<HTMLDivElement | null>;
}

/**
 * City-map visual experiment for the login page:
 * Renders a top-down neighborhood (grass, stream, yards, pitched-roof buildings,
 * trees, and a two-lane asphalt road) around the login card, then animates a car
 * cruising the road, hitting a pothole, and swerving/spinning out with skid marks.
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
    const padX = Math.max(58, Math.min(86, (width - rect.width) * 0.28));
    const padTop = Math.max(48, Math.min(70, rect.top * 0.48));

    const L = rect.left - padX;
    const R = rect.right + padX;
    const T = rect.top - padTop;
    const startY = Math.min(height - 30, rect.top + rect.height * 0.62);
    const roadExitY = rect.top + rect.height * 0.78;

    const potholeX = rect.left + rect.width * 0.44;
    const potholeY = T;

    // 1. Grass base
    ctx.fillStyle = "#95cc66";
    ctx.fillRect(0, 0, width, height);

    // Subtle lighter grass patches
    ctx.fillStyle = "#a7d977";
    ctx.beginPath();
    ctx.ellipse(width * 0.14, height * 0.22, 180, 120, 0.2, 0, Math.PI * 2);
    ctx.ellipse(width * 0.86, height * 0.78, 200, 140, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Winding neighborhood stream on the left / bottom-left
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#d8e5b8";
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(width * 0.09, -30);
    ctx.bezierCurveTo(
      width * 0.04,
      height * 0.28,
      width * 0.16,
      height * 0.56,
      width * 0.06,
      height + 30,
    );
    ctx.stroke();

    ctx.strokeStyle = "#8fd0de";
    ctx.lineWidth = 30;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Sandy/paved residential lots in outer corners
    const drawLot = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = "#efe2c0";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(120, 145, 75, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    if (L > 130) {
      drawLot(18, 22, Math.min(180, L - 55), 140);
      drawLot(24, height - 155, Math.min(170, L - 60), 130);
    }
    if (width - R > 130) {
      drawLot(width - Math.min(195, width - R - 30), 22, 175, 145);
      drawLot(width - Math.min(195, width - R - 30), height - 160, 175, 135);
    }

    // 2. Two-lane asphalt road following the normal route (so the car swerves OUT of its lane)
    const normalRoadSvg = [
      `M -90 ${startY}`,
      `C ${L - 40} ${startY - 10}, ${L - 10} ${rect.top + rect.height * 0.2}, ${L + 10} ${T + 45}`,
      `C ${L + 24} ${T + 6}, ${L + 55} ${T}, ${L + 130} ${T}`,
      `L ${R - 110} ${T}`,
      `C ${R - 40} ${T}, ${R - 8} ${T + 8}, ${R + 14} ${T + 52}`,
      `C ${R + 36} ${rect.top + rect.height * 0.28}, ${R + 50} ${roadExitY}, ${width + 120} ${roadExitY}`,
    ].join(" ");

    const roadPath2D = new Path2D(normalRoadSvg);

    // Side street branches for extra city feel
    const sideBranch1 = new Path2D(
      `M ${L + 130} ${T} L ${L + 110} -40`,
    );
    const sideBranch2 = new Path2D(
      `M ${R - 110} ${T} L ${R - 95} -40`,
    );

    const drawRoadStroke = (path: Path2D, w: number, color: string, dash: number[] = []) => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.stroke(path);
      ctx.restore();
    };

    // Road curb / sidewalk edge
    drawRoadStroke(sideBranch1, 46, "#dfd8c3");
    drawRoadStroke(sideBranch2, 46, "#dfd8c3");
    drawRoadStroke(roadPath2D, 64, "#dfd8c3");

    // Asphalt surface
    drawRoadStroke(sideBranch1, 36, "#575e6b");
    drawRoadStroke(sideBranch2, 36, "#575e6b");
    drawRoadStroke(roadPath2D, 52, "#575e6b");

    // Dashed center lane markings
    drawRoadStroke(roadPath2D, 2.2, "rgba(255, 255, 255, 0.72)", [14, 14]);

    // 3. Top-down buildings (terracotta & slate pitched roofs)
    const drawBuilding = (
      x: number,
      y: number,
      w: number,
      h: number,
      angle: number,
      roof: "terracotta" | "slate",
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Soft ground shadow
      ctx.fillStyle = "rgba(20, 35, 15, 0.2)";
      ctx.fillRect(-w / 2 + 5, -h / 2 + 6, w, h);

      const light = roof === "terracotta" ? "#e07148" : "#6c7989";
      const dark = roof === "terracotta" ? "#c25430" : "#515c6b";

      // Two-tone pitched roof
      ctx.fillStyle = light;
      ctx.fillRect(-w / 2, -h / 2, w, h / 2);
      ctx.fillStyle = dark;
      ctx.fillRect(-w / 2, 0, w, h / 2);

      // Roof ridge line
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, 0);
      ctx.lineTo(w / 2 - 4, 0);
      ctx.stroke();

      ctx.restore();
    };

    // Top-down trees
    const drawTree = (x: number, y: number, r: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "rgba(20, 40, 15, 0.18)";
      ctx.beginPath();
      ctx.arc(3, 4, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#4d8a35";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#69ad48";
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.2, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Place buildings & trees in the open margins around the road & card
    if (L > 130) {
      drawBuilding(82, 74, 62, 42, 0.08, "terracotta");
      drawBuilding(148, 112, 44, 34, -0.1, "slate");
      drawBuilding(88, height - 92, 66, 44, -0.06, "terracotta");
      drawTree(38, 130, 15);
      drawTree(175, 50, 13);
      drawTree(48, height - 140, 16);
      drawTree(165, height - 55, 14);
    }
    if (width - R > 130) {
      const rx = width - 105;
      drawBuilding(rx, 82, 64, 44, -0.07, "terracotta");
      drawBuilding(rx - 52, 132, 42, 32, 0.12, "slate");
      drawBuilding(rx, height - 88, 68, 44, 0.05, "slate");
      drawTree(width - 42, 140, 16);
      drawTree(width - 175, 52, 13);
      drawTree(width - 48, height - 148, 15);
      drawTree(width - 175, height - 52, 14);
    }
    // Trees along bottom margin
    drawTree(rect.left + 80, rect.bottom + 42, 14);
    drawTree(rect.right - 90, rect.bottom + 45, 15);

    // 4. Cracked asphalt pothole on the upper straightaway
    const drawAsphaltPothole = (px: number, py: number) => {
      ctx.save();
      ctx.translate(px, py);

      ctx.fillStyle = "#272a30";
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.lineTo(-10, -10);
      ctx.lineTo(3, -11);
      ctx.lineTo(15, -5);
      ctx.lineTo(16, 4);
      ctx.lineTo(7, 10);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#16181c";
      ctx.beginPath();
      ctx.ellipse(-2, -1, 9, 5, -0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(25, 25, 28, 0.7)";
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      const cracks = [
        [-14, -2, -23, -7],
        [-9, -9, -12, -17],
        [14, -4, 24, -8],
        [15, 4, 23, 9],
      ];
      for (const [x1, y1, x2, y2] of cracks) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawAsphaltPothole(potholeX, potholeY);

    if (prefersReducedMotion) {
      carEl.style.opacity = "0";
      return;
    }

    // 5. Car path: drives normal road -> hits pothole -> swerves off-lane & spins out
    const svgPath = [
      `M -90 ${startY}`,
      `C ${L - 40} ${startY - 10}, ${L - 10} ${rect.top + rect.height * 0.2}, ${L + 10} ${T + 45}`,
      `C ${L + 24} ${T + 6}, ${L + 55} ${T}, ${L + 130} ${T}`,
      `L ${potholeX} ${potholeY}`,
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

      ctx.strokeStyle = `rgba(15, 15, 18, ${0.12 + intensity * 0.35})`;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = `rgba(10, 10, 12, ${0.22 + intensity * 0.52})`;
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

        let intensity = 0.08;
        let spinDeg = 0;

        if (hitTriggered) {
          const postT = Math.min(1, (progress - hitProgress) / (1 - hitProgress));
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
          <div className="absolute inset-x-1 inset-y-0.5 rounded-full bg-black/25 blur-[4px] translate-y-1" />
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
              fill="#94a3b8"
              fillOpacity="0.9"
            />

            {/* Rear windshield */}
            <path
              d="M23 18
                 C27 16, 32 16, 35 17
                 C34 25, 34 35, 35 43
                 C32 44, 27 44, 23 42
                 C21 35, 21 25, 23 18 Z"
              fill="#94a3b8"
              fillOpacity="0.9"
            />

            {/* Side windows (left & right) */}
            <path
              d="M39 13 L61 13 L59 17 L40 17 Z"
              fill="#94a3b8"
              fillOpacity="0.85"
            />
            <path
              d="M39 47 L61 47 L59 43 L40 43 Z"
              fill="#94a3b8"
              fillOpacity="0.85"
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
