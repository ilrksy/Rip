import React, { useState } from 'react';
import { Check, Crown, Globe, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language, OrderRecord, SubscriptionPlan, UserEntitlement } from '../types';
import { getAuthHeaders } from '../firebase';

interface PlansViewProps {
  plans: SubscriptionPlan[];
  entitlement: UserEntitlement | null;
  currentUser: User | null;
  lang: Language;
  onRequireSignIn: () => Promise<User | null>;
  onEntitlementUpdated: (ent: UserEntitlement, order?: OrderRecord) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const PlansView: React.FC<PlansViewProps> = ({
  plans,
  entitlement,
  currentUser,
  lang,
  onRequireSignIn,
  onEntitlementUpdated,
  onToast,
}) => {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const activePlanId = entitlement?.planId || 'starter_free';

  const handleActivate = async (plan: SubscriptionPlan) => {
    let user = currentUser;
    if (!user) {
      user = await onRequireSignIn();
      if (!user) return;
    }

    setBusyPlan(plan.id);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/subscriptions/activate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ planId: plan.id, billingCycle: cycle }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal mengaktifkan pelan');
      onEntitlementUpdated(data.entitlement, data.order);
      onToast(
        lang === 'ms'
          ? `Pelan ${plan.name} kini aktif! Bonus RipCoins & manfaat bingkai telah dibuka.`
          : `${plan.name} plan activated! Bonus RipCoins & border perks unlocked.`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Activation failed', 'error');
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <div className="container">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <h1 className="section-title" style={{ fontSize: '1.9rem' }}>
            {lang === 'ms' ? 'Pelan Langganan Fleksibel' : 'Flexible Subscription Tiers'}
          </h1>
          <p className="section-sub">
            {lang === 'ms'
              ? 'Pilih tahap kebebasan kustomisasi anda — daripada Starter percuma hingga OG Lifetime dengan semua bingkai avatar.'
              : 'Pick the level of creative control you want — from Starter free forever to OG Lifetime with every avatar border.'}
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 10,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            gap: 4,
          }}
        >
          <button
            className={`btn btn-sm ${cycle === 'monthly' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setCycle('monthly')}
          >
            {lang === 'ms' ? 'Bulanan' : 'Monthly'}
          </button>
          <button
            className={`btn btn-sm ${cycle === 'yearly' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setCycle('yearly')}
          >
            {lang === 'ms' ? 'Tahunan (Jimat ~30%)' : 'Yearly (Save ~30%)'}
          </button>
        </div>
      </div>

      <div className="plans-grid">
        {plans.map((plan) => {
          const isCurrent = activePlanId === plan.id;
          const isPopular = plan.id === 'pro_creator';
          const price = plan.isLifetime
            ? plan.priceMonthlyMyr
            : cycle === 'yearly'
              ? plan.priceYearlyMyr
              : plan.priceMonthlyMyr;
          const features = lang === 'ms' ? plan.featuresMs : plan.featuresEn;

          return (
            <div key={plan.id} className={`plan-card ${isPopular ? 'highlighted' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {plan.id === 'og_lifetime' && <Crown size={16} style={{ color: 'var(--amber)' }} />}
                  {lang === 'ms' ? plan.nameMs : plan.name}
                </strong>
                <span className="tag-chip mono">
                  {lang === 'ms' ? plan.badgeLabel : plan.badgeLabelEn}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {lang === 'ms' ? plan.descriptionMs : plan.description}
              </p>

              <div>
                <div className="plan-price">
                  {price === 0 ? 'RM 0' : `RM ${price}`}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    {plan.isLifetime
                      ? lang === 'ms'
                        ? ' / sekali bayar'
                        : ' / lifetime'
                      : price === 0
                        ? lang === 'ms'
                          ? ' / kekal'
                          : ' / forever'
                        : cycle === 'yearly'
                          ? lang === 'ms'
                            ? ' / tahun'
                            : ' / year'
                          : lang === 'ms'
                            ? ' / bulan'
                            : ' / mo'}
                  </span>
                </div>
                {plan.bonusCoins > 0 && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--emerald)', marginTop: 4 }}>
                    +{plan.bonusCoins.toLocaleString()} RipCoins {lang === 'ms' ? 'bonus' : 'included'}
                  </div>
                )}
              </div>

              <ul className="plan-features">
                {features.map((feat, i) => (
                  <li key={i}>
                    <Check size={15} style={{ color: 'var(--emerald)', flexShrink: 0, marginTop: 2 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                className={`btn ${isPopular ? 'btn-primary' : isCurrent ? 'btn-emerald' : ''}`}
                style={{ width: '100%', marginTop: 8 }}
                disabled={isCurrent || busyPlan === plan.id}
                onClick={() => handleActivate(plan)}
              >
                {busyPlan === plan.id ? (
                  '...'
                ) : isCurrent ? (
                  <>
                    <Check size={15} /> {lang === 'ms' ? 'Pelan Aktif Anda' : 'Current Plan'}
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    {plan.id === 'starter_free'
                      ? lang === 'ms'
                        ? 'Tukar ke Starter'
                        : 'Switch to Starter'
                      : lang === 'ms'
                        ? `Aktifkan ${plan.name}`
                        : `Activate ${plan.name}`}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* DOMAIN READINESS BANNER */}
      <section
        className="p-card"
        style={{
          marginTop: 40,
          padding: 24,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={18} style={{ color: 'var(--accent)' }} />
            {lang === 'ms' ? 'Sedia untuk Domain Custom rip.ilrksy.com' : 'Ready for Custom Domain rip.ilrksy.com'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {lang === 'ms'
              ? 'Semua pautan profil menggunakan laluan terus (/rez, /ilrksy, /nama-anda) bersama metadata OpenGraph dinamik supaya pautan yang dikongsi di Discord, X dan GitHub memaparkan tajuk serta keterangan profil anda secara automatik.'
              : 'Every profile resolves cleanly at root handle routes (/rez, /ilrksy, /your-handle) with dynamic OpenGraph metadata so links shared on Discord, X, and GitHub display rich custom previews.'}
          </p>
        </div>
        <pre className="readme-code" style={{ margin: 0 }}>{`CNAME  rip  ->  ghs.googlehosted.com`}</pre>
      </section>
    </div>
  );
};
