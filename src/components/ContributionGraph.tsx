import React, { useMemo, useState } from 'react';
import type { Language } from '../types';

interface ContributionGraphProps {
  seed: number;
  lang: Language;
  weeks?: number;
}

export const ContributionGraph: React.FC<ContributionGraphProps> = ({
  seed,
  lang,
  weeks = 34,
}) => {
  const [hovered, setHovered] = useState<{ count: number; label: string } | null>(null);

  const { columns, total } = useMemo(() => {
    let s = (seed || 1337) % 2147483647;
    if (s <= 0) s += 2147483646;
    const nextRand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    const cols: { level: number; count: number; label: string }[][] = [];
    let sum = 0;
    const totalDays = weeks * 7;
    const now = new Date();

    for (let w = 0; w < weeks; w += 1) {
      const col: { level: number; count: number; label: string }[] = [];
      for (let d = 0; d < 7; d += 1) {
        const dayIdx = totalDays - 1 - (w * 7 + d);
        const r = nextRand();
        let level = 0;
        let count = 0;
        if (r > 0.85) {
          level = 4;
          count = 9 + Math.floor(nextRand() * 8);
        } else if (r > 0.67) {
          level = 3;
          count = 5 + Math.floor(nextRand() * 4);
        } else if (r > 0.46) {
          level = 2;
          count = 2 + Math.floor(nextRand() * 3);
        } else if (r > 0.28) {
          level = 1;
          count = 1;
        }
        sum += count;
        const dt = new Date(now.getTime() - dayIdx * 86400000);
        const label = dt.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-US', {
          day: 'numeric',
          month: 'short',
        });
        col.push({ level, count, label });
      }
      cols.push(col);
    }
    return { columns: cols, total: sum };
  }, [seed, weeks, lang]);

  return (
    <div style={{ width: '100%' }}>
      <div className="contrib-head">
        <span>
          <strong style={{ color: 'var(--text-primary)' }}>{total.toLocaleString()}</strong>{' '}
          {lang === 'ms' ? 'aktiviti tahun ini' : 'contributions this year'}
        </span>
        <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          {hovered
            ? `${hovered.count} ${lang === 'ms' ? 'komit pada' : 'commits on'} ${hovered.label}`
            : lang === 'ms'
              ? 'Graf Aktiviti GitHub'
              : 'GitHub Activity'}
        </span>
      </div>

      <div
        className="contrib-grid-fluid"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {columns.map((col, ci) => (
          <div key={ci} className="contrib-col">
            {col.map((c, di) => (
              <div
                key={di}
                className={`contrib-cell-fluid lvl-${c.level}`}
                onMouseEnter={() => setHovered({ count: c.count, label: c.label })}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="contrib-legend">
        <span>{lang === 'ms' ? 'Kurang' : 'Less'}</span>
        {[0, 1, 2, 3, 4].map((lvl) => (
          <span key={lvl} className={`contrib-swatch lvl-${lvl}`} />
        ))}
        <span>{lang === 'ms' ? 'Aktif' : 'More'}</span>
      </div>
    </div>
  );
};
