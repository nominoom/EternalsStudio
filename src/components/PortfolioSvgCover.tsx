'use client';

import React from 'react';

export default function PortfolioSvgCover({ svgKey }: { svgKey?: string }) {
  switch (svgKey) {
    case 'hyper':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-hyper" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1a263f" />
              <stop offset="100%" stopColor="#0b0f19" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-hyper)" />
          <path d="M100 35c-20 0-30 15-30 30 0 10 5 15 5 20 0 5-5 5-5 10s10 5 15 0 10-5 15-5 10 5 15 5 15 0 15-5-5-5-5-10 5-10 5-20c0-15-10-30-30-30zm-10 25c-3 0-5-2-5-5s2-5 5-5 5 2 5 5-2 5-5 5zm20 0c-3 0-5-2-5-5s2-5 5-5 5 2 5 5-2 5-5 5z" fill="#ffffff" opacity="0.9" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="12" fill="#ffffff" letterSpacing="4" textAnchor="middle" opacity="0.9">HYPER</text>
        </svg>
      );
    case 'midas':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-midas" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2c1a0f" />
              <stop offset="100%" stopColor="#140b06" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-midas)" />
          <path d="M100 35 L120 50 L115 80 L100 90 L85 80 L80 50 Z" fill="none" stroke="#ff9f43" strokeWidth="3" />
          <path d="M90 55 L100 47 L110 55 L105 70 L95 70 Z" fill="#ff9f43" opacity="0.8" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="12" fill="#ff9f43" letterSpacing="4" textAnchor="middle">MIDAS</text>
        </svg>
      );
    case 'vfx':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad-vfx" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4a154b" />
              <stop offset="100%" stopColor="#110412" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-vfx)" />
          <circle cx="100" cy="50" r="18" fill="none" stroke="#e01e5a" strokeWidth="3" />
          <path d="M90 40 L115 50 L90 60 Z" fill="#e01e5a" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="800" fontSize="10" fill="#ffffff" letterSpacing="3" textAnchor="middle">ETERNALS VFX</text>
        </svg>
      );
    case 'sports':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-sports" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#111c2e" />
              <stop offset="100%" stopColor="#05080e" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-sports)" />
          <circle cx="100" cy="50" r="22" fill="none" stroke="#f1c40f" strokeWidth="3" />
          <path d="M100 28 L100 72 M78 50 L122 50" stroke="#f1c40f" strokeWidth="2" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="11" fill="#f1c40f" letterSpacing="3" textAnchor="middle">MIDAS ATHLETICS</text>
        </svg>
      );
    case 'mascot':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-mascot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2c1a2e" />
              <stop offset="100%" stopColor="#110512" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-mascot)" />
          <path d="M100 30 L130 75 L115 80 L100 70 L85 80 L70 75 Z" fill="none" stroke="#9b59b6" strokeWidth="3.5" />
          <path d="M92 48 L100 40 L108 48 M100 40 L100 60" stroke="#9b59b6" strokeWidth="2.5" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="11" fill="#ffffff" letterSpacing="3" textAnchor="middle">NAVE MASCOT</text>
        </svg>
      );
    case 'nave':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-nave" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0e2b2a" />
              <stop offset="100%" stopColor="#040e0e" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-nave)" />
          <path d="M80 50 A 15 15 0 0 1 120 50 A 15 15 0 0 1 80 50" fill="none" stroke="#1abc9c" strokeWidth="3" />
          <text x="100" y="58" fontFamily="sans-serif" fontWeight="900" fontSize="18" fill="#ffffff" textAnchor="middle">NAVE</text>
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="11" fill="#1abc9c" letterSpacing="3" textAnchor="middle">INTERACTIVE</text>
        </svg>
      );
    case 'thumb':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad-thumb" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff4655" />
              <stop offset="100%" stopColor="#111723" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-thumb)" />
          <text x="30" y="50" fontFamily="sans-serif" fontWeight="900" fontSize="16" fill="#ffffff" transform="skewX(-10)">VALORANT</text>
          <text x="30" y="75" fontFamily="sans-serif" fontWeight="900" fontSize="20" fill="#ffffff" transform="skewX(-10)">TEAM TAPE</text>
          <path d="M150 30 L180 80 L140 100 Z" fill="#ffffff" opacity="0.15" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="10" fill="#ffffff" letterSpacing="3" textAnchor="middle" opacity="0.6">THUMBNAIL DESIGN</text>
        </svg>
      );
    case '3d':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-3d" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#24103f" />
              <stop offset="100%" stopColor="#0a0414" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-3d)" />
          <path d="M60 70 C60 40 100 40 100 60 C100 80 140 80 140 50 C140 20 100 20 100 40 C100 60 60 60 60 70 Z" fill="none" stroke="#9b59b6" strokeWidth="4" />
          <path d="M60 70 C60 40 100 40 100 60" fill="none" stroke="#00f2fe" strokeWidth="2" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="800" fontSize="10" fill="#ffffff" letterSpacing="3" textAnchor="middle">3D SHOWCASE</text>
        </svg>
      );
    case 'clone':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="grad-clone" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2c3e50" />
              <stop offset="100%" stopColor="#0f171e" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad-clone)" />
          <path d="M100 30 C85 30 75 40 75 60 L75 85 L85 85 L90 75 L110 75 L115 85 L125 85 L125 60 C125 40 115 30 100 30 Z M90 50 L110 50 L110 55 L90 55 Z" fill="none" stroke="#bdc3c7" strokeWidth="3" />
          <path d="M100 55 L100 70" stroke="#ff4655" strokeWidth="2" />
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="11" fill="#bdc3c7" letterSpacing="3" textAnchor="middle">CLONE WARS</text>
        </svg>
      );
    case 'banner':
      return (
        <svg width="100%" height="100%" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad-banner" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8a7fd6" />
              <stop offset="100%" stopColor="#40e0d0" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="#111116" />
          <rect x="10" y="30" width="180" height="50" fill="url(#grad-banner)" rx="4" opacity="0.85" />
          <circle cx="40" cy="55" r="15" fill="#111" opacity="0.5" />
          <text x="100" y="60" fontFamily="sans-serif" fontWeight="900" fontSize="12" fill="#ffffff" letterSpacing="2" textAnchor="middle">ESPORTS BANNER</text>
          <text x="100" y="108" fontFamily="sans-serif" fontWeight="900" fontSize="11" fill="#40e0d0" letterSpacing="3" textAnchor="middle">BANNER DESIGN</text>
        </svg>
      );
    default:
      return (
        <div className="w-full h-full bg-slate-950 flex items-center justify-center p-6">
          <img src="/eternals-logo.jpg" alt="Eternals Studio" className="h-20 w-20 rounded-2xl object-cover opacity-90" />
        </div>
      );
  }
}
