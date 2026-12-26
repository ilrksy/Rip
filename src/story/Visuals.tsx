import React, { useEffect, useState } from 'react';
import { lines, safeUrl, type Story } from './model';

export function Decoration({ value }: { value: number }) {
  if (!value) return null;
  const n = value - 1;
  const color = [
    '#fff',
    '#ff9599',
    '#a8d6ff',
    '#cfacf5',
    '#87f7dc',
    '#ffd477',
    '#ffaddb',
    '#b1f886',
    '#f7e4d3',
    '#9cafff',
  ][Math.floor(n / 64) % 10];
  const pattern = n % 8;
  const count = [3, 4, 6, 8, 10, 12, 16, 24][Math.floor(n / 8) % 8];
  return (
    <svg
      className="rp-decoration"
      viewBox="-60 -60 120 120"
      aria-hidden
      style={{ color }}
      fill="none"
      stroke="currentColor"
    >
      <circle r="50" strokeWidth=".7" opacity=".7" />
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          transform={
            'rotate(' + (i * 360) / count + ') translate(0 -51) scale(' + (count > 16 ? 0.62 : 1) + ')'
          }
        >
          {pattern === 0 ? (
            <path d="M-5 0Q-1 -1 0 -8 Q1 -1 5 0Q1 1 0 5 Q-1 1 -5 0Z" fill={color} />
          ) : pattern === 1 ? (
            <path d="M-4 0L0 -7L4 0L0 4Z" />
          ) : pattern === 2 ? (
            <circle r="3" />
          ) : pattern === 3 ? (
            <path d="M-6 2l2-7 4 4 4-4 2 7Z" />
          ) : pattern === 4 ? (
            <path d="M-7 1Q0 -8 7 1 Q0 7 -7 1Z" />
          ) : pattern === 5 ? (
            <path d="M-6 0l6 -6 6 6 M-4 3l4-4 4 4" />
          ) : pattern === 6 ? (
            <path d="M-6 1C-6 -9 6 -9 6 1" strokeWidth="2" />
          ) : (
            <path d="M-6 1L6 -4 M0 -6V4" />
          )}
        </g>
      ))}
    </svg>
  );
}
export function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function useReduced() {
  const [less, change] = useState(reduced);
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    const fn = () => change(q.matches);
    q.addEventListener('change', fn);
    return () => q.removeEventListener('change', fn);
  }, []);
  return less;
}
export function Background({
  s,
  active,
  less,
  scene,
}: {
  scene?: boolean;
  s: Story;
  active: boolean;
  less: boolean;
}) {
  const urls = lines(s.backgrounds).map(safeUrl).filter(Boolean);
  const [i, pick] = useState(0);
  const index = i % Math.max(1, urls.length);
  const url = active ? urls[index] : '';
  useEffect(() => {
    if (!active || less || urls.length < 2) return;
    const timer = setInterval(
      () =>
        pick((n) => {
          if (!s.loop && n >= urls.length - 1) return n;
          return s.shuffle
            ? (n + 1 + Math.floor(Math.random() * (urls.length - 1))) % urls.length
            : (n + 1) % urls.length;
        }),
      Math.max(3, Math.min(180, s.interval)) * 1000
    );
    return () => clearInterval(timer);
  }, [urls.length, active, less, s.interval, s.shuffle, s.loop]);
  return (
    <div className="rp-wall" aria-hidden>
      <div className="rp-bg" />
      {url &&
        (/\.(mp4|webm)(\?|$)/i.test(url) ? (
          !less && <video key={url} muted autoPlay loop={s.loop} playsInline src={url} />
        ) : (
          <img key={url} src={url} onError={(e) => (e.currentTarget.hidden = true)} />
        ))}
      {!scene && s.skin === 'birds' && !url && !less && (
        <div className="rp-flock">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i key={i} style={{ top: (i % 3) * 16, left: i * 37, animationDelay: -i * 0.3 + 's' }} />
          ))}
        </div>
      )}
    </div>
  );
}
export function ParticleStyle({ id }: { id: number }) {
  const marks = ['✦', '❄', '✧', '◦', '✿', '☄', '+', '⋆'];
  const color = ['#fdfbff', '#ff98a4', '#a6deff', '#bcb0ff', '#ffe2a6', '#80edcb', '#ffb5f5'][
    Math.floor((id - 1) / 8)
  ];
  return (
    <div aria-hidden className="rp-particles" style={{ color }}>
      {Array.from({ length: 28 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 29) % 101) + '%',
            fontSize: 8 + (i % 5) * 3,
            animationDelay: -i * 1.71 + 's',
            animationDuration: 8 + (i % 9) + 's',
          }}
        >
          {marks[(id - 1) % 8]}
        </i>
      ))}
    </div>
  );
}
