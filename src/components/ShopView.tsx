import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, Code2, Coins, Crown, Gift, Receipt, Shield, Sparkles, Tag } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AvatarBorder,
  BorderRarity,
  Language,
  OrderRecord,
  SubscriptionPlan,
  UserEntitlement,
} from '../types';
import { RARITY_LABELS } from '../data/themes';
import { AvatarFrame } from './AvatarFrame';
import { TiltCard } from './TiltCard';
import { getAuthHeaders } from '../firebase';

interface ShopViewProps {
  borders: AvatarBorder[];
  plans: SubscriptionPlan[];
  entitlement: UserEntitlement | null;
  orders: OrderRecord[];
  previewAvatarUrl: string;
  activeHandle: string;
  initialBorderId?: string;
  currentUser: User | null;
  lang: Language;
  onRequireSignIn: () => Promise<User | null>;
  onEntitlementUpdated: (ent: UserEntitlement, order?: OrderRecord) => void;
  onEquipBorder: (borderId: string) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const SAMPLE_AVATARS = ['/assets/avatar-rez.jpg', '/assets/avatar-ilrksy.jpg', '/assets/avatar-nova.jpg'];

export const ShopView: React.FC<ShopViewProps> = ({
  borders,
  plans,
  entitlement,
  orders,
  previewAvatarUrl,
  activeHandle,
  initialBorderId,
  currentUser,
  lang,
  onRequireSignIn,
  onEntitlementUpdated,
  onEquipBorder,
  onToast,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialBorderId || 'angel_halo');
  const [rarityFilter, setRarityFilter] = useState<'all' | BorderRarity>('all');
  const [tryOnLight, setTryOnLight] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    if (initialBorderId) setSelectedId(initialBorderId);
  }, [initialBorderId]);

  const ownedSet = useMemo(
    () => new Set(entitlement?.ownedBorderIds || ['classic_ring', 'github_pulse']),
    [entitlement]
  );

  const activePlan = useMemo(
    () => plans.find((p) => p.id === (entitlement?.planId || 'starter_free')) || plans[0],
    [plans, entitlement]
  );

  const discountPct = activePlan?.borderDiscountPct || 0;
  const selectedBorder = borders.find((b) => b.id === selectedId) || borders[0];

  const getEffectivePrice = (border: AvatarBorder) => {
    if (!border) return 0;
    if (
      activePlan?.unlocksAllBorders ||
      border.includedInPlans?.includes(activePlan?.id || 'starter_free')
    ) {
      return 0;
    }
    return Math.max(0, Math.round(border.priceCoins * (1 - discountPct / 100)));
  };

  const filtered = useMemo(() => {
    if (rarityFilter === 'all') return borders;
    return borders.filter((b) => b.rarity === rarityFilter);
  }, [borders, rarityFilter]);

  const handlePurchase = async (border: AvatarBorder) => {
    let user = currentUser;
    if (!user) {
      user = await onRequireSignIn();
      if (!user) return;
    }

    setBusyId(border.id);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/shop/purchase', {
        method: 'POST',
        headers,
        body: JSON.stringify({ borderId: border.id, equipHandle: activeHandle }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Pembelian gagal');
      onEntitlementUpdated(data.entitlement, data.order);
      onEquipBorder(border.id);
      onToast(
        lang === 'ms'
          ? `Berjaya membuka kunci & memasang bingkai "${border.nameMs}"!`
          : `Unlocked & equipped "${border.name}" border!`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Purchase failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRedeem = async (mode: 'promo' | 'demo_topup') => {
    let user = currentUser;
    if (!user) {
      user = await onRequireSignIn();
      if (!user) return;
    }

    setRedeeming(true);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/wallet/redeem', {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode, code: promoCode }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal menebus kod');
      onEntitlementUpdated(data.entitlement, data.order);
      if (mode === 'promo') setPromoCode('');
      onToast(
        lang === 'ms'
          ? `+${data.order.coinsDelta} RipCoins dikreditkan ke dompet anda!`
          : `+${data.order.coinsDelta} RipCoins added to your wallet!`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Redemption failed', 'error');
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="container">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <h1 className="section-title" style={{ fontSize: '1.9rem' }}>
            {lang === 'ms' ? 'Butik Bingkai Avatar Premium' : 'Avatar Decorations Boutique'}
          </h1>
          <p className="section-sub">
            {lang === 'ms'
              ? 'Cuba kesemua 16 bingkai VFX beranimasi terus pada kad profil anda sebelum membeli.'
              : 'Preview all 16 animated VFX decorations on a live profile card before unlocking.'}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            borderRadius: 999,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <span className="wallet-chip" style={{ cursor: 'default' }}>
            <Coins size={14} /> {(entitlement?.coins ?? 500).toLocaleString()} RipCoins
          </span>
          {discountPct > 0 && (
            <span className="tag-chip" style={{ color: 'var(--emerald)' }}>
              <Tag size={12} /> {discountPct === 100 ? 'OG Free All' : `-${discountPct}% ${activePlan?.name}`}
            </span>
          )}
          <button className="btn btn-sm" onClick={() => handleRedeem('demo_topup')} disabled={redeeming}>
            +500 Coins
          </button>
        </div>
      </div>

      {/* LIVE COLLECTOR'S PROFILE CARD TRY-ON STAGE */}
      {selectedBorder && (
        <div className="tryon-stage">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className="rarity-tag"
                style={{ color: RARITY_LABELS[selectedBorder.rarity]?.color || 'var(--accent)' }}
              >
                {lang === 'ms'
                  ? RARITY_LABELS[selectedBorder.rarity]?.ms
                  : RARITY_LABELS[selectedBorder.rarity]?.en}
              </span>
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                VFX AVATAR DECORATION
              </span>
            </div>

            <h2 style={{ margin: 0, fontSize: '1.7rem', letterSpacing: '-0.03em' }}>
              {lang === 'ms' ? selectedBorder.nameMs : selectedBorder.name}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '50ch' }}>
              {lang === 'ms' ? selectedBorder.descriptionMs : selectedBorder.description}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 }}>
              {ownedSet.has(selectedBorder.id) || selectedBorder.priceCoins === 0 ? (
                <button
                  className="btn btn-emerald btn-lg"
                  onClick={() => {
                    onEquipBorder(selectedBorder.id);
                    onToast(
                      lang === 'ms'
                        ? `Bingkai "${selectedBorder.nameMs}" dipasang pada Studio Profil!`
                        : `"${selectedBorder.name}" equipped in Profile Studio!`,
                      'success'
                    );
                  }}
                >
                  <Check size={17} />
                  {lang === 'ms' ? 'Pasang di Studio' : 'Equip in Studio'}
                </button>
              ) : (
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => handlePurchase(selectedBorder)}
                  disabled={busyId === selectedBorder.id}
                >
                  <Sparkles size={16} />
                  {busyId === selectedBorder.id
                    ? '...'
                    : `${lang === 'ms' ? 'Beli & Pasang' : 'Unlock & Equip'} — ${getEffectivePrice(
                        selectedBorder
                      )} Coins`}
                </button>
              )}

              <button className="btn" onClick={() => setTryOnLight((v) => !v)}>
                {tryOnLight
                  ? lang === 'ms'
                    ? 'Latar Gelap'
                    : 'Dark Preview'
                  : lang === 'ms'
                    ? 'Latar Terang'
                    : 'Light Preview'}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 10 }}>
              <Gift size={14} style={{ color: 'var(--text-secondary)' }} />
              <input
                className="input mono"
                style={{ width: 175, padding: '6px 12px', fontSize: '0.78rem', borderRadius: 999 }}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Kod: ILRKSY2026"
              />
              <button
                className="btn btn-sm"
                onClick={() => handleRedeem('promo')}
                disabled={redeeming || !promoCode.trim()}
              >
                {lang === 'ms' ? 'Tebus' : 'Redeem'}
              </button>
              <span className="mono" style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                ILRKSY2026 · HALORIP · GITHUB
              </span>
            </div>
          </div>

          {/* Mini Live Profile Card Try-On */}
          <TiltCard
            className="p-card"
            maxTilt={7}
            style={{
              background: tryOnLight ? '#ffffff' : '#090b0f',
              color: tryOnLight ? '#0f172a' : '#f8fafc',
              borderColor: `${selectedBorder.accentHex}55`,
              boxShadow: `0 20px 55px rgba(0,0,0,0.5), 0 0 36px ${selectedBorder.accentHex}22`,
            }}
          >
            <div
              style={{
                height: 74,
                backgroundImage: 'url(/assets/banner-obsidian.jpg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(180deg, transparent, ${tryOnLight ? '#ffffff' : '#090b0f'})`,
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                padding: '0 22px 24px',
                marginTop: -46,
                position: 'relative',
                zIndex: 3,
              }}
            >
              <AvatarFrame
                src={previewAvatarUrl}
                alt={selectedBorder.name}
                borderId={selectedBorder.id}
                size={112}
                status="online"
              />
              <div className="username-sparkle-wrap">
                <strong className="fx-sparkle" style={{ fontSize: '1.22rem' }}>
                  {activeHandle || 'rez'}
                </strong>
                <span className="sparkle-mote m1">✦</span>
                <span className="sparkle-mote m2">✧</span>
              </div>
              <div className="badge-capsule">
                <span className="badge-glyph" data-tip="OG">
                  <Crown size={13} style={{ color: '#f59e0b' }} />
                </span>
                <span className="badge-glyph" data-tip="Pro">
                  <CheckCircle2 size={13} style={{ color: '#58a6ff' }} />
                </span>
                <span className="badge-glyph" data-tip="Dev">
                  <Code2 size={13} style={{ color: '#3fb950' }} />
                </span>
                <span className="badge-glyph" data-tip="Supporter">
                  <Shield size={13} style={{ color: '#94a3b8' }} />
                </span>
              </div>
              <div className="mono" style={{ fontSize: '0.74rem', opacity: 0.65 }}>
                rip.ilrksy.com/{activeHandle || 'rez'}
              </div>
            </div>
          </TiltCard>
        </div>
      )}

      {/* RARITY FILTERS */}
      <div className="filter-row" style={{ marginBottom: 20 }}>
        {(['all', 'common', 'rare', 'epic', 'legendary', 'mythic'] as const).map((rar) => (
          <button
            key={rar}
            className={`btn btn-sm ${rarityFilter === rar ? 'btn-primary' : ''}`}
            onClick={() => setRarityFilter(rar)}
          >
            {rar === 'all'
              ? lang === 'ms'
                ? `Semua (${borders.length})`
                : `All (${borders.length})`
              : lang === 'ms'
                ? RARITY_LABELS[rar].ms
                : RARITY_LABELS[rar].en}
          </button>
        ))}
      </div>

      {/* 16 BORDERS COLLECTOR GRID (Varied portraits + subtle rarity radial aura + 3D tilt!) */}
      <div className="shop-grid">
        {filtered.map((b, idx) => {
          const owned = ownedSet.has(b.id) || b.priceCoins === 0;
          const cost = getEffectivePrice(b);
          const rar = RARITY_LABELS[b.rarity] || RARITY_LABELS.common;
          const cardAvatar = SAMPLE_AVATARS[idx % SAMPLE_AVATARS.length];
          return (
            <TiltCard
              key={b.id}
              maxTilt={5.5}
              className={`border-shop-card ${selectedId === b.id ? 'selected' : ''}`}
              onClick={() => setSelectedId(b.id)}
              style={{
                background: `radial-gradient(circle at 50% 24%, ${b.accentHex}18 0%, transparent 56%), var(--bg-surface)`,
              }}
            >
              <span className="rarity-tag" style={{ color: rar.color }}>
                {lang === 'ms' ? rar.ms : rar.en}
              </span>
              <div style={{ padding: '10px 0 4px' }}>
                <AvatarFrame src={cardAvatar} alt={b.name} borderId={b.id} size={86} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '0.95rem' }}>
                  {lang === 'ms' ? b.nameMs : b.name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.77rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {lang === 'ms' ? b.descriptionMs : b.description}
                </p>
              </div>
              <div style={{ width: '100%', marginTop: 'auto', paddingTop: 8 }}>
                {owned ? (
                  <button
                    className="btn btn-sm"
                    style={{ width: '100%' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEquipBorder(b.id);
                      onToast(lang === 'ms' ? `Dipasang: ${b.nameMs}` : `Equipped: ${b.name}`, 'success');
                    }}
                  >
                    <Check size={13} /> {lang === 'ms' ? 'Dimiliki · Pasang' : 'Owned · Equip'}
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%' }}
                    disabled={busyId === b.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePurchase(b);
                    }}
                  >
                    <Coins size={13} />
                    {cost === 0
                      ? lang === 'ms'
                        ? 'Tuntut Percuma (Pelan)'
                        : 'Claim Included'
                      : `${cost} Coins (RM ${b.priceMyr})`}
                  </button>
                )}
              </div>
            </TiltCard>
          );
        })}
      </div>

      {/* RECENT RECEIPTS */}
      {orders.length > 0 && (
        <section style={{ marginTop: 42 }}>
          <h2 style={{ fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Receipt size={16} />
            {lang === 'ms' ? 'Sejarah Transaksi & Resit Anda' : 'Your Transaction & Receipt History'}
          </h2>
          <div className="p-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {orders.slice(0, 8).map((ord) => (
              <div
                key={ord.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-inset)',
                  fontSize: '0.82rem',
                }}
              >
                <div>
                  <strong>{ord.itemName}</strong>
                  <div className="mono" style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                    {new Date(ord.createdAt).toLocaleString()}
                  </div>
                </div>
                <span
                  className="mono"
                  style={{
                    fontWeight: 600,
                    color: ord.coinsDelta >= 0 ? 'var(--emerald)' : 'var(--amber)',
                  }}
                >
                  {ord.coinsDelta >= 0 ? `+${ord.coinsDelta}` : ord.coinsDelta} Coins
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
