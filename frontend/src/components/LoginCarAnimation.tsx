import { useEffect, useRef, useState, type RefObject } from "react";

interface LoginCarAnimationProps {
  stageRef: RefObject<HTMLDivElement | null>;
}

interface PathSample {
  x: number;
  y: number;
  len: number;
  angleDeg: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  isSmoke: boolean;
}

/**
 * Generates an organic closed contour using smooth radial harmonics (no jagged corners).
 */
function buildOrganicContour(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  steps = 28,
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const wobble =
      1 +
      0.13 * Math.cos(2 * theta - seed) +
      0.08 * Math.sin(3 * theta + seed * 1.7) +
      0.045 * Math.cos(5 * theta - seed * 0.6);
    pts.push({
      x: cx + Math.cos(theta) * rx * wobble,
      y: cy + Math.sin(theta) * ry * wobble,
    });
  }
  return pts;
}

/**
 * Traces a closed quadratic midpoint spline through the given points.
 */
function traceClosedSmooth(ctx: CanvasRenderingContext2D, pts: Vec2[]) {
  const n = pts.length;
  if (n < 3) return;
  const startMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const startMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.beginPath();
  ctx.moveTo(startMidX, startMidY);
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

/**
 * Traces a smooth open midpoint quadratic spline through sampled points.
 */
function traceOpenSmooth(ctx: CanvasRenderingContext2D, pts: Vec2[]) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (n === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < n - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
}

/**
 * Draws a tapered organic hairline crack using curved sub-segments.
 */
function drawTaperedCrack(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  baseWidth: number,
  alpha: number,
) {
  const segs = 10;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const px = (t: number) =>
      (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const py = (t: number) =>
      (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    ctx.strokeStyle = `rgba(38, 30, 8, ${alpha * (1 - t0 * 0.85)})`;
    ctx.lineWidth = Math.max(0.25, baseWidth * (1 - t0 * 0.82));
    ctx.beginPath();
    ctx.moveTo(px(t0), py(t0));
    ctx.lineTo(px(t1), py(t1));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Computes an offset ribbon polyline along a trail's local normal,
 * carrying forward the previous valid normal when wheel velocity pauses during a spin.
 */
function offsetTrail(pts: Vec2[], offset: number): Vec2[] {
  const n = pts.length;
  if (n < 2) return pts;
  const out: Vec2[] = new Array(n);
  let lastNx = 0;
  let lastNy = -1;
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const d = Math.hypot(dx, dy);
    if (d >= 0.6) {
      lastNx = -dy / d;
      lastNy = dx / d;
    }
    out[i] = {
      x: pts[i].x + lastNx * offset,
      y: pts[i].y + lastNy * offset,
    };
  }
  return out;
}

/**
 * Draws the sculptural recessed pothole with directional top-left studio light.
 */
function renderEditorialPothole(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.08);

  // 1. Subtle ambient depression halo in warm amber
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 38);
  halo.addColorStop(0, "rgba(120, 92, 6, 0.22)");
  halo.addColorStop(0.55, "rgba(145, 112, 8, 0.08)");
  halo.addColorStop(1, "rgba(145, 112, 8, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Crisp bottom-right sunlit bevel lip (light source: top-left)
  const rimPts = buildOrganicContour(1.5, 1.5, 22.5, 11.5, 0.55);
  traceClosedSmooth(ctx, rimPts);
  ctx.fillStyle = "rgba(255, 246, 178, 0.58)";
  ctx.fill();

  // 3. Outer worn recessed wall
  const outerPts = buildOrganicContour(0, 0, 21, 10.5, 0.55);
  traceClosedSmooth(ctx, outerPts);
  const outerGrad = ctx.createLinearGradient(-18, -10, 18, 10);
  outerGrad.addColorStop(0, "rgba(56, 44, 10, 0.50)");
  outerGrad.addColorStop(0.52, "rgba(92, 72, 16, 0.34)");
  outerGrad.addColorStop(1, "rgba(155, 122, 22, 0.20)");
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Soft hairline bevel edge
  ctx.strokeStyle = "rgba(42, 33, 8, 0.26)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 4. Deep shadowed inner basin (shifted slightly toward top-left)
  const innerPts = buildOrganicContour(-2, -1.2, 14, 6.6, 1.15);
  traceClosedSmooth(ctx, innerPts);
  const innerGrad = ctx.createRadialGradient(-5, -3, 1, 0, 0, 16);
  innerGrad.addColorStop(0, "rgba(22, 19, 10, 0.72)");
  innerGrad.addColorStop(0.55, "rgba(38, 32, 12, 0.56)");
  innerGrad.addColorStop(1, "rgba(68, 54, 14, 0.12)");
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // 5. Delicate inner fracture ring whisper
  const crackRingPts = buildOrganicContour(-1, 0, 17, 8.2, 0.9);
  traceClosedSmooth(ctx, crackRingPts);
  ctx.strokeStyle = "rgba(32, 26, 8, 0.16)";
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // 6. Subtle curved hairline surface cracks radiating organically
  drawTaperedCrack(ctx, -18, -3, -27, -6, -34, -12, 1.0, 0.38);
  drawTaperedCrack(ctx, -8, -9, -11, -15, -15, -19, 0.85, 0.3);
  drawTaperedCrack(ctx, 18, -2, 26, -5, 34, -9, 0.95, 0.34);
  drawTaperedCrack(ctx, 13, 8, 20, 13, 27, 15, 0.8, 0.26);

  // 7. Tiny subtle scattered grit specks near the exit rim
  const pebbles: Array<[number, number, number, number]> = [
    [25, -1.5, 1.2, 0.38],
    [29, 3.2, 0.9, 0.32],
    [21, 9.5, 1.1, 0.28],
    [-23, 6.2, 0.95, 0.3],
    [16, -9.8, 0.8, 0.24],
    [32, -3.5, 0.75, 0.22],
  ];
  for (const [gx, gy, gr, ga] of pebbles) {
    ctx.fillStyle = `rgba(38, 30, 10, ${ga})`;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Normalizes a monotonic driving speed curve:
 * smooth entrance -> slight corner ease -> calm straightaway -> post-impact slide.
 */
function easeDriveProgress(u: number): number {
  // Slight gentle ease-in-out while preserving brisk natural momentum
  const s = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  return u * 0.68 + s * 0.32;
}

export default function LoginCarAnimation({ stageRef }: LoginCarAnimationProps) {
  const potholeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const carRef = useRef<HTMLDivElement | null>(null);
  const carBodyRef = useRef<HTMLDivElement | null>(null);
  const brakeGlowRef = useRef<SVGGElement | null>(null);
  const headlightRef = useRef<SVGGElement | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [canReplay, setCanReplay] = useState(false);
  const [pinPos, setPinPos] = useState<Vec2 | null>(null);
  const [showPin, setShowPin] = useState(false);

  useEffect(() => {
    const potholeCanvas = potholeCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    const carEl = carRef.current;
    const carBodyEl = carBodyRef.current;
    const stageEl = stageRef.current;
    if (!potholeCanvas || !fxCanvas || !carEl || !carBodyEl || !stageEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let startTimer = 0;
    let pinTimer = 0;
    let disposed = false;

    const setupCanvas = (canvas: HTMLCanvasElement, w: number, h: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, w, h);
      return context;
    };

    const runScene = () => {
      if (disposed) return;
      cancelAnimationFrame(rafId);
      window.clearTimeout(startTimer);
      window.clearTimeout(pinTimer);
      setCanReplay(false);
      setShowPin(false);

      const bounds = stageEl.getBoundingClientRect();
      const width = bounds.width;
      const height = bounds.height;

      if (width < 200 || height < 200) return;

      const pCtx = setupCanvas(potholeCanvas, width, height);
      const fCtx = setupCanvas(fxCanvas, width, height);
      if (!pCtx || !fCtx) return;

      if (prefersReducedMotion) {
        carEl.style.opacity = "0";
        return;
      }

      // Vertical-to-diagonal stage choreography matching the split-view sketch:
      // 1) Enters from bottom-center curving gently upward
      // 2) Cruises straight up into the pothole near center of the right panel
      // 3) Hits pothole -> swerves sharply & spins out toward the top-right exit
      const potholeX = width * 0.44;
      const potholeY = height * 0.44;

      setPinPos({ x: potholeX, y: potholeY });
      renderEditorialPothole(pCtx, potholeX, potholeY);

      const svgPathD = [
        `M ${width * 0.42} ${height + 110}`,
        // Gentle natural S-approach from bottom edge up toward center lane
        `C ${width * 0.56} ${height * 0.86}, ${width * 0.34} ${height * 0.72}, ${potholeX} ${height * 0.62}`,
        // Calm vertical cruise straight into the pothole
        `L ${potholeX} ${potholeY}`,
        // Sudden evasive swerve & wide spin-out curving up-right out of frame
        `C ${potholeX} ${potholeY - 95}, ${width * 0.62} ${height * 0.36}, ${width * 0.76} ${height * 0.24}`,
        `C ${width * 0.88} ${height * 0.14}, ${width * 0.96} ${height * 0.1}, ${width + 130} ${height * 0.04}`,
      ].join(" ");

      // Sample path at uniform 1.8px arc-length steps via offscreen SVGPathElement
      const svgNS = "http://www.w3.org/2000/svg";
      const tmpSvg = document.createElementNS(svgNS, "svg");
      const tmpPath = document.createElementNS(svgNS, "path");
      tmpPath.setAttribute("d", svgPathD);
      tmpSvg.appendChild(tmpPath);

      const totalLen = tmpPath.getTotalLength();
      const stepPx = 1.8;
      const samples: PathSample[] = [];
      let hitIdx = 0;
      let minPotholeDist = Infinity;

      for (let len = 0; len <= totalLen; len += stepPx) {
        const pt = tmpPath.getPointAtLength(len);
        const ptPrev = tmpPath.getPointAtLength(Math.max(0, len - 8));
        const ptNext = tmpPath.getPointAtLength(Math.min(totalLen, len + 8));
        const angleDeg =
          (Math.atan2(ptNext.y - ptPrev.y, ptNext.x - ptPrev.x) * 180) / Math.PI;
        const d = Math.hypot(pt.x - potholeX, pt.y - potholeY);
        if (d < minPotholeDist) {
          minPotholeDist = d;
          hitIdx = samples.length;
        }
        samples.push({ x: pt.x, y: pt.y, len, angleDeg });
      }
      // Guarantee last endpoint is included
      const endPt = tmpPath.getPointAtLength(totalLen);
      const lastPrev = tmpPath.getPointAtLength(Math.max(0, totalLen - 8));
      samples.push({
        x: endPt.x,
        y: endPt.y,
        len: totalLen,
        angleDeg: (Math.atan2(endPt.y - lastPrev.y, endPt.x - lastPrev.x) * 180) / Math.PI,
      });

      const hitLen = samples[hitIdx].len;

      // Wheel geometry relative to car center (matches 84x42 coupe SVG)
      const rearOffset = -23;
      const frontOffset = 22;
      const halfTrack = 12.5;

      // Continuous trail arrays split cleanly into pre-hit (whisper) and post-hit (skid)
      const preRearL: Vec2[] = [];
      const preRearR: Vec2[] = [];
      const postRearL: Vec2[] = [];
      const postRearR: Vec2[] = [];
      const scrubFrontL: Vec2[] = [];
      const scrubFrontR: Vec2[] = [];

      const particles: DustParticle[] = [];
      let lastSampleIdx = -1;
      let hitFired = false;
      let impactRingAge = -1; // seconds since impact
      let lastFrameTime = 0;
      let smokeCooldown = 0;

      // Helper to compute car display pose (rotation, chassis jolt, slip) for any sample index
      const getPose = (idx: number) => {
        const s = samples[idx];
        let spinDeg = 0;
        let slipAbs = 0;
        let isPostHit = false;
        let brakeActive = 0;
        let joltScale = 1;
        let shadowCompress = 1;

        if (idx >= hitIdx) {
          isPostHit = true;
          const postDist = Math.max(0, s.len - hitLen);
          const postTotal = Math.max(1, totalLen - hitLen);
          const postT = Math.min(1, postDist / postTotal);

          // Whip sharply on impact, settle into a ~310° slide-out off the right edge
          const easedSpin = 1 - Math.pow(1 - postT, 2.35);
          spinDeg = easedSpin * 310;
          slipAbs = Math.abs(Math.sin(((spinDeg % 360) * Math.PI) / 180));
          brakeActive = Math.min(1, postDist / 26);

          // Short suspension dip & rebound right after hitting the pothole
          const impactT = Math.min(1, postDist / 130);
          if (impactT < 1) {
            const damp = Math.exp(-impactT * 5.2);
            joltScale = 1 - 0.08 * Math.sin(impactT * Math.PI * 3) * damp;
            shadowCompress = 1 - 0.52 * damp * Math.cos(impactT * Math.PI * 0.5);
          }
        }

        const displayDeg = s.angleDeg + spinDeg;
        return { s, displayDeg, isPostHit, brakeActive, slipAbs, joltScale, shadowCompress };
      };

      const appendWheelSamples = (upToIdx: number) => {
        for (let i = lastSampleIdx + 1; i <= upToIdx; i++) {
          const { s, displayDeg, isPostHit, slipAbs } = getPose(i);
          const rad = (displayDeg * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);

          const rl: Vec2 = {
            x: s.x + cos * rearOffset - sin * -halfTrack,
            y: s.y + sin * rearOffset + cos * -halfTrack,
          };
          const rr: Vec2 = {
            x: s.x + cos * rearOffset - sin * halfTrack,
            y: s.y + sin * rearOffset + cos * halfTrack,
          };

          if (!isPostHit) {
            preRearL.push(rl);
            preRearR.push(rr);
            // Seed post trail seamlessly from the exact pothole impact wheel coordinates
            if (i === hitIdx - 1) {
              postRearL.push(rl);
              postRearR.push(rr);
            }
          } else {
            if (postRearL.length === 0) {
              postRearL.push(rl);
              postRearR.push(rr);
            } else {
              postRearL.push(rl);
              postRearR.push(rr);
            }
            if (slipAbs > 0.32) {
              scrubFrontL.push({
                x: s.x + cos * frontOffset - sin * -halfTrack,
                y: s.y + sin * frontOffset + cos * -halfTrack,
              });
              scrubFrontR.push({
                x: s.x + cos * frontOffset - sin * halfTrack,
                y: s.y + sin * frontOffset + cos * halfTrack,
              });
            }
          }
        }
        lastSampleIdx = upToIdx;
      };

      const drawRibbon = (
        pts: Vec2[],
        outerColor: string | CanvasGradient,
        outerWidth: number,
        ribColor: string | CanvasGradient,
        ribWidth: number,
        ribOffset: number,
      ) => {
        if (pts.length < 2) return;
        fCtx.save();
        fCtx.lineCap = "round";
        fCtx.lineJoin = "round";

        // Soft rubber base smear
        fCtx.strokeStyle = outerColor;
        fCtx.lineWidth = outerWidth;
        traceOpenSmooth(fCtx, pts);
        fCtx.stroke();

        // Twin delicate tread grooves offset perpendicular to the wheel path
        fCtx.strokeStyle = ribColor;
        fCtx.lineWidth = ribWidth;
        traceOpenSmooth(fCtx, offsetTrail(pts, -ribOffset));
        fCtx.stroke();
        traceOpenSmooth(fCtx, offsetTrail(pts, ribOffset));
        fCtx.stroke();

        fCtx.restore();
      };

      const drawWorldShadow = (
        x: number,
        y: number,
        angleDeg: number,
        compress: number,
      ) => {
        const offX = 4 + 3 * compress;
        const offY = 5 + 4 * compress;
        fCtx.save();
        fCtx.translate(x + offX, y + offY);
        fCtx.rotate((angleDeg * Math.PI) / 180);
        fCtx.filter = `blur(${3 + 3 * compress}px)`;
        fCtx.fillStyle = `rgba(34, 25, 0, ${0.22 + (1 - compress) * 0.1})`;
        fCtx.beginPath();
        fCtx.roundRect(-41, -18.5, 82, 37, 15);
        fCtx.fill();
        fCtx.restore();
      };

      const spawnImpactBurst = () => {
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI * 0.72 + (i / 9) * Math.PI * 1.15 + (Math.random() - 0.5) * 0.2;
          const spd = 42 + Math.random() * 68;
          particles.push({
            x: potholeX + (Math.random() - 0.5) * 8,
            y: potholeY + (Math.random() - 0.5) * 5,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 1.2 + Math.random() * 1.6,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.28,
            isSmoke: false,
          });
        }
      };

      const spawnSmokeWisp = (rl: Vec2, rr: Vec2) => {
        for (const pt of [rl, rr]) {
          particles.push({
            x: pt.x + (Math.random() - 0.5) * 4,
            y: pt.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 18 - 6,
            size: 5 + Math.random() * 4,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.35,
            isSmoke: true,
          });
        }
      };

      const renderFrame = (idx: number, dt: number, finished: boolean) => {
        appendWheelSamples(idx);
        fCtx.clearRect(0, 0, width, height);

        // 1. Pre-pothole whisper tracks (ultra-subtle, seamless)
        drawRibbon(
          preRearL,
          "rgba(36, 28, 6, 0.065)",
          5.0,
          "rgba(30, 22, 6, 0.095)",
          1.1,
          1.8,
        );
        drawRibbon(
          preRearR,
          "rgba(36, 28, 6, 0.065)",
          5.0,
          "rgba(30, 22, 6, 0.095)",
          1.1,
          1.8,
        );

        // 2. Post-pothole deep silky rubber skid ribbons (seamless gradient entry)
        if (postRearL.length >= 2) {
          const p0 = postRearL[0];
          const outerGrad = fCtx.createLinearGradient(p0.x, p0.y, p0.x + 88, p0.y - 12);
          outerGrad.addColorStop(0, "rgba(24, 20, 10, 0.07)");
          outerGrad.addColorStop(0.45, "rgba(18, 16, 10, 0.22)");
          outerGrad.addColorStop(1, "rgba(16, 14, 10, 0.25)");

          const ribGrad = fCtx.createLinearGradient(p0.x, p0.y, p0.x + 88, p0.y - 12);
          ribGrad.addColorStop(0, "rgba(20, 16, 8, 0.12)");
          ribGrad.addColorStop(0.4, "rgba(14, 12, 8, 0.44)");
          ribGrad.addColorStop(1, "rgba(12, 11, 8, 0.48)");

          drawRibbon(postRearL, outerGrad, 7.6, ribGrad, 1.55, 2.15);
          drawRibbon(postRearR, outerGrad, 7.6, ribGrad, 1.55, 2.15);
        }

        // Lighter front-tire scrub trails during peak sideways spin
        if (scrubFrontL.length >= 2) {
          drawRibbon(
            scrubFrontL,
            "rgba(24, 20, 10, 0.11)",
            5.2,
            "rgba(18, 15, 9, 0.2)",
            1.1,
            1.5,
          );
          drawRibbon(
            scrubFrontR,
            "rgba(24, 20, 10, 0.11)",
            5.2,
            "rgba(18, 15, 9, 0.2)",
            1.1,
            1.5,
          );
        }

        // 3. Expanding subtle hairline impact ring around the pothole
        if (impactRingAge >= 0 && impactRingAge < 0.72) {
          impactRingAge += dt;
          const rt = Math.min(1, impactRingAge / 0.72);
          const eased = 1 - Math.pow(1 - rt, 3);
          const rX = 18 + eased * 44;
          const rY = 10 + eased * 28;
          fCtx.save();
          fCtx.strokeStyle = `rgba(28, 22, 6, ${(1 - rt) * 0.34})`;
          fCtx.lineWidth = Math.max(0.5, 1.6 * (1 - rt));
          fCtx.beginPath();
          fCtx.ellipse(potholeX, potholeY, rX, rY, -0.08, 0, Math.PI * 2);
          fCtx.stroke();
          fCtx.restore();
        }

        // 4. Update & render impact grit and soft rubber-smoke wisps
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const t = p.life / p.maxLife;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= p.isSmoke ? 0.94 : 0.91;
          p.vy *= p.isSmoke ? 0.94 : 0.91;

          fCtx.save();
          if (p.isSmoke) {
            const radius = p.size * (1 + t * 2.1);
            const grad = fCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
            grad.addColorStop(0, `rgba(255, 250, 224, ${(1 - t) * 0.32})`);
            grad.addColorStop(1, "rgba(255, 250, 224, 0)");
            fCtx.fillStyle = grad;
            fCtx.beginPath();
            fCtx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            fCtx.fill();
          } else {
            fCtx.fillStyle = `rgba(38, 30, 10, ${(1 - t) * 0.65})`;
            fCtx.beginPath();
            fCtx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
            fCtx.fill();
          }
          fCtx.restore();
        }

        // 5. Update world-space car shadow, car transform, and reactive brake lights
        const pose = getPose(idx);
        if (!finished) {
          drawWorldShadow(pose.s.x, pose.s.y, pose.displayDeg, pose.shadowCompress);
          carEl.style.opacity = "1";
          carEl.style.transform = `translate3d(${pose.s.x}px, ${pose.s.y}px, 0) translate(-50%, -50%) rotate(${pose.displayDeg}deg)`;
          carBodyEl.style.transform = `scale(${pose.joltScale})`;
        } else {
          carEl.style.opacity = "0";
        }

        if (brakeGlowRef.current) {
          brakeGlowRef.current.style.opacity = String(pose.brakeActive);
        }
        if (headlightRef.current) {
          headlightRef.current.style.opacity = String(0.55 - pose.brakeActive * 0.12);
        }

        // Spawn soft smoke wisps during active high-slip skidding
        if (
          !finished &&
          pose.isPostHit &&
          pose.slipAbs > 0.25 &&
          postRearL.length > 0 &&
          postRearR.length > 0
        ) {
          smokeCooldown -= dt;
          if (smokeCooldown <= 0) {
            smokeCooldown = 0.045;
            spawnSmokeWisp(
              postRearL[postRearL.length - 1],
              postRearR[postRearR.length - 1],
            );
          }
        }
      };

      // Position car off-screen initially
      const firstPose = getPose(0);
      carEl.style.transform = `translate3d(${firstPose.s.x}px, ${firstPose.s.y}px, 0) translate(-50%, -50%) rotate(${firstPose.displayDeg}deg)`;
      carEl.style.opacity = "0";

      const durationSec = 4.3;
      let startTime = 0;

      const tick = (now: number) => {
        if (disposed) return;
        if (!startTime) {
          startTime = now;
          lastFrameTime = now;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
        lastFrameTime = now;

        const elapsed = (now - startTime) / 1000;
        const u = Math.min(1, elapsed / durationSec);
        const eased = easeDriveProgress(u);
        const idx = Math.min(
          samples.length - 1,
          Math.floor(eased * (samples.length - 1)),
        );

        if (!hitFired && idx >= hitIdx) {
          hitFired = true;
          impactRingAge = 0;
          spawnImpactBurst();
          // Brief beat after impact so the viewer sees the swerve before the pin drops
          pinTimer = window.setTimeout(() => {
            if (!disposed) setShowPin(true);
          }, 240);
        }

        const finished = u >= 1 && particles.length === 0 && impactRingAge >= 0.72;
        renderFrame(idx, dt, u >= 1);

        if (!finished) {
          rafId = requestAnimationFrame(tick);
        } else {
          setCanReplay(true);
        }
      };

      startTimer = window.setTimeout(() => {
        if (!disposed) {
          rafId = requestAnimationFrame(tick);
        }
      }, 260);
    };

    runScene();

    let resizeTimeout = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(runScene, 180);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(startTimer);
      window.clearTimeout(pinTimer);
      window.clearTimeout(resizeTimeout);
      window.removeEventListener("resize", handleResize);
    };
  }, [stageRef, replayKey]);

  return (
    <>
      {/* Full-bleed canvas layers inside the right-hand yellow stage */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <canvas ref={potholeCanvasRef} className="absolute inset-0" />
        <canvas ref={fxCanvasRef} className="absolute inset-0" />

        {/* Sleek sculpted top-down black coupe */}
        <div
          ref={carRef}
          className="absolute top-0 left-0 will-change-transform opacity-0"
          style={{ width: 92, height: 44 }}
          aria-hidden="true"
        >
          <div
            ref={carBodyRef}
            className="relative w-full h-full will-change-transform"
          >
            <svg
              viewBox="0 0 180 86"
              className="w-full h-full overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="rpBodyGrad" x1="20" y1="8" x2="155" y2="76" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2c2d31" />
                  <stop offset="38%" stopColor="#141416" />
                  <stop offset="100%" stopColor="#08080a" />
                </linearGradient>
                <linearGradient id="rpGlassGrad" x1="50" y1="18" x2="128" y2="66" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#3b4048" />
                  <stop offset="55%" stopColor="#1b1e24" />
                  <stop offset="100%" stopColor="#0f1115" />
                </linearGradient>
                <linearGradient id="rpBeamGrad" x1="158" y1="43" x2="232" y2="43" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fff7c2" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#fff7c2" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="rpBrakeHalo" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft forward headlight cones */}
              <g ref={headlightRef} opacity="0.52">
                <path d="M158 25 L234 9 L234 38 L158 31 Z" fill="url(#rpBeamGrad)" />
                <path d="M158 61 L234 77 L234 48 L158 55 Z" fill="url(#rpBeamGrad)" />
              </g>

              {/* Reactive brake-light halo (flares ON at pothole impact) */}
              <g ref={brakeGlowRef} opacity="0" style={{ transition: "opacity 90ms ease-out" }}>
                <ellipse cx="14" cy="24" rx="16" ry="11" fill="url(#rpBrakeHalo)" />
                <ellipse cx="14" cy="62" rx="16" ry="11" fill="url(#rpBrakeHalo)" />
                <path d="M17 21 C19 19, 23 19, 25 21 L23 26 C20 26, 18 25, 17 21 Z" fill="#ff3b30" />
                <path d="M17 65 C19 67, 23 67, 25 65 L23 60 C20 60, 18 61, 17 65 Z" fill="#ff3b30" />
                <rect x="16" y="29" width="2.2" height="28" rx="1.1" fill="#ff453a" opacity="0.92" />
              </g>

              {/* Slim aero wing mirrors */}
              <path d="M104 17 C106 10, 112 9, 114 17 Z" fill="#161618" />
              <path d="M104 69 C106 76, 112 77, 114 69 Z" fill="#161618" />

              {/* Sculpted coupe body (front facing right) */}
              <path
                d="M21 21
                   C29 15, 48 14, 82 14
                   L122 15
                   C146 16, 161 24, 163 43
                   C161 62, 146 70, 122 71
                   L82 72
                   C48 72, 29 71, 21 65
                   C15 58, 15 28, 21 21 Z"
                fill="url(#rpBodyGrad)"
              />

              {/* Subtle crisp shoulder-line highlight (key light top-left) */}
              <path
                d="M28 21 C45 17, 78 16.5, 120 17.5 C140 18, 152 24, 156 35"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Sculpted hood crease lines */}
              <path
                d="M124 27 L153 31 M124 59 L153 55"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1.1"
                strokeLinecap="round"
              />

              {/* Windshield glass */}
              <path
                d="M96 22
                   C107 22, 118 25, 122 30
                   C124 37, 124 49, 122 56
                   C118 61, 107 64, 96 64
                   C99 51, 99 35, 96 22 Z"
                fill="url(#rpGlassGrad)"
              />
              {/* Glossy angled glass reflection */}
              <path
                d="M103 25 L112 26 L104 59 L99 57 Z"
                fill="rgba(255,255,255,0.13)"
              />

              {/* Rear fastback glass */}
              <path
                d="M36 25
                   C42 22, 50 22, 55 24
                   C53 36, 53 50, 55 62
                   C50 64, 42 64, 36 61
                   C33 50, 33 36, 36 25 Z"
                fill="url(#rpGlassGrad)"
              />

              {/* Sleek side greenhouse windows */}
              <path d="M59 19 L91 19 L89 24 L61 24 Z" fill="#23272f" />
              <path d="M59 67 L91 67 L89 62 L61 62 Z" fill="#23272f" />

              {/* Subtle satin roof panel */}
              <path
                d="M57 25 L94 24 C97 36, 97 50, 94 62 L57 61 C55 50, 55 36, 57 25 Z"
                fill="#141416"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="0.8"
              />

              {/* Crisp LED headlight blades */}
              <path
                d="M148 21 C154 23, 159 27, 160 32 C156 30, 151 27, 148 21 Z"
                fill="#fffde8"
              />
              <path
                d="M148 65 C154 63, 159 59, 160 54 C156 56, 151 59, 148 65 Z"
                fill="#fffde8"
              />

              {/* Dim resting taillights */}
              <path
                d="M17.5 22 C19.5 20.5, 22.5 20.5, 24 22 L22 25.5 C20 25.5, 18 24.5, 17.5 22 Z"
                fill="#991b1b"
                opacity="0.72"
              />
              <path
                d="M17.5 64 C19.5 65.5, 22.5 65.5, 24 64 L22 60.5 C20 60.5, 18 61.5, 17.5 64 Z"
                fill="#991b1b"
                opacity="0.72"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Minimal hazard pin-drop callout anchored to the pothole after impact */}
      {pinPos && (
        <div
          className={`pointer-events-none absolute z-10 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showPin
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-90 -translate-y-2"
          }`}
          style={{ left: pinPos.x, top: pinPos.y }}
          aria-hidden="true"
        >
          {/* Pulsing hairline ring on the pothole */}
          <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full border border-[#0e0e10]/35 animate-ping" />
          {/* Crisp map marker dot */}
          <span className="absolute -left-[5px] -top-[5px] w-[10px] h-[10px] rounded-full bg-[#0e0e10] ring-2 ring-[#faf8f2] flex items-center justify-center">
            <span className="w-1 h-1 rounded-full bg-[#f59e0b]" />
          </span>

          {/* Fine horizontal stem + minimal callout tag */}
          <div className="absolute right-[10px] -top-[1px] flex items-center">
            <div className="bg-[#0e0e10] text-[#faf8f2] px-3 py-1.5 rounded-[4px] shadow-lg whitespace-nowrap flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                <span>Pothole flagged</span>
              </div>
              <span className="font-mono text-[8.5px] tracking-[0.08em] text-[#faf8f2]/55">
                6.9218° N, 79.8452° E
              </span>
            </div>
            <span className="w-5 h-px bg-[#0e0e10]/45" />
          </div>
        </div>
      )}

      {/* Quiet bottom-right replay button after the drive concludes */}
      <button
        type="button"
        onClick={() => setReplayKey((k) => k + 1)}
        className={`inline-flex items-center gap-1.5 absolute bottom-7 right-8 z-20 font-mono text-[10px] uppercase tracking-[0.18em] text-black/60 hover:text-black transition-all duration-300 cursor-pointer ${
          canReplay
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-1 pointer-events-none"
        }`}
      >
        <span aria-hidden="true">↻</span>
        <span>Replay drive</span>
      </button>
    </>
  );
}
