'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import styles from './checkout.module.css';

type CheckoutPlan = {
  code: string;
  name: string;
  price: number;
  currency: string;
  intervalDays: number;
  dailyRecommendations: number;
};

function money(amount: number, currency: string) {
  return `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

export default function CheckoutPage() {
  const [plan, setPlan] = useState<CheckoutPlan | null>(null);
  const [taxPercent, setTaxPercent] = useState(5);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [receiptEmail, setReceiptEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const planCode = new URLSearchParams(window.location.search).get('plan');

    try {
      const profile = JSON.parse(localStorage.getItem('posely_user') || '{}');
      const nameParts = typeof profile.fullName === 'string'
        ? profile.fullName.trim().split(/\s+/).filter(Boolean)
        : [];
      setFirstName(nameParts[0] || '');
      setLastName(nameParts.slice(1).join(' '));
      setReceiptEmail(typeof profile.email === 'string' ? profile.email : '');
    } catch {
      setError('Enter your payment details below to continue.');
    }

    if (!planCode) {
      setError('Choose a paid plan before checkout.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    api('/api/v1/plans/pricing')
      .then((response) => {
        if (!Array.isArray(response.plans) || typeof response.taxPercent !== 'number') {
          throw new Error('Plan pricing is unavailable right now.');
        }
        const selected = response.plans.find(
          (item: CheckoutPlan) => item.code === planCode && item.price > 0,
        );
        if (!selected) throw new Error('That paid plan is not available.');
        if (active) {
          setPlan(selected);
          setTaxPercent(response.taxPercent);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load checkout.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan) return;

    if (!localStorage.getItem('posely_token')) {
      router.push(`/login?next=${encodeURIComponent(`/checkout?plan=${plan.code}`)}`);
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await api('/api/v1/payments/initialize', {
        method: 'POST',
        body: JSON.stringify({ planCode: plan.code, firstName, lastName, receiptEmail }),
      });
      if (typeof result.checkoutUrl !== 'string') {
        throw new Error('Chapa did not return a checkout link. Please try again.');
      }
      const checkoutUrl = new URL(result.checkoutUrl);
      if (checkoutUrl.protocol !== 'https:' || checkoutUrl.hostname !== 'checkout.chapa.co') {
        throw new Error('Chapa returned an invalid checkout link.');
      }
      window.location.assign(checkoutUrl.toString());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to start checkout. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  const subtotal = plan?.price ?? 0;
  const taxAmount = Math.round(subtotal * taxPercent) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">POSELY<span>.</span></Link>
        <nav><Link href="/premium">Plans</Link></nav>
      </header>

      <section className={styles.page}>
        <Link className={styles.back} href="/premium">← Back to plans</Link>
        <div className={styles.heading}>
          <div className="eyebrow">Secure checkout</div>
          <h1>Complete your upgrade.</h1>
          <p>Your plan is activated after Chapa confirms payment.</p>
        </div>

        {loading && <p className={styles.notice}>Loading your selected plan…</p>}
        {!loading && !plan && (
          <div className={styles.errorPanel}>
            <p className="auth-error" role="alert">{error}</p>
            <Link className="btn btn-dark" href="/premium">View available plans</Link>
          </div>
        )}

        {plan && (
          <form className={styles.layout} onSubmit={submit}>
            <section className={styles.formCard}>
              <div className="eyebrow">Receipt details</div>
              <h2>Who is paying?</h2>
              <div className={styles.nameFields}>
                <div className={styles.field}>
                  <label htmlFor="first-name">First name</label>
                  <input
                    id="first-name"
                    name="firstName"
                    autoComplete="given-name"
                    maxLength={80}
                    required
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="last-name">Last name</label>
                  <input
                    id="last-name"
                    name="lastName"
                    autoComplete="family-name"
                    maxLength={80}
                    required
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                  />
                </div>
              </div>
              <div className={styles.field}>
                <label htmlFor="receipt-email">Receipt email</label>
                <input
                  id="receipt-email"
                  name="receiptEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={receiptEmail}
                  onChange={(event) => setReceiptEmail(event.target.value)}
                />
              </div>

              <fieldset className={styles.paymentMethods}>
                <legend>Payment method</legend>
                <p>Choose your preferred method on Chapa&apos;s secure checkout page.</p>
                <div className={styles.methodOptions}>
                  <span>Telebirr</span>
                  <span>CBE Birr</span>
                  <span>Card / PayPal</span>
                </div>
              </fieldset>
            </section>

            <aside className={styles.orderCard}>
              <div className="eyebrow">Order summary</div>
              <h2>{plan.name}</h2>
              <p>{plan.intervalDays >= 360 ? '365-day access' : '30-day access'} · {plan.dailyRecommendations} recommendations every 24 hours</p>
              <div className={styles.priceLine}>
                <span>Plan price</span>
                <strong>{money(subtotal, plan.currency)}</strong>
              </div>
              <div className={styles.priceLine}>
                <span>Tax ({taxPercent}%)</span>
                <strong>{money(taxAmount, plan.currency)}</strong>
              </div>
              <div className={`${styles.priceLine} ${styles.totalLine}`}>
                <span>Total due</span>
                <strong>{money(total, plan.currency)}</strong>
              </div>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="btn btn-bronze" type="submit" disabled={busy}>
                {busy ? 'Connecting to Chapa…' : `Pay ${money(total, plan.currency)}`}
              </button>
              <small className={styles.secureNote}>
                Payment details are entered securely on Chapa. This purchase is a prepaid term and does not auto-renew.
              </small>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
