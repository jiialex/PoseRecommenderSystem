'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import styles from './premium.module.css';

type PricingPlan = {
  id: string;
  code: string;
  name: string;
  price: number;
  currency: string;
  intervalDays: number;
  features: string[];
  dailyRecommendations: number;
};

type CurrentPlan = {
  planCode: string;
  planName: string;
  expiresAt: string | null;
};

function priceLabel(plan: PricingPlan) {
  if (plan.price === 0) return 'Free';
  return `${plan.price.toLocaleString()} ${plan.currency}`;
}

export default function PremiumPage() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<CurrentPlan | null>(null);
  const [taxPercent, setTaxPercent] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPlanError, setCurrentPlanError] = useState('');

  useEffect(() => {
    let active = true;

    api('/api/v1/plans/pricing')
      .then((response) => {
        if (!Array.isArray(response.plans) || typeof response.taxPercent !== 'number') {
          throw new Error('The plan list is not available right now.');
        }
        if (active) {
          setPlans(response.plans);
          setTaxPercent(response.taxPercent);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load plans.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (localStorage.getItem('posely_token')) {
      api('/api/v1/payments/current')
        .then((plan) => {
          if (active) setCurrentPlan(plan);
        })
        .catch((requestError) => {
          if (active) {
            setCurrentPlanError(
              requestError instanceof Error ? requestError.message : 'Could not load your current plan.',
            );
          }
        });
    }

    return () => {
      active = false;
    };
  }, []);

  function chooseFreePlan() {
    window.location.assign(localStorage.getItem('posely_token') ? '/dashboard' : '/register');
  }

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">
          POSELY<span>.</span>
        </Link>
        <nav><Link href="/">Home</Link></nav>
      </header>

      <section className={styles.content}>
        <Link className={styles.back} href="/">← Back home</Link>
        <div className={styles.heading}>
          <div className="eyebrow">Plans for every picture</div>
          <h1>Choose your plan.</h1>
          <p>Free to start. Upgrade for more recommendations and personalized inspiration.</p>
        </div>

        {loading && <p className={styles.notice}>Loading current plans…</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {currentPlanError && <p className="auth-error" role="alert">{currentPlanError}</p>}
        {currentPlan && (
          <p className={styles.currentPlan} aria-live="polite">
            Your current plan: <strong>{currentPlan.planName}</strong>
          </p>
        )}

        {!loading && !error && (
          <>
            <div className={styles.plansGrid}>
              {plans.map((plan) => {
                const isCurrent = currentPlan?.planCode === plan.code;
                const isFree = plan.code === 'FREE';
                const interval = plan.intervalDays >= 360 ? 'year' : 'month';
                const features = plan.features.filter(
                  (feature) => !/recommendations every 24 hours/i.test(feature),
                );

                return (
                  <article
                    className={`${styles.planCard} ${plan.code !== 'FREE' ? styles.paidPlan : ''}`}
                    key={plan.code}
                  >
                    {isCurrent && <span className={styles.currentBadge}>Current plan</span>}
                    {!isCurrent && plan.code === 'PRO' && <span className={styles.popularBadge}>Recommended</span>}
                    <div className="eyebrow">{isFree ? 'Get started' : interval === 'year' ? 'One-time · 365 days' : 'One-time · 30 days'}</div>
                    <h2>{plan.name}</h2>
                    {!isFree && (
                      <p className={styles.price}>
                        {priceLabel(plan)}
                        <small> / {interval}</small>
                      </p>
                    )}
                    <p className={styles.limit}>
                      {plan.dailyRecommendations} recommendations every 24 hours
                    </p>
                    <ul>
                      {features.map((feature) => <li key={feature}>{feature}</li>)}
                    </ul>
                    {isCurrent ? (
                      <button className="btn btn-light" type="button" disabled>
                        Current plan
                      </button>
                    ) : isFree ? (
                      <button className="btn btn-light" type="button" onClick={chooseFreePlan}>
                        Start free
                      </button>
                    ) : (
                      <Link className={plan.code === 'PRO' ? 'btn btn-bronze' : 'btn btn-dark'} href={`/checkout?plan=${plan.code}`}>
                        Choose {plan.name}
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
            {taxPercent !== null && (
              <p className={styles.taxNote}>
                Prices are stored in the plan catalog. {taxPercent}% tax is calculated at checkout.
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
