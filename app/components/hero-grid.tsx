"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type GridData = {
  cols: number;
  rows: number;
  spacing: number;
  offsetX: number;
  offsetY: number;
  xs: Float32Array;
  ys: Float32Array;
  width: number;
  height: number;
  dpr: number;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * Interactive "box net" hero background.
 *
 * A gold wireframe mesh (lines + vertex dots + softly lit cells) covers the
 * hero. On its own it gently breathes and a soft highlight drifts across the
 * net. When the pointer hovers, the highlight follows the cursor and the mesh
 * vertices around it are pushed outward, so the boxes under the cursor visibly
 * stretch like a magnifying net. Drawn on a canvas driven by GSAP's ticker;
 * pointer smoothing uses gsap.quickTo.
 *
 * `prefers-reduced-motion`: one static mesh frame, no ticker, no hover warp.
 */
export function HeroGrid() {
  const scopeRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const wrapper = scopeRef.current;
      const canvas = canvasRef.current;
      if (!wrapper || !canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      let grid: GridData = {
        cols: 0,
        rows: 0,
        spacing: 64,
        offsetX: 0,
        offsetY: 0,
        xs: new Float32Array(0),
        ys: new Float32Array(0),
        width: 1,
        height: 1,
        dpr: 1,
      };

      // Smoothed pointer state (local canvas coordinates + 0..1 hover strength)
      const pointer = { x: 0, y: 0, strength: 0 };
      let pointerActive = false;

      const moveX = gsap.quickTo(pointer, "x", {
        duration: 0.55,
        ease: "power3.out",
      });
      const moveY = gsap.quickTo(pointer, "y", {
        duration: 0.55,
        ease: "power3.out",
      });
      const setStrength = gsap.quickTo(pointer, "strength", {
        duration: 0.5,
        ease: "power3.out",
      });

      const draw = (time: number) => {
        const { cols, rows, spacing, offsetX, offsetY, xs, ys, width, height, dpr } =
          grid;
        if (cols === 0 || rows === 0) return;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const strength = reduced ? 0 : pointer.strength;

        // Highlight centre: drifts on its own while idle, follows the cursor
        // when the pointer is over the hero.
        const idleX = width * (0.5 + 0.32 * Math.cos(time * 0.33));
        const idleY = height * (0.5 + 0.24 * Math.sin(time * 0.47 + 1));
        const hx = idleX + (pointer.x - idleX) * Math.min(1, strength);
        const hy = idleY + (pointer.y - idleY) * Math.min(1, strength);
        const highlight = 0.36 + 0.64 * strength;

        const sigma = spacing * 2.35;
        const twoSigmaSq = 2 * sigma * sigma;
        const cellSigmaSq = 2 * (sigma * 1.35) * (sigma * 1.35);
        const waveAmp = spacing * 0.045;

        // 1. Warp every lattice vertex (idle wave + pointer stretch).
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            let x = offsetX + c * spacing;
            let y = offsetY + r * spacing;

            if (!reduced) {
              x += Math.sin(time * 0.7 + c * 0.55 + r * 0.42) * waveAmp;
              y += Math.cos(time * 0.6 + c * 0.48 - r * 0.52) * waveAmp;

              if (strength > 0.001) {
                const dx = x - pointer.x;
                const dy = y - pointer.y;
                const falloff = Math.exp(-(dx * dx + dy * dy) / twoSigmaSq);
                const pull = strength * 0.36 * falloff;
                x += dx * pull;
                y += dy * pull;
              }
            }

            xs[i] = x;
            ys[i] = y;
          }
        }

        // 2. Soft gold glow behind the highlight.
        const glowRadius = sigma * 4.2;
        const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, glowRadius);
        glow.addColorStop(0, `rgba(247, 200, 75, ${0.13 * highlight})`);
        glow.addColorStop(0.5, `rgba(232, 168, 45, ${0.05 * highlight})`);
        glow.addColorStop(1, "rgba(232, 168, 45, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        // 3. Light up the warped cells closest to the highlight.
        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols - 1; c++) {
            const i = r * cols + c;
            const cx = (xs[i] + xs[i + 1] + xs[i + cols] + xs[i + cols + 1]) / 4;
            const cy = (ys[i] + ys[i + 1] + ys[i + cols] + ys[i + cols + 1]) / 4;
            const dx = cx - hx;
            const dy = cy - hy;
            const fall = Math.exp(-(dx * dx + dy * dy) / cellSigmaSq);
            if (fall < 0.02) continue;

            ctx.beginPath();
            ctx.moveTo(xs[i], ys[i]);
            ctx.lineTo(xs[i + 1], ys[i + 1]);
            ctx.lineTo(xs[i + cols + 1], ys[i + cols + 1]);
            ctx.lineTo(xs[i + cols], ys[i + cols]);
            ctx.closePath();
            ctx.fillStyle = `rgba(247, 200, 75, ${0.1 * fall * highlight})`;
            ctx.fill();
          }
        }

        // 4. The wireframe lines, brighter near the highlight.
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const base = r * cols;
          ctx.moveTo(xs[base], ys[base]);
          for (let c = 1; c < cols; c++) ctx.lineTo(xs[base + c], ys[base + c]);
        }
        for (let c = 0; c < cols; c++) {
          ctx.moveTo(xs[c], ys[c]);
          for (let r = 1; r < rows; r++) {
            ctx.lineTo(xs[r * cols + c], ys[r * cols + c]);
          }
        }

        const lineGradient = ctx.createRadialGradient(hx, hy, 0, hx, hy, sigma * 4.6);
        lineGradient.addColorStop(
          0,
          `rgba(255, 238, 180, ${0.25 + 0.65 * highlight})`,
        );
        lineGradient.addColorStop(
          0.3,
          `rgba(247, 200, 75, ${0.16 + 0.36 * highlight})`,
        );
        lineGradient.addColorStop(1, "rgba(247, 200, 75, 0.14)");
        ctx.lineWidth = 1;
        ctx.strokeStyle = lineGradient;
        ctx.stroke();

        // 5. Vertex dots — the "net" knots — slightly larger near the light.
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            const dx = xs[i] - hx;
            const dy = ys[i] - hy;
            const fall = Math.exp(-(dx * dx + dy * dy) / twoSigmaSq);
            const glint = fall * highlight;
            ctx.beginPath();
            ctx.arc(xs[i], ys[i], 1.05 + 1.15 * glint, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 232, 160, ${0.26 + 0.62 * glint})`;
            ctx.fill();
          }
        }
      };

      const render = () => draw(gsap.ticker.time);

      const setup = () => {
        const rect = wrapper.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        const spacing = Math.round(clamp(width / 21, 44, 76));
        const cols = Math.ceil(width / spacing) + 2;
        const rows = Math.ceil(height / spacing) + 2;
        const gridW = (cols - 1) * spacing;
        const gridH = (rows - 1) * spacing;

        grid = {
          cols,
          rows,
          spacing,
          offsetX: (width - gridW) / 2,
          offsetY: (height - gridH) / 2,
          xs: new Float32Array(cols * rows),
          ys: new Float32Array(cols * rows),
          width,
          height,
          dpr,
        };

        if (!pointerActive) {
          pointer.x = width / 2;
          pointer.y = height / 2;
        }

        draw(gsap.ticker.time);
      };

      const handlePointerMove = (event: PointerEvent) => {
        if (reduced || event.pointerType === "touch") return;

        const rect = wrapper.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const inside =
          x >= -28 &&
          x <= rect.width + 28 &&
          y >= -28 &&
          y <= rect.height + 28;

        if (inside) {
          pointerActive = true;
          moveX(x);
          moveY(y);
          setStrength(1);
        } else if (pointerActive) {
          pointerActive = false;
          setStrength(0);
        }
      };

      const handlePointerOut = () => {
        if (!pointerActive) return;
        pointerActive = false;
        setStrength(0);
      };

      const resizeObserver = new ResizeObserver(setup);
      resizeObserver.observe(wrapper);
      setup();

      if (!reduced) {
        gsap.set(canvas, { opacity: 0 });
        gsap.to(canvas, {
          opacity: 1,
          duration: 1.4,
          ease: "power2.out",
        });
        gsap.ticker.add(render);
        window.addEventListener("pointermove", handlePointerMove, {
          passive: true,
        });
        window.addEventListener("blur", handlePointerOut);
      }

      return () => {
        gsap.ticker.remove(render);
        resizeObserver.disconnect();
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("blur", handlePointerOut);
        gsap.killTweensOf([pointer, canvas]);
      };
    },
    { scope: scopeRef },
  );

  return (
    <div
      ref={scopeRef}
      aria-hidden="true"
      data-hero-grid
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Static warm halo so the hero stays rich even without motion */}
      <div className="absolute inset-0 bg-[radial-gradient(58%_62%_at_50%_46%,rgba(232,168,45,0.16)_0%,rgba(232,168,45,0.05)_45%,transparent_75%)]" />
      <canvas
        ref={canvasRef}
        data-hero-grid-canvas
        className="absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_78%_95%_at_50%_48%,#000_40%,transparent_100%)]"
      />
    </div>
  );
}
