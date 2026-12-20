"use client";

import React, { useCallback, useEffect, useRef } from "react";
import "./Cubes.css";

interface CubeState {
  r: number;
  c: number;
  curX: number;
  curY: number;
  tgtX: number;
  tgtY: number;
  rippleStart: number; // timestamp in ms, -1 if none
  rippleAnimMs: number;
  rippleHoldMs: number;
}

// 8 corners of unit cube centered at origin (-0.5..0.5)
const CORNERS: [number, number, number][] = [
  [-0.5, -0.5, -0.5], // 0: back-top-left
  [0.5, -0.5, -0.5],  // 1: back-top-right
  [0.5, 0.5, -0.5],   // 2: back-bottom-right
  [-0.5, 0.5, -0.5],  // 3: back-bottom-left
  [-0.5, -0.5, 0.5],  // 4: front-top-left
  [0.5, -0.5, 0.5],   // 5: front-top-right
  [0.5, 0.5, 0.5],    // 6: front-bottom-right
  [-0.5, 0.5, 0.5],   // 7: front-bottom-left
];

// 6 faces as indices into CORNERS (last one is front)
const FACES: { indices: [number, number, number, number]; isFront?: boolean }[] = [
  { indices: [0, 1, 2, 3] }, // back
  { indices: [0, 1, 5, 4] }, // top
  { indices: [3, 2, 6, 7] }, // bottom
  { indices: [0, 3, 7, 4] }, // left
  { indices: [1, 2, 6, 5] }, // right
  { indices: [4, 5, 6, 7], isFront: true }, // front
];

function parseBorder(borderStyle: string): {
  width: number;
  dashed: boolean;
  color: string;
} {
  const parts = borderStyle.trim().split(/\s+/);
  const width = parseFloat(parts[0]) || 1;
  const dashed = parts.includes("dotted") || parts.includes("dashed");
  const color = parts[parts.length - 1] || "#6d28d9";
  return { width, dashed, color };
}

function hexToRgb(color: string): [number, number, number] {
  const hex = color.replace("#", "").trim();
  if (hex.length === 3) {
    return [
      parseInt(hex[0] + hex[0], 16),
      parseInt(hex[1] + hex[1], 16),
      parseInt(hex[2] + hex[2], 16),
    ];
  }
  if (hex.length === 6) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }
  return [124, 58, 237];
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

const Cubes = ({
  gridSize = 10,
  cubeSize,
  maxAngle = 45,
  radius = 3,
  duration = { enter: 0.3, leave: 0.6 },
  cellGap,
  borderStyle = "1px solid #fff",
  faceColor = "#060010",
  autoAnimate = true,
  rippleOnClick = true,
  rippleColor = "#fff",
  rippleSpeed = 2,
  logoSrc,
  containerRef,
  className = "",
  paused = false,
}: {
  gridSize?: number;
  cubeSize?: number;
  maxAngle?: number;
  radius?: number;
  easing?: string;
  duration?: { enter: number; leave: number };
  cellGap?: number | { col?: number; row?: number };
  borderStyle?: string;
  faceColor?: string;
  shadow?: boolean | string;
  autoAnimate?: boolean;
  rippleOnClick?: boolean;
  rippleColor?: string;
  rippleSpeed?: number;
  logoSrc?: string;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
  paused?: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cubesRef = useRef<CubeState[]>([]);
  const logoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const dirtyRef = useRef(true);

  const eventTargetRef = containerRef ?? canvasRef;
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userActiveRef = useRef(false);
  const simPosRef = useRef({ x: 0, y: 0 });
  const simTargetRef = useRef({ x: 0, y: 0 });
  const loopRAFRef = useRef<number | null>(null);
  const entranceCompleteRef = useRef(false);
  const scrollingRef = useRef(false);
  const scrollResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const colGapPx =
    typeof cellGap === "number" ? cellGap : (cellGap?.col ?? 2);
  const rowGapPx =
    typeof cellGap === "number" ? cellGap : (cellGap?.row ?? 2);

  const enterDur = duration.enter;
  const leaveDur = duration.leave;

  // Initialize cube grid state
  useEffect(() => {
    const arr: CubeState[] = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        arr.push({
          r,
          c,
          curX: 0,
          curY: 0,
          tgtX: 0,
          tgtY: 0,
          rippleStart: -1,
          rippleAnimMs: 0,
          rippleHoldMs: 0,
        });
      }
    }
    cubesRef.current = arr;
    dirtyRef.current = true;
  }, [gridSize]);

  // Pre-tint logo ONCE onto a small offscreen canvas (64x64)
  useEffect(() => {
    if (!logoSrc) {
      logoCanvasRef.current = null;
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const off = document.createElement("canvas");
      const dim = 96;
      off.width = dim;
      off.height = dim;
      const octx = off.getContext("2d");
      if (!octx) return;

      // Preserve logo aspect ratio inside 55% of the cube face
      const pad = dim * 0.225; // (1 - 0.55) / 2
      const avail = dim - pad * 2;
      const aspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
      let dw = avail;
      let dh = avail;
      if (aspect > 1) {
        dh = avail / aspect;
      } else {
        dw = avail * aspect;
      }
      const dx = (dim - dw) / 2;
      const dy = (dim - dh) / 2;

      octx.drawImage(img, dx, dy, dw, dh);
      octx.globalCompositeOperation = "source-in";
      octx.fillStyle = "rgba(109, 40, 217, 0.6)"; // #6d28d9 at 0.6 opacity
      octx.fillRect(0, 0, dim, dim);

      logoCanvasRef.current = off;
      dirtyRef.current = true;
    };
    img.src = logoSrc.startsWith("/") ? logoSrc : `/${logoSrc}`;
    return () => {
      cancelled = true;
    };
  }, [logoSrc]);

  const setTargetsAt = useCallback(
    (rowCenter: number, colCenter: number) => {
      const cubes = cubesRef.current;
      for (let i = 0; i < cubes.length; i++) {
        const cube = cubes[i];
        const dist = Math.hypot(cube.r - rowCenter, cube.c - colCenter);
        if (dist <= radius) {
          const pct = 1 - dist / radius;
          const angle = pct * maxAngle;
          cube.tgtX = -angle;
          cube.tgtY = angle;
        } else {
          cube.tgtX = 0;
          cube.tgtY = 0;
        }
      }
      dirtyRef.current = true;
    },
    [radius, maxAngle]
  );

  const resetAll = useCallback(() => {
    const cubes = cubesRef.current;
    for (let i = 0; i < cubes.length; i++) {
      cubes[i].tgtX = 0;
      cubes[i].tgtY = 0;
    }
    dirtyRef.current = true;
  }, []);

  const triggerRipple = useCallback(
    (centerRow: number, centerCol: number) => {
      const now = performance.now();
      const spreadMs = (150 / rippleSpeed);
      const animMs = (300 / rippleSpeed);
      const holdMs = (600 / rippleSpeed);
      let maxRing = 0;

      const cubes = cubesRef.current;
      for (let i = 0; i < cubes.length; i++) {
        const cube = cubes[i];
        const ring = Math.round(
          Math.hypot(cube.r - centerRow, cube.c - centerCol)
        );
        if (ring > maxRing) maxRing = ring;
        cube.rippleStart = now + ring * spreadMs;
        cube.rippleAnimMs = animMs;
        cube.rippleHoldMs = holdMs;
      }
      dirtyRef.current = true;
      return maxRing * spreadMs + animMs * 2 + holdMs;
    },
    [rippleSpeed]
  );

  const onClick = useCallback(
    (e: MouseEvent) => {
      if (!rippleOnClick || !canvasRef.current || pausedRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const colHit = Math.floor(((e.clientX - rect.left) / rect.width) * gridSize);
      const rowHit = Math.floor(((e.clientY - rect.top) / rect.height) * gridSize);
      triggerRipple(rowHit, colHit);
    },
    [rippleOnClick, gridSize, triggerRipple]
  );

  // ResizeObserver for crisp HiDPI canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w === 0 || h === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      sizeRef.current = { width: w, height: h, dpr };
      dirtyRef.current = true;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, []);

  // Single 2D Canvas render + animation loop
  useEffect(() => {
    if (paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const border = parseBorder(borderStyle);
    const [ripR, ripG, ripB] = hexToRgb(rippleColor);
    const hasBaseFill = faceColor && faceColor !== "transparent";

    if (simPosRef.current.x === 0 && simPosRef.current.y === 0) {
      simPosRef.current = {
        x: Math.random() * gridSize,
        y: Math.random() * gridSize,
      };
      simTargetRef.current = {
        x: Math.random() * gridSize,
        y: Math.random() * gridSize,
      };
    }

    const enterRate = 4 / Math.max(enterDur, 0.05);
    const leaveRate = 3 / Math.max(leaveDur, 0.05);
    const DEG2RAD = Math.PI / 180;

    // Reusable buffers to avoid per-frame allocations
    const px = new Float32Array(8);
    const py = new Float32Array(8);
    const pz = new Float32Array(8);
    const faceOrder = [0, 1, 2, 3, 4, 5];
    const faceZ = new Float32Array(6);

    const draw = (now: number) => {
      const { width, height, dpr } = sizeRef.current;
      if (width === 0 || height === 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cellW = (width - colGapPx * (gridSize - 1)) / gridSize;
      const cellH = (height - rowGapPx * (gridSize - 1)) / gridSize;
      const side = cubeSize ?? Math.min(width, height) * 0.04;
      const logoCanvas = logoCanvasRef.current;

      ctx.strokeStyle = border.color;
      ctx.lineWidth = border.width;
      if (border.dashed) {
        ctx.setLineDash([1.5, 2.5]);
      } else {
        ctx.setLineDash([]);
      }

      const cubes = cubesRef.current;
      for (let i = 0; i < cubes.length; i++) {
        const cube = cubes[i];
        const cx = cube.c * (cellW + colGapPx) + cellW * 0.5;
        const cy = cube.r * (cellH + rowGapPx) + cellH * 0.5;

        // Compute ripple alpha if active
        let rippleAlpha = 0;
        if (cube.rippleStart >= 0) {
          const elapsed = now - cube.rippleStart;
          if (elapsed >= 0) {
            const total = cube.rippleAnimMs * 2 + cube.rippleHoldMs;
            if (elapsed < cube.rippleAnimMs) {
              rippleAlpha = easeOutCubic(elapsed / cube.rippleAnimMs);
            } else if (elapsed < cube.rippleAnimMs + cube.rippleHoldMs) {
              rippleAlpha = 1;
            } else if (elapsed < total) {
              rippleAlpha =
                1 -
                easeOutCubic(
                  (elapsed - cube.rippleAnimMs - cube.rippleHoldMs) /
                    cube.rippleAnimMs
                );
            } else {
              cube.rippleStart = -1;
            }
          }
        }

        // Fast path when cube is completely flat (0, 0)
        if (cube.curX === 0 && cube.curY === 0) {
          const half = side * 0.5;
          const x0 = cx - half;
          const y0 = cy - half;
          if (hasBaseFill) {
            ctx.fillStyle = faceColor;
            ctx.fillRect(x0, y0, side, side);
          }
          if (rippleAlpha > 0.01) {
            ctx.fillStyle = `rgba(${ripR}, ${ripG}, ${ripB}, ${rippleAlpha.toFixed(3)})`;
            ctx.fillRect(x0, y0, side, side);
          }
          ctx.strokeRect(x0, y0, side, side);
          if (logoCanvas) {
            ctx.drawImage(logoCanvas, x0, y0, side, side);
          }
          continue;
        }

        // 3D rotation: rotateX(curX) then rotateY(curY)
        // Note: CSS rotateX(+deg) tilts top away (-z), bottom forward (+z);
        // CSS rotateY(+deg) tilts right away (-z), left forward (+z).
        const rx = cube.curX * DEG2RAD;
        const ry = cube.curY * DEG2RAD;
        const cosX = Math.cos(rx);
        const sinX = Math.sin(rx);
        const cosY = Math.cos(ry);
        const sinY = Math.sin(ry);

        for (let v = 0; v < 8; v++) {
          const vx = CORNERS[v][0] * side;
          const vy = CORNERS[v][1] * side;
          const vz = CORNERS[v][2] * side;

          // Rotate around Y first, then X (matches CSS rotateX(...) rotateY(...))
          const x1 = vx * cosY + vz * sinY;
          const z1 = -vx * sinY + vz * cosY;
          const y2 = vy * cosX - z1 * sinX;
          const z2 = vy * sinX + z1 * cosX;

          // Subtle perspective
          const scale = 1000 / (1000 - z2);
          px[v] = cx + x1 * scale;
          py[v] = cy + y2 * scale;
          pz[v] = z2;
        }

        // Sort 6 faces back-to-front by average Z
        for (let f = 0; f < 6; f++) {
          const idx = FACES[f].indices;
          faceZ[f] = (pz[idx[0]] + pz[idx[1]] + pz[idx[2]] + pz[idx[3]]) * 0.25;
          faceOrder[f] = f;
        }
        // Simple insertion sort for 6 items (fastest, zero allocations)
        for (let a = 1; a < 6; a++) {
          const key = faceOrder[a];
          const kz = faceZ[key];
          let b = a - 1;
          while (b >= 0 && faceZ[faceOrder[b]] > kz) {
            faceOrder[b + 1] = faceOrder[b];
            b--;
          }
          faceOrder[b + 1] = key;
        }

        const fillRipple =
          rippleAlpha > 0.01
            ? `rgba(${ripR}, ${ripG}, ${ripB}, ${rippleAlpha.toFixed(3)})`
            : null;

        for (let fi = 0; fi < 6; fi++) {
          const face = FACES[faceOrder[fi]];
          const idx = face.indices;
          ctx.beginPath();
          ctx.moveTo(px[idx[0]], py[idx[0]]);
          ctx.lineTo(px[idx[1]], py[idx[1]]);
          ctx.lineTo(px[idx[2]], py[idx[2]]);
          ctx.lineTo(px[idx[3]], py[idx[3]]);
          ctx.closePath();

          if (hasBaseFill) {
            ctx.fillStyle = faceColor;
            ctx.fill();
          }
          if (fillRipple) {
            ctx.fillStyle = fillRipple;
            ctx.fill();
          }
          ctx.stroke();

          // Draw logo mapped onto the front face using affine basis vectors
          if (face.isFront && logoCanvas) {
            const ux = px[5] - px[4];
            const uy = py[5] - py[4];
            const vx = px[7] - px[4];
            const vy = py[7] - py[4];
            ctx.save();
            ctx.transform(ux / 96, uy / 96, vx / 96, vy / 96, px[4], py[4]);
            ctx.drawImage(logoCanvas, 0, 0);
            ctx.restore();
          }
        }
      }
    };

    let lastTime = performance.now();
    // Draw immediately on mount so Hero is never empty
    draw(lastTime);
    dirtyRef.current = false;

    const loop = (now: number) => {
      loopRAFRef.current = requestAnimationFrame(loop);

      if (document.hidden || pausedRef.current || scrollingRef.current) {
        lastTime = now;
        return;
      }

      const dtMs = Math.min(now - lastTime, 50);
      lastTime = now;
      const dtSec = dtMs * 0.001;

      if (autoAnimate && !userActiveRef.current && entranceCompleteRef.current) {
        const pos = simPosRef.current;
        const tgt = simTargetRef.current;
        const step = 1 - Math.pow(1 - 0.02, dtMs / 16.667);
        pos.x += (tgt.x - pos.x) * step;
        pos.y += (tgt.y - pos.y) * step;
        setTargetsAt(pos.y, pos.x);
        if (Math.hypot(pos.x - tgt.x, pos.y - tgt.y) < 0.1) {
          simTargetRef.current = {
            x: Math.random() * gridSize,
            y: Math.random() * gridSize,
          };
        }
      }

      const enterAlpha = 1 - Math.exp(-enterRate * dtSec);
      const leaveAlpha = 1 - Math.exp(-leaveRate * dtSec);
      const cubes = cubesRef.current;
      let anyChanged = dirtyRef.current;

      for (let i = 0; i < cubes.length; i++) {
        const cube = cubes[i];
        const dx = cube.tgtX - cube.curX;
        const dy = cube.tgtY - cube.curY;

        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
          if (cube.curX !== cube.tgtX || cube.curY !== cube.tgtY) {
            cube.curX = cube.tgtX;
            cube.curY = cube.tgtY;
            anyChanged = true;
          }
        } else {
          const alpha =
            cube.tgtX !== 0 || cube.tgtY !== 0 ? enterAlpha : leaveAlpha;
          cube.curX += dx * alpha;
          cube.curY += dy * alpha;
          anyChanged = true;
        }

        if (cube.rippleStart >= 0) {
          anyChanged = true;
        }
      }

      if (anyChanged) {
        draw(now);
        dirtyRef.current = false;
      }
    };

    const handleScroll = () => {
      scrollingRef.current = true;
      if (scrollResumeTimerRef.current) {
        clearTimeout(scrollResumeTimerRef.current);
      }
      scrollResumeTimerRef.current = setTimeout(() => {
        scrollingRef.current = false;
      }, 150);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    loopRAFRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (scrollResumeTimerRef.current) {
        clearTimeout(scrollResumeTimerRef.current);
        scrollResumeTimerRef.current = null;
      }
      scrollingRef.current = false;
      if (loopRAFRef.current != null) {
        cancelAnimationFrame(loopRAFRef.current);
        loopRAFRef.current = null;
      }
    };
  }, [
    paused,
    autoAnimate,
    gridSize,
    cubeSize,
    colGapPx,
    rowGapPx,
    enterDur,
    leaveDur,
    borderStyle,
    faceColor,
    rippleColor,
    setTargetsAt,
  ]);

  // Pointer & passive touch listeners
  useEffect(() => {
    const el: HTMLElement | null = eventTargetRef.current;
    if (!el) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (pausedRef.current) return;
      userActiveRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      const rect = el.getBoundingClientRect();
      const colCenter = ((e.clientX - rect.left) / rect.width) * gridSize;
      const rowCenter = ((e.clientY - rect.top) / rect.height) * gridSize;
      setTargetsAt(rowCenter, colCenter);
      idleTimerRef.current = setTimeout(() => {
        userActiveRef.current = false;
      }, 3000);
    };

    const handleTouchStart = () => {
      userActiveRef.current = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (pausedRef.current || e.touches.length === 0) return;
      userActiveRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      const rect = el.getBoundingClientRect();
      const touch = e.touches[0];
      const colCenter = ((touch.clientX - rect.left) / rect.width) * gridSize;
      const rowCenter = ((touch.clientY - rect.top) / rect.height) * gridSize;
      setTargetsAt(rowCenter, colCenter);
      idleTimerRef.current = setTimeout(() => {
        userActiveRef.current = false;
      }, 3000);
    };

    el.addEventListener("pointermove", handlePointerMove, { passive: true });
    el.addEventListener("pointerleave", resetAll, { passive: true });
    el.addEventListener("click", onClick);
    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: true });
    el.addEventListener("touchend", resetAll, { passive: true });

    return () => {
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerleave", resetAll);
      el.removeEventListener("click", onClick);
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", resetAll);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [gridSize, setTargetsAt, resetAll, onClick, eventTargetRef]);

  // Entrance ripple on mount
  useEffect(() => {
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;

    const startTimer = setTimeout(() => {
      const cubes = cubesRef.current;
      for (let i = 0; i < cubes.length; i++) {
        cubes[i].curX = 0;
        cubes[i].curY = 0;
        cubes[i].tgtX = 0;
        cubes[i].tgtY = 0;
      }

      userActiveRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

      const totalMs = triggerRipple(gridSize / 2, gridSize / 2);
      resumeTimer = setTimeout(() => {
        userActiveRef.current = false;
        entranceCompleteRef.current = true;
      }, totalMs + 200);
    }, 150);

    return () => {
      clearTimeout(startTimer);
      if (resumeTimer) clearTimeout(resumeTimer);
    };
  }, [gridSize, triggerRipple]);

  return (
    <div
      className={`default-animation ${className}`.trim()}
      style={
        cubeSize
          ? {
              width: `${gridSize * cubeSize}px`,
              height: `${gridSize * cubeSize}px`,
            }
          : undefined
      }
    >
      <canvas ref={canvasRef} className="default-animation--canvas" />
    </div>
  );
};

export default Cubes;
