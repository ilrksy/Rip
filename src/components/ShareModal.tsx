import React, { useMemo, useState } from 'react';
import { Check, Copy, Globe, QrCode, Code2, X } from 'lucide-react';
import type { Language } from '../types';

interface ShareModalProps {
  handle: string;
  displayName: string;
  lang: Language;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  handle,
  displayName,
  lang,
  onClose,
}) => {
  const [tab, setTab] = useState<'share' | 'embed' | 'domain'>('share');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const canonicalUrl = `https://rip.ilrksy.com/${handle}`;
  const liveOriginUrl = `${window.location.origin}/${handle}`;
  const readmeSnippet = `[![${displayName} on rip.ilrksy.com](https://img.shields.io/badge/rip.ilrksy.com-${encodeURIComponent(
    handle
  )}-0d1117?style=for-the-badge&logo=github&logoColor=3fb950)](${canonicalUrl})`;

  // Deterministic geometric QR matrix visual seeded by handle
  const qrMatrix = useMemo(() => {
    const size = 15;
    let h = 2166136261;
    for (let i = 0; i < canonicalUrl.length; i += 1) {
      h ^= canonicalUrl.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const cells: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 5; y += 1) {
        for (let x = 0; x < 5; x += 1) {
          const border = x === 0 || y === 0 || x === 4 || y === 4;
          const center = x === 2 && y === 2;
          cells[oy + y][ox + x] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(size - 5, 0);
    drawFinder(0, size - 5);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const inFinder =
          (x < 6 && y < 6) || (x >= size - 6 && y < 6) || (x < 6 && y >= size - 6);
        if (inFinder) continue;
        h = Math.imul(h ^ (x * 31 + y * 17), 16777619);
        cells[y][x] = (h >>> 0) % 2 === 0;
      }
    }
    return cells;
  }, [canonicalUrl]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
              {lang === 'ms' ? `Kongsi rip.ilrksy.com/${handle}` : `Share rip.ilrksy.com/${handle}`}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {lang === 'ms'
                ? 'Salin pautan profil, lencana GitHub README atau tetapan DNS domain.'
                : 'Copy your profile link, GitHub README badge, or custom domain DNS records.'}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="studio-tabs" style={{ borderRadius: 10, marginBottom: 18 }}>
          <button className={`studio-tab ${tab === 'share' ? 'active' : ''}`} onClick={() => setTab('share')}>
            <QrCode size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {lang === 'ms' ? 'Pautan & QR' : 'Link & QR'}
          </button>
          <button className={`studio-tab ${tab === 'embed' ? 'active' : ''}`} onClick={() => setTab('embed')}>
            <Code2 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            GitHub README
          </button>
          <button className={`studio-tab ${tab === 'domain' ? 'active' : ''}`} onClick={() => setTab('domain')}>
            <Globe size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            rip.ilrksy.com DNS
          </button>
        </div>

        {tab === 'share' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: '#ffffff',
                  border: '1px solid var(--border-strong)',
                  flexShrink: 0,
                }}
              >
                <svg width="110" height="110" viewBox="0 0 15 15" shapeRendering="crispEdges">
                  {qrMatrix.map((row, y) =>
                    row.map((on, x) =>
                      on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0d1117" /> : null
                    )
                  )}
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="field">
                  <label>{lang === 'ms' ? 'URL Rasmi Domain' : 'Canonical Domain URL'}</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input className="input mono" value={canonicalUrl} readOnly />
                    <button className="btn btn-primary btn-sm" onClick={() => copyText('canon', canonicalUrl)}>
                      {copiedKey === 'canon' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
                <div className="field">
                  <label>{lang === 'ms' ? 'URL Langsung Semasa' : 'Active Live URL'}</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input className="input mono" value={liveOriginUrl} readOnly />
                    <button className="btn btn-sm" onClick={() => copyText('live', liveOriginUrl)}>
                      {copiedKey === 'live' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'embed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {lang === 'ms'
                ? 'Tampal kod Markdown ini di dalam fail README.md profil GitHub anda:'
                : 'Paste this Markdown snippet into your GitHub profile README.md:'}
            </p>
            <pre className="readme-code" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {readmeSnippet}
            </pre>
            <button className="btn btn-primary" onClick={() => copyText('md', readmeSnippet)}>
              {copiedKey === 'md' ? <Check size={15} /> : <Copy size={15} />}
              {copiedKey === 'md'
                ? lang === 'ms'
                  ? 'Kod Markdown Disalin!'
                  : 'Markdown Copied!'
                : lang === 'ms'
                  ? 'Salin Kod GitHub README'
                  : 'Copy GitHub README Badge'}
            </button>
          </div>
        )}

        {tab === 'domain' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <p style={{ margin: 0, lineHeight: 1.55 }}>
              {lang === 'ms'
                ? 'Untuk mengaktifkan subdomain rip.ilrksy.com pada pelayan awan anda, tambahkan rekod DNS berikut di pendaftar domain ilrksy.com (seperti Cloudflare):'
                : 'To serve this platform live on rip.ilrksy.com, point your DNS record at your ilrksy.com registrar (such as Cloudflare):'}
            </p>
            <pre className="readme-code">{`Type:  CNAME
Name:  rip
Value: ghs.googlehosted.com
TTL:   Auto (DNS Only during SSL verification)`}</pre>
            <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--text-muted)' }}>
              {lang === 'ms'
                ? 'Setelah disahkan, semua laluan /rez, /ilrksy, /studio, /shop dan /plans akan berfungsi secara automatik di bawah https://rip.ilrksy.com/.'
                : 'Once verified, every handle route (/rez, /ilrksy, /studio, /shop, /plans) resolves seamlessly under https://rip.ilrksy.com/.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
