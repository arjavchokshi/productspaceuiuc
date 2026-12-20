"use client";

import { useEffect, useRef } from "react";
import { Renderer, Program, Mesh, Color, Triangle } from "ogl";

const vertexShader = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = `
precision highp float;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uResolution;
uniform vec2 uMouse;
uniform float uAmplitude;
uniform float uSpeed;
varying vec2 vUv;

void main() {
  float mr = min(uResolution.x, uResolution.y);
  vec2 uv = (vUv.xy * 2.0 - 1.0) * uResolution.xy / mr;
  uv += (uMouse - vec2(0.5)) * uAmplitude;
  float d = -uTime * 0.5 * uSpeed;
  float a = 0.0;
  for (float i = 0.0; i < 8.0; ++i) {
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }
  d += uTime * 0.5 * uSpeed;
  vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
  col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5) * uColor;
  gl_FragColor = vec4(col, 1.0);
}
`;

// Smooth trigonometric color wave is visually identical at 512px while using
// ~10-30x fewer fragment shader pixels than a full-width HiDPI square buffer.
const MAX_CANVAS_SIZE = 512;

export default function Iridescence({
  color = [0.5, 0.6, 0.8],
  speed = 1.0,
  hoverSpeed,
  amplitude = 0.1,
  mouseReact = true,
  className = "",
}: {
  color?: number[];
  speed?: number;
  hoverSpeed?: number;
  amplitude?: number;
  mouseReact?: boolean;
  className?: string;
}) {
  const ctnRef = useRef<HTMLDivElement>(null);
  const mousePos = useRef({ x: 0.5, y: 0.5 });
  const r = color[0] ?? 0.5;
  const g = color[1] ?? 0.6;
  const b = color[2] ?? 0.8;

  useEffect(() => {
    if (!ctnRef.current) return;
    const ctn = ctnRef.current;
    const renderer = new Renderer({ dpr: 1 });
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 1);

    let program: InstanceType<typeof Program>;

    function resize() {
      const rawSize = Math.max(ctn.offsetWidth, ctn.offsetHeight, 1);
      const size = Math.min(rawSize, MAX_CANVAS_SIZE);
      renderer.setSize(size, size);
      gl.canvas.style.width = "100%";
      gl.canvas.style.height = "100%";
      if (program) {
        program.uniforms.uResolution.value = new Color(size, size, 1);
      }
    }
    window.addEventListener("resize", resize, false);
    resize();

    const geometry = new Triangle(gl);
    program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new Color(r, g, b) },
        uResolution: {
          value: new Color(
            gl.canvas.width,
            gl.canvas.height,
            gl.canvas.width / gl.canvas.height
          ),
        },
        uMouse: {
          value: new Float32Array([mousePos.current.x, mousePos.current.y]),
        },
        uAmplitude: { value: amplitude },
        uSpeed: { value: speed },
      },
    });

    const mesh = new Mesh(gl, { geometry, program });
    ctn.appendChild(gl.canvas);

    // Render one initial frame so it's never blank before entering view
    renderer.render({ scene: mesh });

    let animateId: number | null = null;
    let isVisible = false;

    function startLoop() {
      if (animateId !== null || !isVisible || document.hidden) return;
      animateId = requestAnimationFrame(update);
    }

    function stopLoop() {
      if (animateId !== null) {
        cancelAnimationFrame(animateId);
        animateId = null;
      }
    }

    function update(t: number) {
      if (!isVisible || document.hidden) {
        animateId = null;
        return;
      }
      program.uniforms.uTime.value = t * 0.001;
      renderer.render({ scene: mesh });
      animateId = requestAnimationFrame(update);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(ctn);

    function handleVisibilityChange() {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    function handleMouseMove(e: MouseEvent) {
      if (!isVisible) return;
      const rect = ctn.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      mousePos.current = { x, y };
      program.uniforms.uMouse.value[0] = x;
      program.uniforms.uMouse.value[1] = y;
    }
    if (mouseReact) {
      ctn.addEventListener("mousemove", handleMouseMove, { passive: true });
    }

    function handleMouseEnter() {
      if (hoverSpeed !== undefined) {
        program.uniforms.uSpeed.value = hoverSpeed;
      }
    }
    function handleMouseLeave() {
      program.uniforms.uSpeed.value = speed;
    }
    if (hoverSpeed !== undefined) {
      ctn.addEventListener("mouseenter", handleMouseEnter);
      ctn.addEventListener("mouseleave", handleMouseLeave);
    }

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", resize);
      if (mouseReact) {
        ctn.removeEventListener("mousemove", handleMouseMove);
      }
      if (hoverSpeed !== undefined) {
        ctn.removeEventListener("mouseenter", handleMouseEnter);
        ctn.removeEventListener("mouseleave", handleMouseLeave);
      }
      if (gl.canvas.parentNode === ctn) {
        ctn.removeChild(gl.canvas);
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [r, g, b, speed, hoverSpeed, amplitude, mouseReact]);

  return <div ref={ctnRef} className={`w-full h-full ${className}`} />;
}
