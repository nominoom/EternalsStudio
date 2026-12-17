'use client';

import React from 'react';

/**
 * eternalsgg.com-inspired architectural grid & ambient cyber-mint/violet bloom backdrop.
 * Replaces generic floating bubbles with crisp tactical HUD depth.
 */
export default function BubbleBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* 40px architectural gridlines */}
      <div className="absolute inset-0 bg-grid-pattern opacity-100" />

      {/* Top-center signature cyber-mint & electric violet bloom */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[min(1100px,100vw)] h-[520px] opacity-80 dark:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0, 255, 223, 0.11) 0%, rgba(127, 39, 255, 0.09) 42%, rgba(0, 0, 0, 0) 72%)',
        }}
      />

      {/* Subtle lower-right violet ambient glow */}
      <div
        className="absolute -bottom-48 -right-32 w-[620px] h-[620px] rounded-full opacity-50 dark:opacity-80 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(127, 39, 255, 0.11) 0%, rgba(0, 0, 0, 0) 70%)',
        }}
      />

      {/* Subtle lower-left mint ambient glow */}
      <div
        className="absolute bottom-1/4 -left-40 w-[520px] h-[520px] rounded-full opacity-40 dark:opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 255, 223, 0.08) 0%, rgba(0, 0, 0, 0) 70%)',
        }}
      />
    </div>
  );
}
