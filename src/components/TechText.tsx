"use client";

import React, { useEffect, useRef, useCallback } from "react";

export interface TechTextProps {
  text: string;
  fontWeight?: number | string;
  fontSize?: number;
  reveal?: "letter" | "area" | "off";
  dashLength?: number;
  dashGap?: number;
  specks?: number;
  fontFamily?: string;
  color?: string;
  accentColor?: string;
  letterSpacing?: number;
  reach?: number;
  softness?: number;
  strokeWidth?: number;
  speed?: number;
  lineStyle?: "dashed" | "solid";
  selection?: boolean;
  labels?: boolean;
  draggable?: boolean;
  sweep?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
}

interface LetterInfo {
  char: string;
  x: number;
  width: number;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  isDragging: boolean;
}

interface Speck {
  x: number;
  y: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
}

export default function TechText({
  text,
  fontWeight = 700,
  fontSize = 52,
  reveal = "letter",
  dashLength = 4,
  dashGap = 2,
  specks = 12,
  fontFamily = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  color = "#ffffff",
  accentColor = "#ffffff",
  letterSpacing = 0,
  reach = 160,
  strokeWidth = 1.5,
  speed = 1,
  lineStyle = "dashed",
  selection = true,
  labels = false,
  draggable = true,
  sweep = true,
  align = "left",
  className = "",
}: TechTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isHoveredRef = useRef(false);
  const isVisibleRef = useRef(true);

  // Pointer & interaction state
  const pointerPos = useRef({ x: -9999, y: -9999 });
  const sweepPos = useRef({ x: 0, dir: 1 });
  const draggedLetterIndex = useRef<number | null>(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const lettersRef = useRef<LetterInfo[]>([]);
  const specksRef = useRef<Speck[]>([]);
  const animFrameId = useRef<number | null>(null);
  const selectedLetterIndex = useRef<number | null>(null);
  const dimensionsRef = useRef({ width: 0, height: 0, dpr: 1, fontSize });

  const getActiveFont = useCallback(
    (size: number) => {
      return `${fontWeight} ${size}px ${
        fontFamily && fontFamily.trim() !== "" ? fontFamily : "system-ui, sans-serif"
      }`;
    },
    [fontWeight, fontFamily]
  );

  // Measure and layout characters on the canvas baseline
  const measureLetters = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, currentFontSize: number) => {
      ctx.font = getActiveFont(currentFontSize);
      ctx.textBaseline = "middle";

      const chars = text.split("");
      let totalWidth = 0;
      const widths: number[] = [];

      chars.forEach((c) => {
        const measured = ctx.measureText(c).width;
        // fallback minimum width for spaces
        const w = (c === " " ? currentFontSize * 0.35 : measured) + currentFontSize * letterSpacing;
        widths.push(w);
        totalWidth += w;
      });

      let curX = 0;
      if (align === "center") {
        curX = Math.max(0, (width - totalWidth) / 2);
      } else if (align === "right") {
        curX = Math.max(0, width - totalWidth);
      }

      const letters: LetterInfo[] = chars.map((c, i) => {
        const item: LetterInfo = {
          char: c,
          x: curX,
          width: widths[i],
          offsetX: 0,
          offsetY: 0,
          vx: 0,
          vy: 0,
          isDragging: false,
        };
        curX += widths[i];
        return item;
      });

      lettersRef.current = letters;
    },
    [text, letterSpacing, align, getActiveFont]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const updateSize = () => {
      if (!canvas || !containerRef.current) return;
      const containerW = containerRef.current.clientWidth || 300;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Responsive font scale: scale down gently if container is narrower than text
      const responsiveFontSize = Math.min(
        fontSize,
        Math.max(28, Math.floor((containerW / (text.length * 0.65))))
      );

      const height = Math.max(Math.round(responsiveFontSize * 1.4), 60);

      canvas.width = Math.floor(containerW * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${containerW}px`;
      canvas.style.height = `${height}px`;

      dimensionsRef.current = { width: containerW, height, dpr, fontSize: responsiveFontSize };

      measureLetters(ctx, containerW, responsiveFontSize);
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    // Initial sweep position
    sweepPos.current = { x: 0, dir: 1 };

    let lastTime = performance.now();

    const render = (time: number) => {
      if (!isVisibleRef.current) {
        animFrameId.current = null;
        return;
      }

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      const { width, height, dpr } = dimensionsRef.current;
      if (width === 0 || height === 0) {
        animFrameId.current = requestAnimationFrame(render);
        return;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Responsive current font calculation
      const responsiveFontSize = Math.min(
        fontSize,
        Math.max(28, Math.floor((width / (text.length * 0.65))))
      );

      // Handle idle sweep position
      if (sweep && !isHoveredRef.current) {
        sweepPos.current.x += 220 * speed * dt * sweepPos.current.dir;
        if (sweepPos.current.x > width + 100) {
          sweepPos.current.dir = -1;
        } else if (sweepPos.current.x < -100) {
          sweepPos.current.dir = 1;
        }
      }

      const activePointX = isHoveredRef.current ? pointerPos.current.x : sweepPos.current.x;
      const activePointY = isHoveredRef.current ? pointerPos.current.y : height / 2;

      // Physics update for dragged letters
      lettersRef.current.forEach((letter) => {
        if (!letter.isDragging) {
          const springK = 180;
          const damping = 14;
          const ax = -springK * letter.offsetX - damping * letter.vx;
          const ay = -springK * letter.offsetY - damping * letter.vy;
          letter.vx += ax * dt;
          letter.vy += ay * dt;
          letter.offsetX += letter.vx * dt;
          letter.offsetY += letter.vy * dt;
        }

        const charCenterX = letter.x + letter.width / 2 + letter.offsetX;
        const charCenterY = height / 2 + letter.offsetY;
        const dist = Math.hypot(activePointX - charCenterX, activePointY - charCenterY);

        if (specks > 0 && dist < reach && Math.random() < 0.25) {
          specksRef.current.push({
            x: charCenterX + (Math.random() - 0.5) * letter.width * 1.2,
            y: charCenterY + (Math.random() - 0.5) * responsiveFontSize * 0.8,
            size: Math.random() * 2.5 + 1.2,
            alpha: 1,
            decay: Math.random() * 1.5 + 0.8,
            color: accentColor,
          });
        }
      });

      // Update & Draw specks
      for (let i = specksRef.current.length - 1; i >= 0; i--) {
        const s = specksRef.current[i];
        s.alpha -= s.decay * dt;
        if (s.alpha <= 0) {
          specksRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // Draw Letters
      ctx.font = getActiveFont(responsiveFontSize);
      ctx.textBaseline = "middle";

      let closestLetterIdx: number | null = null;
      let closestDist = Infinity;

      lettersRef.current.forEach((letter, idx) => {
        const charX = letter.x + letter.offsetX;
        const charCenter = charX + letter.width / 2;
        const charY = height / 2 + letter.offsetY;
        const dist = Math.hypot(activePointX - charCenter, activePointY - charY);

        if (dist < closestDist) {
          closestDist = dist;
          closestLetterIdx = idx;
        }

        let isOutlined = false;
        if (reveal === "area") {
          isOutlined = dist < reach;
        } else if (reveal === "letter") {
          isOutlined = closestLetterIdx === idx && dist < reach;
        }

        if (isOutlined) {
          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = strokeWidth;
          if (lineStyle === "dashed") {
            ctx.setLineDash([dashLength, dashGap]);
          }
          ctx.strokeText(letter.char, charX, charY);
          ctx.restore();
        } else {
          ctx.fillStyle = color;
          ctx.fillText(letter.char, charX, charY);
        }
      });

      selectedLetterIndex.current = closestDist < reach ? closestLetterIdx : null;

      // Target selection brackets
      if (selection && selectedLetterIndex.current !== null && isHoveredRef.current) {
        const letter = lettersRef.current[selectedLetterIndex.current];
        if (letter && letter.char.trim() !== "") {
          const bX = letter.x + letter.offsetX - 3;
          const bY = height / 2 + letter.offsetY - responsiveFontSize * 0.55;
          const bW = letter.width + 6;
          const bH = responsiveFontSize * 1.1;
          const bracketLen = Math.min(8, bW / 3);

          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = 1;

          // Top Left
          ctx.beginPath();
          ctx.moveTo(bX, bY + bracketLen);
          ctx.lineTo(bX, bY);
          ctx.lineTo(bX + bracketLen, bY);
          ctx.stroke();

          // Top Right
          ctx.beginPath();
          ctx.moveTo(bX + bW - bracketLen, bY);
          ctx.lineTo(bX + bW, bY);
          ctx.lineTo(bX + bW, bY + bracketLen);
          ctx.stroke();


          // Bottom Left
          ctx.beginPath();
          ctx.moveTo(bX, bY + bH - bracketLen);
          ctx.lineTo(bX, bY + bH);
          ctx.lineTo(bX + bracketLen, bY + bH);
          ctx.stroke();

          // Bottom Right
          ctx.beginPath();
          ctx.moveTo(bX + bW - bracketLen, bY + bH);
          ctx.lineTo(bX + bW, bY + bH);
          ctx.lineTo(bX + bW, bY + bH - bracketLen);
          ctx.stroke();

          if (labels) {
            ctx.font = "9px monospace";
            ctx.fillStyle = accentColor;
            ctx.fillText(`LOC:${Math.round(bX)}`, bX, bY - 4);
          }

          ctx.restore();
        }
      }

      ctx.restore();
      animFrameId.current = requestAnimationFrame(render);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting && animFrameId.current === null) {
          lastTime = performance.now();
          animFrameId.current = requestAnimationFrame(render);
        }
      },
      { rootMargin: "100px" }
    );
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    animFrameId.current = requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      animFrameId.current = null;
    };
  }, [
    text,
    fontSize,
    letterSpacing,
    color,
    accentColor,
    reach,
    dashLength,
    dashGap,
    specks,
    strokeWidth,
    speed,
    lineStyle,
    selection,
    labels,
    sweep,
    reveal,
    align,
    getActiveFont,
    measureLetters,
  ]);

  // Pointer interaction handlers
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    pointerPos.current = { x: px, y: py };

    if (draggedLetterIndex.current !== null) {
      const idx = draggedLetterIndex.current;
      const letter = lettersRef.current[idx];
      if (letter) {
        letter.offsetX = px - dragStartPos.current.x;
        letter.offsetY = py - dragStartPos.current.y;
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const activeFontSize = dimensionsRef.current.fontSize;
    lettersRef.current.forEach((letter, idx) => {
      const bX = letter.x + letter.offsetX;
      const bY = (rect.height || 60) / 2 + letter.offsetY - activeFontSize * 0.55;
      const bW = letter.width;
      const bH = activeFontSize * 1.1;

      if (px >= bX && px <= bX + bW && py >= bY && py <= bY + bH) {
        draggedLetterIndex.current = idx;
        letter.isDragging = true;
        dragStartPos.current = { x: px - letter.offsetX, y: py - letter.offsetY };
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggedLetterIndex.current !== null) {
      const letter = lettersRef.current[draggedLetterIndex.current];
      if (letter) {
        letter.isDragging = false;
      }
      draggedLetterIndex.current = null;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => {
        isHoveredRef.current = true;
      }}
      onPointerLeave={() => {
        isHoveredRef.current = false;
        pointerPos.current = { x: -9999, y: -9999 };
      }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`relative w-full block select-none cursor-default overflow-visible ${className}`}
      style={{
        minHeight: `${Math.max(Math.round(fontSize * 1.3), 50)}px`,
      }}
    >
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
