"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AmbientBackground } from "./ambient-background";

/**
 * Warp-drive lens: a refractive bubble that follows the cursor over the hero
 * background and softly reveals a hidden layer (ambient glow + minified code).
 *
 * The canvas is transparent when idle, so the hero keeps its current flat look;
 * the bubble only exists while the pointer is inside. Pointer-fine + hover
 * devices with WebGL2 and no reduced-motion preference get the effect, everyone
 * else keeps the static backdrop.
 *
 * ponytail: refracts the procedural background layer only, not the live DOM.
 * Upgrade path is a DOM->texture pass if the content itself must bend.
 */

// Hardcoded minified bundle-ish source. Drawn once to a tiling texture.
const MINIFIED = [
  'function qs(e,t){return(t||document).querySelector(e)}var W=window,D=document,__v=2;',
  'const map=r=>null==r?r:Array.isArray(r)?r.map(map):"object"==typeof r&&r.constructor===Object?Object.fromEntries(Object.entries(r).map(([k,v])=>[k,map(v)])):r;',
  'export default function App({data,onChange:i,render:p}){const[a,s]=R.useState(()=>map(data));R.useEffect(()=>{i&&i(a)},[a,i]);return p?p(a,s):null}',
  'let k=0,l=0,c=0;for(;k<16;k++){l+=k*k;c^=l>>>3}const clamp=(v,mi,ma)=>Math.min(ma,Math.max(mi,v));',
  'async function load(u,o={}){const r=await fetch(u,{headers:{"content-type":"application/json",...o.headers}});if(!r.ok)throw Error(r.status);return r.json()}',
  'const memo=new Map;function key(...x){return x.length+"|"+x.join("\\u0001")}function once(f){let d,w;return(...a)=>d?w:(d=!0,w=f(...a))}',
  'var S=("undefined"!=typeof window?window:globalThis).__R||{hooks:{},ids:0,flush(){this.hooks={},this.ids=0}};S.ids++||(S.ids=1);',
  'const T=Object.freeze({EPS:1e-6,MAX:2147483647,MIN:-2147483648,PI:3.141592653589793,TAU:6.283185307179586});',
  'const d=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;function lerp(a,b,t){return a+(b-a)*t}export{clamp,lerp,d,load,once,key,memo,T};',
  'const q=(s,n=0)=>s.length>n?s.slice(0,n)+"…":s;function fmt(n){return n<1e3?n+"":n<1e6?(n/1e3).toFixed(1)+"k":(n/1e6).toFixed(1)+"m"}',
  'addEventListener("resize",()=>{const r=c.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);c.width=r.width*dpr|0;c.height=r.height*dpr|0},{passive:!0});',
  'export const cx=(...a)=>a.filter(Boolean).join(" ");export function raf(fn){let id,t=performance.now();const loop=n=>{fn(n-t);t=n;id=requestAnimationFrame(loop)};id=requestAnimationFrame(loop);return()=>cancelAnimationFrame(id)}',
  'const iso=(x,y,z)=>({x:(x-z)*.866,y:(x+z)*.5-y,s:1/(1+z*.06)});function ease(t){return t<.5?2*t*t:1-((-2*t+2)**2)/2}',
  'const store=new WeakMap;function memoize(f){return(...a)=>{const k=key(...a);if(store.has(k))return store.get(k);const v=f(...a);store.set(k,v);return v}}',
];

const TILE = 512; // code texture size in px == one repeat in CSS px

const VERT = `attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}`;

const FRAG = `
precision highp float;

uniform float uDpr;
uniform vec2  uPtr;
uniform vec2  uVel;
uniform vec2  uCenter;
uniform float uRadius;
uniform float uStretch;
uniform float uRipple;
uniform float uReveal;
uniform float uTime;
uniform vec3  uAmb1;
uniform vec3  uAmb2;
uniform vec3  uFg;

float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}

float blob(vec2 q,vec2 c,float rad){return 1.0-smoothstep(0.0,rad,length(q-c));}

float stars(vec2 q){
  float acc=0.0;
  for(int i=0;i<2;i++){
    vec2 g=q/150.0+float(i)*41.7;
    vec2 id=floor(g);
    vec2 f=fract(g)-0.5;
    float h=hash21(id+float(i)*13.0);
    if(h>0.84){
      vec2 j=(vec2(hash21(id+1.0),hash21(id+2.0))-0.5)*0.6;
      float d=length(f-j);
      acc+=(1.0-smoothstep(0.0,0.05,d))*(h-0.84)/0.16;
    }
  }
  return acc;
}

vec3 scene(vec2 q,out float sa){
  vec2 c1=uCenter+vec2(sin(uTime*0.23),cos(uTime*0.19))*90.0;
  vec2 c2=uCenter+vec2(cos(uTime*0.17),sin(uTime*0.21))*110.0;
  float b1=pow(blob(q,c1,1200.0),1.5);
  float b2=pow(blob(q,c2,1050.0),1.5);
  float a=clamp(b1*1.1+b2*1.0,0.0,1.0);
  vec3 col=(uAmb1*b1+uAmb2*b2)*1.0;
  float st=stars(q);
  col+=uFg*st;
  a=max(a,st*0.8);
  sa=a;
  return col;
}

void main(){
  vec2 p=gl_FragCoord.xy/uDpr;
  vec2 rel=p-uPtr;

  float sp=length(uVel);
  vec2 dir=sp>40.0?uVel/sp:vec2(1.0,0.0);
  vec2 nrm=vec2(-dir.y,dir.x);

  float along=dot(rel,dir);
  float across=dot(rel,nrm);
  float ax=1.0+uStretch*0.45;
  float rr=length(vec2(along/ax,across));
  float R=max(uRadius,1.0);
  float rn=rr/R;

  float bubble=1.0-smoothstep(0.92,1.18,rn);
  if(bubble<=0.002){gl_FragColor=vec4(0.0);return;}

  float wall=exp(-pow((rn-0.86)/0.20,2.0));
  float edge=exp(-pow((rn-1.0)/0.09,2.0));

  // Directional refraction: pinch pixels ahead of the motion, stretch behind.
  vec2 disp=dir*(sign(along)*(0.55*uStretch+0.22)*wall*R*0.10);
  disp+=nrm*(uRipple*R*0.05*sin(rn*16.0+uTime*4.0));
  disp+=dir*(uRipple*R*0.04*sin(rn*12.0-uTime*5.0));

  vec2 q=uPtr+rel*(1.0-0.05*wall)-disp;

  float sa;
  vec3 col=scene(q,sa)*bubble;

  // Refracting rim.
  col+=(uFg*0.5+uAmb1)*edge*0.28;

  col=clamp(col,0.0,1.0);
  // Glass only; the faint code lives in a DOM mask so it also lands on UI.
  float a=bubble*(sa*0.30+wall*0.22+edge*0.46);
  a=clamp(a,0.0,1.0)*uReveal;
  gl_FragColor=vec4(col,a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function buildCodeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, TILE, TILE);
  ctx.fillStyle = "#fff";
  ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.textBaseline = "top";

  // Fill the whole tile so the repeating texture never shows a blank band.
  const lineHeight = 15;
  const advance = ctx.measureText("M").width || 7.5;
  const max = Math.max(20, Math.floor((TILE - 4) / advance));
  const src = MINIFIED.join(" ");
  const rows = Math.ceil(TILE / lineHeight);
  const lines = Array.from({ length: rows }, (_, i) => {
    const start = (i * max) % src.length;
    return Array.from({ length: max }, (_, j) => src[(start + j) % src.length]).join("");
  });
  lines.forEach((line, i) => ctx.fillText(line, 2, 2 + i * lineHeight));

  return canvas;
}

function colorProbe(): (raw: string) => [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.canvas.width = ctx.canvas.height = 1;
  return (raw) => {
    ctx.clearRect(0, 0, 1, 1);
    const next = raw.trim();
    if (next) ctx.fillStyle = next;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
}

type Rgb = [number, number, number];

function WarpCanvas({ viewportRef }: { viewportRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = viewportRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    }) as WebGL2RenderingContext | null;
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
      dpr: u("uDpr"),
      ptr: u("uPtr"),
      vel: u("uVel"),
      center: u("uCenter"),
      radius: u("uRadius"),
      stretch: u("uStretch"),
      ripple: u("uRipple"),
      reveal: u("uReveal"),
      time: u("uTime"),
      amb1: u("uAmb1"),
      amb2: u("uAmb2"),
      fg: u("uFg"),
    };

    // Faint code layer as a repeating alpha mask, painted in the theme colour.
    const codeUrl = buildCodeCanvas().toDataURL();
    const codeEl = codeRef.current;
    if (codeEl) {
      const mask = `url("${codeUrl}")`;
      codeEl.style.setProperty("mask-image", mask);
      codeEl.style.setProperty("-webkit-mask-image", mask);
      codeEl.style.setProperty("mask-size", `${TILE}px ${TILE}px`);
      codeEl.style.setProperty("-webkit-mask-size", `${TILE}px ${TILE}px`);
    }

    const probe = colorProbe();
    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const get = (token: string): Rgb => probe(cs.getPropertyValue(token));
      return { amb1: get("--color-ambient-1"), amb2: get("--color-ambient-2"), fg: get("--color-foreground") };
    };
    let colors = readColors();
    let tick = 0;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // --- bubble state -------------------------------------------------------
    let ptrX = w / 2;
    let ptrY = h / 2;
    let velX = 0;
    let velY = 0;
    let targetX = ptrX;
    let targetY = ptrY;
    let radius = 0;
    let radiusVel = 0;
    let stretch = 0;
    let rippleAmp = 0;
    let ripplePhase = 0;
    let reveal = 0;
    let inside = false;
    let lastDraw = -1;

    const onMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      targetX = event.clientX - rect.left;
      targetY = h - (event.clientY - rect.top); // GL origin is bottom-left
      inside = true;
    };
    const onLeave = () => {
      inside = false;
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerenter", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let prev = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      // Pick up theme changes (and the theme transition) without hot-looping
      // getComputedStyle every frame.
      if (tick++ % 24 === 0) colors = readColors();

      // Smooth the pointer, then derive velocity from the smoothed motion.
      const ease = 1 - Math.exp(-dt * 18);
      const px = ptrX;
      const py = ptrY;
      ptrX += (targetX - ptrX) * ease;
      ptrY += (targetY - ptrY) * ease;
      if (dt > 0) {
        velX += ((ptrX - px) / dt - velX) * (1 - Math.exp(-dt * 12));
        velY += ((ptrY - py) / dt - velY) * (1 - Math.exp(-dt * 12));
      }

      const speed = Math.hypot(velX, velY);
      const base = Math.min(Math.max(Math.min(w, h) * 0.17, 110), 250);
      const targetRadius = inside ? base : 0;
      radiusVel += (targetRadius - radius) * 120 * dt - radiusVel * 16 * dt;
      radius += radiusVel * dt;
      if (radius < 0) {
        radius = 0;
        radiusVel = 0;
      }

      const norm = Math.min(speed / 1800, 1);
      stretch += (norm * 0.9 - stretch) * (1 - Math.exp(-dt * 6));

      // Ripple: fed by motion, rings on for a beat after the cursor stops.
      rippleAmp += (norm * 0.5 - rippleAmp) * dt * 3;
      rippleAmp *= Math.exp(-dt * 1.6);
      ripplePhase += dt * 7;
      const ripple = rippleAmp * Math.sin(ripplePhase);

      const targetReveal = inside && radius > 2 ? 1 : 0;
      reveal += (targetReveal - reveal) * (1 - Math.exp(-dt * (inside ? 9 : 7)));

      // The code layer sits above the floating cards so their faces catch it,
      // but it is masked to the bubble area, so only what the lens covers glows.
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.style.setProperty("--wx", `${ptrX}px`);
        overlay.style.setProperty("--wy", `${h - ptrY}px`);
        overlay.style.setProperty("--wr", `${radius}px`);
        overlay.style.opacity = String(reveal * 0.5);
      }

      // Nothing to paint once the bubble has fully closed.
      if (reveal < 0.004 && radius < 0.5) {
        if (lastDraw !== -1) {
          gl.clear(gl.COLOR_BUFFER_BIT);
          lastDraw = -1;
        }
        return;
      }

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.dpr, dpr);
      gl.uniform2f(U.ptr, ptrX, ptrY);
      gl.uniform2f(U.vel, velX, velY);
      gl.uniform2f(U.center, w / 2, h / 2);
      gl.uniform1f(U.radius, radius);
      gl.uniform1f(U.stretch, stretch);
      gl.uniform1f(U.ripple, ripple);
      gl.uniform1f(U.reveal, reveal);
      gl.uniform1f(U.time, now / 1000);
      gl.uniform3fv(U.amb1, colors.amb1);
      gl.uniform3fv(U.amb2, colors.amb2);
      gl.uniform3fv(U.fg, colors.fg);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastDraw = now;
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerenter", onMove);
      host.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [viewportRef]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      />
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          opacity: 0,
          maskImage:
            "radial-gradient(circle var(--wr, 0px) at var(--wx, 50%) var(--wy, 50%), rgba(0,0,0,1) 0 56%, rgba(0,0,0,0.6) 80%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "radial-gradient(circle var(--wr, 0px) at var(--wx, 50%) var(--wy, 50%), rgba(0,0,0,1) 0 56%, rgba(0,0,0,0.6) 80%, rgba(0,0,0,0) 100%)",
        }}
      >
        <div ref={codeRef} className="absolute inset-0 bg-[var(--color-foreground)]" />
      </div>
    </>
  );
}

export function WarpLens({ viewportRef }: { viewportRef: RefObject<HTMLElement | null> }) {
  const [mode, setMode] = useState<"detect" | "canvas" | "fallback">("detect");

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const webgl = !!document.createElement("canvas").getContext("webgl2");
    setMode(fine && !reduced && webgl ? "canvas" : "fallback");
  }, []);

  return mode === "canvas" ? (
    <WarpCanvas viewportRef={viewportRef} />
  ) : (
    <AmbientBackground />
  );
}
