"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";

export interface SplitFlapTextProps {
  words: string[];
  flipDuration?: number;
  stagger?: number;
  cycleDelay?: number;
  charset?: "alphanumeric" | "alpha" | "numeric" | "all";
  flipsPerChar?: number;
  tileColor?: string;
  textColor?: string;
  tileRadius?: number;
  gap?: number;
  fontSize?: number;
  loop?: boolean;
  padTo?: number;
  className?: string;
}

const CHARSETS: Record<string, string> = {
  alpha: " ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numeric: " 0123456789",
  alphanumeric: " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./:#",
  all: " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?:;/@#$%&*+-=_",
};

interface TileProps {
  targetChar: string;
  charList: string[];
  flipsPerChar: number;
  flipDuration: number;
  staggerDelay: number;
  tileColor: string;
  textColor: string;
  tileRadius: number;
  fontSize: number;
  triggerKey: number;
}

function SplitFlapTile({
  targetChar,
  charList,
  flipsPerChar,
  flipDuration,
  staggerDelay,
  tileColor,
  textColor,
  tileRadius,
  fontSize,
  triggerKey,
}: TileProps) {
  const [currentChar, setCurrentChar] = useState(targetChar || " ");
  const [nextChar, setNextChar] = useState(targetChar || " ");
  const [isFlipping, setIsFlipping] = useState(false);
  const targetCharRef = useRef(targetChar);

  useEffect(() => {
    targetCharRef.current = targetChar;
  }, [targetChar]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;
    const innerTimeouts: ReturnType<typeof setTimeout>[] = [];

    const timeoutId = setTimeout(() => {
      let flipsLeft = flipsPerChar;

      intervalId = setInterval(() => {
        if (flipsLeft > 1) {
          const randomChar = charList[Math.floor(Math.random() * charList.length)];
          setNextChar(randomChar);
          setIsFlipping(true);

          const t = setTimeout(() => {
            setCurrentChar(randomChar);
            setIsFlipping(false);
          }, (flipDuration * 1000) * 0.9);
          innerTimeouts.push(t);

          flipsLeft--;
        } else if (flipsLeft === 1) {
          const finalChar = targetCharRef.current;
          setNextChar(finalChar);
          setIsFlipping(true);

          const t = setTimeout(() => {
            setCurrentChar(finalChar);
            setIsFlipping(false);
          }, (flipDuration * 1000) * 0.9);
          innerTimeouts.push(t);

          flipsLeft--;
        } else if (intervalId) {
          clearInterval(intervalId);
        }
      }, flipDuration * 1000);
    }, staggerDelay * 1000);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      innerTimeouts.forEach(clearTimeout);
    };
  }, [triggerKey, flipsPerChar, flipDuration, staggerDelay, charList]);

  // Scaled dimensions based on fontSize
  const tileWidth = Math.round(fontSize * 0.72);
  const tileHeight = Math.round(fontSize * 1.18);
  const halfHeight = Math.round(tileHeight / 2);

  return (
    <div
      className="relative select-none inline-flex flex-col items-center justify-center font-mono font-bold tracking-tight shrink-0"
      style={{
        width: `${tileWidth}px`,
        height: `${tileHeight}px`,
        perspective: "600px",
      }}
    >
      {/* Upper Flap */}
      <div
        className="absolute top-0 left-0 right-0 overflow-hidden flex items-center justify-center border-b border-black/50 shadow-sm"
        style={{
          height: `${halfHeight}px`,
          backgroundColor: tileColor,
          color: textColor,
          borderTopLeftRadius: `${tileRadius}px`,
          borderTopRightRadius: `${tileRadius}px`,
          fontSize: `${fontSize}px`,
          lineHeight: `${tileHeight}px`,
          boxShadow: "inset 0 1px 1px rgba(255,255,255,0.15)",
        }}
      >
        <span
          className="absolute"
          style={{
            top: 0,
            height: `${tileHeight}px`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isFlipping ? nextChar : currentChar}
        </span>
      </div>

      {/* Lower Flap */}
      <div
        className="absolute bottom-0 left-0 right-0 overflow-hidden flex items-center justify-center shadow-md"
        style={{
          height: `${halfHeight}px`,
          backgroundColor: tileColor,
          color: textColor,
          borderBottomLeftRadius: `${tileRadius}px`,
          borderBottomRightRadius: `${tileRadius}px`,
          fontSize: `${fontSize}px`,
          lineHeight: `${tileHeight}px`,
          boxShadow: "inset 0 -1px 2px rgba(0,0,0,0.5)",
        }}
      >
        <span
          className="absolute"
          style={{
            bottom: 0,
            height: `${tileHeight}px`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {currentChar}
        </span>
      </div>

      {/* Animated Top Leaf (Flips down) */}
      {isFlipping && (
        <div
          className="absolute top-0 left-0 right-0 overflow-hidden flex items-center justify-center z-20"
          style={{
            height: `${halfHeight}px`,
            backgroundColor: tileColor,
            color: textColor,
            borderTopLeftRadius: `${tileRadius}px`,
            borderTopRightRadius: `${tileRadius}px`,
            fontSize: `${fontSize}px`,
            lineHeight: `${tileHeight}px`,
            transformOrigin: "bottom center",
            animation: `flipTopLeaf ${flipDuration}s ease-in forwards`,
            boxShadow: "inset 0 1px 1px rgba(255,255,255,0.15)",
          }}
        >
          <span
            className="absolute"
            style={{
              top: 0,
              height: `${tileHeight}px`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {currentChar}
          </span>
        </div>
      )}

      {/* Animated Bottom Leaf (Reveals next char) */}
      {isFlipping && (
        <div
          className="absolute bottom-0 left-0 right-0 overflow-hidden flex items-center justify-center z-20"
          style={{
            height: `${halfHeight}px`,
            backgroundColor: tileColor,
            color: textColor,
            borderBottomLeftRadius: `${tileRadius}px`,
            borderBottomRightRadius: `${tileRadius}px`,
            fontSize: `${fontSize}px`,
            lineHeight: `${tileHeight}px`,
            transformOrigin: "top center",
            animation: `flipBottomLeaf ${flipDuration}s ease-out forwards`,
            boxShadow: "inset 0 -1px 2px rgba(0,0,0,0.5)",
          }}
        >
          <span
            className="absolute"
            style={{
              bottom: 0,
              height: `${tileHeight}px`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {nextChar}
          </span>
        </div>
      )}

      {/* Center Hinge Line & Side Notches */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-[0.5px] h-[1px] bg-black/70 z-30 pointer-events-none" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-[4px] bg-[#0a0a0a] rounded-r-sm z-30 pointer-events-none" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[2px] h-[4px] bg-[#0a0a0a] rounded-l-sm z-30 pointer-events-none" />
    </div>
  );
}

export default function SplitFlapText({
  words,
  flipDuration = 0.12,
  stagger = 0.06,
  cycleDelay = 2400,
  charset = "alphanumeric",
  flipsPerChar = 8,
  tileColor = "#111827",
  textColor = "#f8fafc",
  tileRadius = 8,
  gap = 6,
  fontSize = 52,
  loop = true,
  padTo = 12,
  className = "",
}: SplitFlapTextProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [triggerKey, setTriggerKey] = useState(0);

  const rawCharset = CHARSETS[charset] || CHARSETS.alphanumeric;
  const charList = useMemo(() => rawCharset.split(""), [rawCharset]);

  const currentWord = words[wordIndex] || "";
  const paddedWord = currentWord.padEnd(padTo, " ").slice(0, padTo);

  useEffect(() => {
    if (words.length <= 1 && !loop) return;

    const timer = setInterval(() => {
      setWordIndex((prev) => {
        if (!loop && prev >= words.length - 1) return prev;
        return (prev + 1) % words.length;
      });
      setTriggerKey((prev) => prev + 1);
    }, cycleDelay + padTo * stagger * 1000 + flipsPerChar * flipDuration * 1000);

    return () => clearInterval(timer);
  }, [words, cycleDelay, padTo, stagger, flipsPerChar, flipDuration, loop]);

  return (
    <div
      className={`inline-flex flex-nowrap items-center justify-center p-2 sm:p-3 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10 shadow-2xl overflow-hidden max-w-full ${className}`}
      style={{
        gap: `${gap}px`,
      }}
    >
      {paddedWord.split("").map((char, idx) => (
        <SplitFlapTile
          key={idx}
          targetChar={char}
          charList={charList}
          flipsPerChar={flipsPerChar}
          flipDuration={flipDuration}
          staggerDelay={idx * stagger}
          tileColor={tileColor}
          textColor={textColor}
          tileRadius={tileRadius}
          fontSize={fontSize}
          triggerKey={triggerKey}
        />
      ))}
    </div>
  );
}
