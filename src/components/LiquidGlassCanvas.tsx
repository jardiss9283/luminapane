// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bus } from "../engine/EventBus";
import { getTheme, hexToRgb01, tintById } from "../engine/ThemeEngine";

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

/**
 * Clear glass: a rounded-rectangle signed distance field drives a bent-light rim,
 * a prism fringe, a top highlight and a specular spot that follows the pointer.
 * The window itself is transparent, so the desktop shows through the tint.
 */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uRadius;
uniform vec2 uPointer;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform float uOpacity;
out vec4 outColor;

float sdRoundRect(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - hs + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = gl_FragCoord.xy - 0.5 * uRes;
  vec2 hs = 0.5 * uRes;
  float r = min(uRadius, min(hs.x, hs.y));
  float d = sdRoundRect(p, hs, r);
  float mask = 1.0 - smoothstep(-1.0, 0.5, d);
  if (mask <= 0.0) { outColor = vec4(0.0); return; }

  float bevel = min(22.0, 0.6 * min(hs.x, hs.y));
  float edge = clamp(1.0 + d / bevel, 0.0, 1.0);
  vec2 g = vec2(
    sdRoundRect(p + vec2(1.0, 0.0), hs, r) - sdRoundRect(p - vec2(1.0, 0.0), hs, r),
    sdRoundRect(p + vec2(0.0, 1.0), hs, r) - sdRoundRect(p - vec2(0.0, 1.0), hs, r));
  vec2 n2 = g / max(length(g), 1e-4);

  vec2 uv = p / uRes + 0.5;
  vec2 buv = uv - n2 * pow(edge, 2.5) * 0.18;
  float wave = 0.5 + 0.5 * sin(buv.x * 5.0 + uTime * 0.3 + sin(buv.y * 3.0));
  vec3 col = mix(uBase, uAccent, 0.16 + 0.2 * wave * (1.2 - uv.y));
  vec3 prism = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + buv.x * 9.0);
  col = mix(col, prism, pow(edge, 3.0) * 0.14);

  vec2 toLight = uPointer - p;
  vec2 ld = toLight / max(length(toLight), 1.0);
  vec3 N = normalize(vec3(n2 * edge, 1.0 - 0.6 * edge));
  vec3 L = normalize(vec3(ld * 0.6 + vec2(0.0, 0.5), 0.7));
  float spec = pow(max(dot(N, L), 0.0), 18.0) * (0.25 + 0.75 * edge);
  float rim = pow(edge, 4.0);
  float topline = smoothstep(-2.5, 0.0, d) * smoothstep(0.0, 0.7, n2.y);

  float a = clamp(uOpacity + rim * 0.3 + spec * 0.4 + topline * 0.3, 0.0, 1.0);
  col += vec3(spec * 0.8 + rim * 0.3 + topline * 0.5);
  col = min(col, vec3(1.0));
  a *= mask;
  outColor = vec4(col * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface CanvasProps {
  radius: number;
  /** Dialogs raise the tint so text stays readable over bright wallpapers. */
  minOpacity: number;
  onUnavailable: () => void;
}

export function LiquidGlassCanvas({ radius, minOpacity, onUnavailable }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;
  const minOpacityRef = useRef(minOpacity);
  minOpacityRef.current = minOpacity;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
      onUnavailable();
      return;
    }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      onUnavailable();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      onUnavailable();
      return;
    }
    gl.useProgram(program);

    // One oversized triangle covers the whole canvas.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uni = (name: string) => gl.getUniformLocation(program, name);
    const uRes = uni("uRes");
    const uRadius = uni("uRadius");
    const uPointer = uni("uPointer");
    const uTime = uni("uTime");
    const uBase = uni("uBase");
    const uAccent = uni("uAccent");
    const uOpacity = uni("uOpacity");

    const state = {
      w: 1,
      h: 1,
      dpr: 1,
      px: 0,
      py: 0,
      hasPointer: false,
      dirty: true,
      last: 0,
      raf: 0,
      start: performance.now(),
      theme: getTheme(),
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const resize = () => {
      const rect = host.getBoundingClientRect();
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.w = Math.max(1, rect.width);
      state.h = Math.max(1, rect.height);
      canvas.width = Math.max(1, Math.round(state.w * state.dpr));
      canvas.height = Math.max(1, Math.round(state.h * state.dpr));
      state.dirty = true;
    };

    const draw = (now: number) => {
      state.dirty = false;
      const t = (now - state.start) / 1000;
      const W = canvas.width;
      const H = canvas.height;
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, W, H);
      gl.uniform1f(uRadius, radiusRef.current * state.dpr);
      // Light position in centered, y-up device pixels.
      let lx: number;
      let ly: number;
      if (state.hasPointer) {
        lx = (state.px - state.w / 2) * state.dpr;
        ly = (state.h / 2 - state.py) * state.dpr;
      } else {
        lx = Math.sin(t * 0.4) * W * 0.35;
        ly = H * 0.6;
      }
      gl.uniform2f(uPointer, lx, ly);
      gl.uniform1f(uTime, t);
      const preset = tintById(state.theme.tint);
      gl.uniform3f(uBase, preset.base[0], preset.base[1], preset.base[2]);
      const [ar, ag, ab] = hexToRgb01(preset.accent);
      gl.uniform3f(uAccent, ar, ag, ab);
      gl.uniform1f(uOpacity, Math.max(state.theme.glassOpacity, minOpacityRef.current));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // About 20 fps while animating; one draw per change when motion is reduced.
    const frame = (now: number) => {
      state.raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const animate = !reduced.matches;
      if (animate && now - state.last < 50) return;
      if (!animate && !state.dirty) return;
      state.last = now;
      draw(now);
    };

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      state.px = e.clientX - rect.left;
      state.py = e.clientY - rect.top;
      state.hasPointer = true;
      state.dirty = true;
    };
    const onLeave = () => {
      state.hasPointer = false;
      state.dirty = true;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(state.raf);
      onUnavailable();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("webglcontextlost", onLost);
    const offTheme = bus.on("theme:changed", (theme) => {
      state.theme = theme;
      state.dirty = true;
    });
    state.raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(state.raf);
      observer.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      offTheme();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [onUnavailable]);

  return <canvas ref={canvasRef} aria-hidden="true" />;
}

interface PanelProps {
  radius?: number;
  minOpacity?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A glass surface. Falls back to a CSS gradient when WebGL 2 is not available. */
export function GlassPanel({ radius = 32, minOpacity = 0, className = "", style, children }: PanelProps) {
  const [fallback, setFallback] = useState(false);
  const [markUnavailable] = useState(() => () => setFallback(true));
  return (
    <div
      className={`glass ${fallback ? "glass-fallback" : ""} ${className}`.trim()}
      style={{ borderRadius: radius, ...style }}
    >
      {!fallback && <LiquidGlassCanvas radius={radius} minOpacity={minOpacity} onUnavailable={markUnavailable} />}
      {children}
    </div>
  );
}
