import React, { useId } from 'react';

interface AvatarFrameProps {
  src: string;
  alt: string;
  borderId: string;
  size?: number;
  status?: 'online' | 'idle' | 'dnd' | 'offline';
}

export const AvatarFrame: React.FC<AvatarFrameProps> = ({
  src,
  alt,
  borderId,
  size = 96,
  status,
}) => {
  const uid = useId().replace(/:/g, '');
  const imgSrc = src || '/assets/avatar-rez.jpg';

  return (
    <div
      className="avatar-frame-wrap"
      style={{ width: size, height: size }}
      data-border={borderId}
    >
      <img
        src={imgSrc}
        alt={alt}
        className="avatar-frame-img"
        style={{ width: size, height: size }}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = '/assets/avatar-rez.jpg';
        }}
      />

      <svg className="avatar-frame-svg" viewBox="0 0 140 140" fill="none" aria-hidden="true">
        <defs>
          <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={`soft-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 1. Minimal Graphite */}
        {borderId === 'classic_ring' && (
          <>
            <circle cx="70" cy="70" r="54" stroke="rgba(203,213,225,0.55)" strokeWidth="2.2" />
            <circle cx="70" cy="70" r="58.5" stroke="rgba(203,213,225,0.22)" strokeWidth="1" strokeDasharray="3 6" className="spin-slow" />
          </>
        )}

        {/* 2. Commit Pulse (GitHub Emerald) */}
        {borderId === 'github_pulse' && (
          <g filter={`url(#glow-${uid})`}>
            <circle cx="70" cy="70" r="54" stroke="#3fb950" strokeWidth="2.8" />
            <circle cx="70" cy="70" r="59" stroke="#3fb950" strokeWidth="1.5" strokeDasharray="18 10" className="spin-slow" opacity="0.8" />
            <circle cx="70" cy="70" r="63.5" stroke="#56d364" strokeWidth="1.1" className="pulse-ring" opacity="0.55" />
          </g>
        )}

        {/* 3. Obsidian Eclipse (Signature .rip monochrome chrome) */}
        {borderId === 'obsidian_eclipse' && (
          <>
            <defs>
              <linearGradient id={`obs-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="28%" stopColor="#94a3b8" />
                <stop offset="56%" stopColor="#090b0f" />
                <stop offset="85%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#ffffff" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="54" stroke="#181c22" strokeWidth="4.2" />
            <g className="spin-med" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="55.5" stroke={`url(#obs-${uid})`} strokeWidth="3.6" strokeLinecap="round" strokeDasharray="140 50 40 120" />
              <circle cx="125.5" cy="70" r="3.4" fill="#ffffff" />
              <circle cx="14.5" cy="70" r="2.2" fill="#cbd5e1" />
            </g>
            <g className="spin-reverse">
              <circle cx="70" cy="70" r="61.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" strokeDasharray="24 18 6 18" />
            </g>
          </>
        )}

        {/* 4. Angel Halo (Signature halo.rip levitating radiant halo!) */}
        {borderId === 'angel_halo' && (
          <>
            <defs>
              <linearGradient id={`halo-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#fde047" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="54" stroke="rgba(254,249,195,0.6)" strokeWidth="2.4" filter={`url(#glow-${uid})`} />
            <circle cx="70" cy="70" r="59" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="6 10" className="spin-slow" />
            {/* Levitating 3D Angel Halo Ring */}
            <g className="halo-float" filter={`url(#soft-${uid})`}>
              <ellipse cx="70" cy="13" rx="34" ry="8.5" stroke={`url(#halo-${uid})`} strokeWidth="4.2" fill="none" />
              <ellipse cx="70" cy="13" rx="34" ry="8.5" stroke="#ffffff" strokeWidth="1.4" fill="none" opacity="0.9" />
            </g>
            {/* Starlight motes */}
            <g className="pulse-ring" filter={`url(#glow-${uid})`}>
              <path d="M22 30 L24 24 L26 30 L32 32 L26 34 L24 40 L22 34 L16 32 Z" fill="#fef9c3" opacity="0.9" />
              <path d="M116 36 L117.5 32 L119 36 L123 37.5 L119 39 L117.5 43 L116 39 L112 37.5 Z" fill="#ffffff" opacity="0.85" />
            </g>
          </>
        )}

        {/* 5. Arctic Prism (Frost Crystal) */}
        {borderId === 'frost_crystal' && (
          <>
            <defs>
              <linearGradient id={`ice-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f0f9ff" />
                <stop offset="45%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="54" stroke={`url(#ice-${uid})`} strokeWidth="3.2" filter={`url(#glow-${uid})`} />
            <g className="spin-slow" filter={`url(#glow-${uid})`}>
              <polygon points="70,5 75,17 70,22 65,17" fill="#e0f2fe" />
              <polygon points="70,135 75,123 70,118 65,123" fill="#38bdf8" />
              <polygon points="5,70 17,75 22,70 17,65" fill="#bae6fd" />
              <polygon points="135,70 123,75 118,70 123,65" fill="#7dd3fc" />
              <circle cx="70" cy="70" r="60" stroke="#7dd3fc" strokeWidth="1.2" strokeDasharray="24 14" opacity="0.7" />
            </g>
          </>
        )}

        {/* 6. GitHub Octo-Nova */}
        {borderId === 'octo_nova' && (
          <>
            <circle cx="70" cy="70" r="54" stroke="#58a6ff" strokeWidth="2.4" opacity="0.85" />
            <g className="spin-slow" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="60" stroke="#3fb950" strokeWidth="1.5" strokeDasharray="36 16" />
              <rect x="66" y="6" width="8" height="8" rx="2" fill="#39d353" />
              <rect x="126" y="66" width="8" height="8" rx="2" fill="#58a6ff" />
              <rect x="66" y="126" width="8" height="8" rx="2" fill="#26a641" />
              <rect x="6" y="66" width="8" height="8" rx="2" fill="#79c0ff" />
            </g>
            <g className="spin-reverse">
              <rect x="24" y="24" width="6" height="6" rx="1.5" fill="#39d353" opacity="0.85" />
              <rect x="110" y="110" width="6" height="6" rx="1.5" fill="#58a6ff" opacity="0.85" />
            </g>
          </>
        )}

        {/* 7. Emerald PCB */}
        {borderId === 'emerald_circuit' && (
          <g filter={`url(#glow-${uid})`}>
            <circle cx="70" cy="70" r="53.5" stroke="#10b981" strokeWidth="2.8" />
            <g className="spin-slow">
              <circle cx="70" cy="70" r="59.5" stroke="#2dd4bf" strokeWidth="1.8" strokeDasharray="34 10 14 10" />
              <circle cx="70" cy="10.5" r="3.4" fill="#34d399" />
              <circle cx="129.5" cy="70" r="3.4" fill="#2dd4bf" />
              <circle cx="70" cy="129.5" r="2.8" fill="#10b981" />
              <circle cx="10.5" cy="70" r="2.8" fill="#6ee7b7" />
            </g>
            <g className="spin-reverse">
              <path d="M27 27 L36 36 M113 27 L104 36 M27 113 L36 104 M113 113 L104 104" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* 8. Solar Corona (Amber Forge) */}
        {borderId === 'amber_forge' && (
          <>
            <defs>
              <linearGradient id={`amb-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <g filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="54.5" stroke={`url(#amb-${uid})`} strokeWidth="4.2" />
              <g className="spin-med">
                <circle cx="70" cy="70" r="61" stroke="#fbbf24" strokeWidth="2.2" strokeDasharray="52 24 14 24" strokeLinecap="round" />
                <circle cx="115" cy="25" r="3.2" fill="#fef08a" />
                <circle cx="22" cy="108" r="2.5" fill="#f59e0b" />
                <circle cx="123" cy="99" r="2.2" fill="#fcd34d" />
              </g>
            </g>
          </>
        )}

        {/* 9. Sakura Atelier */}
        {borderId === 'sakura_drift' && (
          <>
            <defs>
              <linearGradient id={`sak-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fce7f3" />
                <stop offset="50%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#fda4af" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="54" stroke={`url(#sak-${uid})`} strokeWidth="3.2" filter={`url(#glow-${uid})`} />
            <g className="spin-slow" filter={`url(#glow-${uid})`}>
              <ellipse cx="70" cy="11" rx="6.5" ry="3.5" fill="#fbcfe8" transform="rotate(-22 70 11)" />
              <ellipse cx="128" cy="60" rx="5.5" ry="3.2" fill="#f9a8d4" transform="rotate(35 128 60)" />
              <ellipse cx="24" cy="112" rx="6" ry="3" fill="#fda4af" transform="rotate(-45 24 112)" />
              <ellipse cx="15" cy="40" rx="4.6" ry="2.6" fill="#fce7f3" transform="rotate(15 15 40)" />
              <ellipse cx="116" cy="116" rx="5" ry="2.8" fill="#fbcfe8" transform="rotate(55 116 116)" />
              <circle cx="70" cy="70" r="60" stroke="#f9a8d4" strokeWidth="1.1" strokeDasharray="10 8" opacity="0.7" />
            </g>
          </>
        )}

        {/* 10. Tactical HUD */}
        {borderId === 'cyber_hud' && (
          <g filter={`url(#glow-${uid})`}>
            <circle cx="70" cy="70" r="53.5" stroke="#38bdf8" strokeWidth="2.2" opacity="0.9" />
            <g className="spin-med">
              <circle cx="70" cy="70" r="60" stroke="#38bdf8" strokeWidth="3.6" strokeDasharray="30 64" />
            </g>
            <g className="spin-reverse">
              <circle cx="70" cy="70" r="64.5" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.85" />
            </g>
            <path d="M70 2 V11 M70 129 V138 M2 70 H11 M129 70 H138" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {/* 11. Void Lightning (Plasma Arcs!) */}
        {borderId === 'void_lightning' && (
          <g filter={`url(#soft-${uid})`}>
            <circle cx="70" cy="70" r="54" stroke="#0ea5e9" strokeWidth="2.6" />
            <g className="spin-fast">
              <path d="M70 9 L76 19 L68 23 L74 33" stroke="#e0f2fe" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M131 70 L121 76 L117 68 L107 74" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M70 131 L64 121 L72 117 L66 107" stroke="#67e8f9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9 70 L19 64 L23 72 L33 66" stroke="#bae6fd" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="70" cy="70" r="59.5" stroke="#67e8f9" strokeWidth="2" strokeDasharray="24 44 10 30" strokeLinecap="round" />
            </g>
            <circle cx="70" cy="70" r="63" stroke="#38bdf8" strokeWidth="1.2" className="pulse-ring" />
          </g>
        )}

        {/* 12. Liquid Mercury */}
        {borderId === 'liquid_chrome' && (
          <>
            <defs>
              <linearGradient id={`chr-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="22%" stopColor="#475569" />
                <stop offset="48%" stopColor="#f8fafc" />
                <stop offset="74%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
            </defs>
            <g className="spin-med" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="55" stroke={`url(#chr-${uid})`} strokeWidth="5.4" />
            </g>
            <circle cx="70" cy="70" r="61" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
            <g className="spin-reverse" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="63" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="28 92 14 92" strokeLinecap="round" />
            </g>
          </>
        )}

        {/* 13. Seraph Mecha Wings */}
        {borderId === 'cyber_wings' && (
          <>
            <defs>
              <linearGradient id={`wng-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="54" stroke={`url(#wng-${uid})`} strokeWidth="3.2" filter={`url(#glow-${uid})`} />
            <g className="pulse-ring" filter={`url(#glow-${uid})`}>
              {/* Left sleek wing */}
              <path d="M16 56 L2 40 L10 66 L3 76 L18 82" stroke={`url(#wng-${uid})`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              {/* Right sleek wing */}
              <path d="M124 56 L138 40 L130 66 L137 76 L122 82" stroke={`url(#wng-${uid})`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <circle cx="70" cy="70" r="60" stroke="#7dd3fc" strokeWidth="1.2" strokeDasharray="16 20" className="spin-slow" />
          </>
        )}

        {/* 14. Crimson Katana */}
        {borderId === 'crimson_oni' && (
          <>
            <defs>
              <linearGradient id={`crm-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fda4af" />
                <stop offset="45%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="53.5" stroke="#881337" strokeWidth="3.6" />
            <g className="spin-med" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="57" stroke={`url(#crm-${uid})`} strokeWidth="4.2" strokeDasharray="92 86" strokeLinecap="round" />
              <path d="M19 30 L32 21 L26 36 Z" fill="#fb7185" />
              <path d="M121 110 L108 119 L114 104 Z" fill="#f43f5e" />
            </g>
            <circle cx="70" cy="70" r="63" stroke="#f43f5e" strokeWidth="1.2" strokeDasharray="6 10" className="spin-reverse" opacity="0.8" />
          </>
        )}

        {/* 15. Founder's Laurel (Mythic) */}
        {borderId === 'royal_laurel' && (
          <>
            <defs>
              <linearGradient id={`gld-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="40%" stopColor="#fbbf24" />
                <stop offset="75%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#fde68a" />
              </linearGradient>
            </defs>
            <g filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="54.5" stroke={`url(#gld-${uid})`} strokeWidth="4.2" />
              <circle cx="70" cy="70" r="60.5" stroke="#fcd34d" strokeWidth="1.5" strokeDasharray="8 6" className="spin-slow" />
              <path d="M55 11 L61 18 L70 6 L79 18 L85 11 L82 21 H58 Z" fill={`url(#gld-${uid})`} />
              <path d="M11 82 C6 67 9 50 18 37" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
              <path d="M129 82 C134 67 131 50 122 37" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
              <circle cx="70" cy="130" r="3.4" fill="#fef08a" className="pulse-ring" />
            </g>
          </>
        )}

        {/* 16. Iridescent Spectrum (Mythic) */}
        {borderId === 'holo_prismatic' && (
          <>
            <defs>
              <linearGradient id={`holo-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="33%" stopColor="#34d399" />
                <stop offset="66%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <g className="spin-med" filter={`url(#soft-${uid})`}>
              <circle cx="70" cy="70" r="55" stroke={`url(#holo-${uid})`} strokeWidth="4.8" />
              <polygon points="70,3 74.5,12 70,17 65.5,12" fill="#67e8f9" />
              <polygon points="137,70 128,74.5 123,70 128,65.5" fill="#fde047" />
              <polygon points="70,137 74.5,128 70,123 65.5,128" fill="#34d399" />
              <polygon points="3,70 12,74.5 17,70 12,65.5" fill="#38bdf8" />
            </g>
            <g className="spin-reverse" filter={`url(#glow-${uid})`}>
              <circle cx="70" cy="70" r="62.5" stroke={`url(#holo-${uid})`} strokeWidth="1.6" strokeDasharray="20 14 6 14" opacity="0.9" />
            </g>
          </>
        )}
      </svg>

      {status && (
        <span
          className={`presence-dot ${status}`}
          style={{
            position: 'absolute',
            right: '4%',
            bottom: '4%',
            width: Math.max(12, Math.round(size * 0.165)),
            height: Math.max(12, Math.round(size * 0.165)),
            border: '2.5px solid var(--bg-surface)',
            zIndex: 5,
          }}
          title={status}
        />
      )}
    </div>
  );
};
