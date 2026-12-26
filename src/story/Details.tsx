import { useEffect, useState } from 'react';
import {
  Clock3,
  Gem,
  Heart,
  Moon,
  Sparkle,
  Swords,
  Zap,
  Headphones,
  Star,
  Gamepad2,
  ShieldCheck,
} from 'lucide-react';

export function TypingName({ name }: { name: string }) {
  const [n, set] = useState(0);
  const letters = Array.from(name);
  const count = letters.length;
  useEffect(() => {
    let length = 0,
      back = false,
      timer = 0;
    function update() {
      length += back ? -1 : 1;
      set(length);
      if (length >= count) back = true;
      if (!length) back = false;
      timer = window.setTimeout(update, length === count ? 2350 : !length ? 580 : back ? 130 : 190);
    }
    timer = window.setTimeout(update, 480);
    return () => clearTimeout(timer);
  }, [name, count]);
  return (
    <span aria-hidden="true">
      {letters.slice(0, n).join('')}
      <i className="typewriter-caret" />
    </span>
  );
}

export function WalletIcon({ coin }: { coin: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
      {coin === 'SOL' ? (
        <path d="M6 3H31L26 9H1ZM1 13H26L31 19H6ZM6 23H31L26 29H1Z" />
      ) : coin === 'ETH' ? (
        <path d="M16 0L6 17L16 22L26 17ZM6 19L16 32L26 19L16 25Z" />
      ) : (
        <>
          <circle cx="16" cy="16" r="15" />
          <text
            transform={coin === 'BTC' ? 'rotate(12 16 16)' : 'skewX(-10)'}
            x={coin === 'BTC' ? 16 : 19}
            y="24"
            textAnchor="middle"
            fontFamily="Arial,sans-serif"
            fontSize="23"
            fontWeight="900"
            fill="#434343"
          >
            {coin === 'BTC' ? '₿' : 'Ł'}
          </text>
        </>
      )}
    </svg>
  );
}
export function DiscordRibbon() {
  return (
    <span className="rp-ribbon" aria-hidden>
      {[Zap, ShieldCheck, Headphones, Moon, Heart, Gem, Swords, Gamepad2, Star, Clock3, Sparkle].map(
        (Icon, i) => (
          <Icon
            key={i}
            size={15}
            fill="currentColor"
            style={{ color: ['#ffbc40', '#a284ff', '#ffda88', '#80a9f7', '#f481b4', '#f3c943'][i % 6] }}
          />
        )
      )}
    </span>
  );
}
