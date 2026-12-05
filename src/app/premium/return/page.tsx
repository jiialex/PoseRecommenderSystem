'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import styles from '../premium.module.css';

type PaymentStatus = 'checking' | 'success' | 'pending' | 'failed' | 'error' | 'sign-in';

export default function PremiumReturnPage() {
  const [txRef, setTxRef] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<PaymentStatus>('checking');
  const [message, setMessage] = useState('');
  const [planName, setPlanName] = useState('your plan');
  const [planCode, setPlanCode] = useState('');

  useEffect(() => {
    setTxRef(new URLSearchParams(window.location.search).get('tx_ref'));
    setLoaded(true);
  }, []);

  const verifyPayment = useCallback(async () => {
    if (!loaded) return;
    if (!txRef) {
      setStatus('error');
      setMessage('The transaction reference is missing.');
      return;
    }
    if (!localStorage.getItem('posely_token')) {
      setStatus('sign-in');
      return;
    }

    setStatus('checking');
    setMessage('');
    try {
      const result = await api(`/api/v1/payments/verify?tx_ref=${encodeURIComponent(txRef)}`);
      if (typeof result.planCode === 'string') setPlanCode(result.planCode);
      if (result.status === 'SUCCESS') {
        setPlanName(result.planName || 'your plan');
        setStatus('success');
      } else if (result.status === 'PENDING') {
        setStatus('pending');
      } else {
        setStatus('failed');
      }
    } catch (verificationError) {
      setStatus('error');
      setMessage(
        verificationError instanceof Error
          ? verificationError.message
          : 'Unable to verify this payment. Please try again.',
      );
    }
  }, [loaded, txRef]);

  useEffect(() => {
    void verifyPayment();
  }, [verifyPayment]);

  const signInUrl = `/login?next=${encodeURIComponent(`/premium/return${txRef ? `?tx_ref=${txRef}` : ''}`)}`;

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">
          POSELY<span>.</span>
        </Link>
        <nav><Link href="/">Home</Link></nav>
      </header>
      <section className={styles.content}>
        <div className={styles.returnPanel}>
          {status === 'checking' && <>
            <div className="eyebrow">Payment confirmation</div>
            <h1>Verifying your payment…</h1>
            <p>We’re checking the transaction securely with Chapa.</p>
          </>}
          {status === 'success' && <>
            <div className="eyebrow">Payment confirmed</div>
            <h1>You’re on {planName}.</h1>
            <p>Your subscription is active. Enjoy your expanded pose inspiration.</p>
            <Link className="btn btn-dark" href="/dashboard">Go to your account</Link>
          </>}
          {status === 'pending' && <>
            <div className="eyebrow">Payment processing</div>
            <h1>Your payment is not confirmed yet.</h1>
            <p>Chapa has not confirmed this transaction. Check again in a moment.</p>
            <button className="btn btn-dark" type="button" onClick={verifyPayment}>Check payment again</button>
          </>}
          {status === 'failed' && <>
            <div className="eyebrow">Payment not completed</div>
            <h1>Your plan has not been activated.</h1>
            <p>If you completed payment, check again. Otherwise, you can retry checkout.</p>
            <Link className="btn btn-dark" href={planCode ? `/checkout?plan=${planCode}` : '/premium'}>Try again</Link>
          </>}
          {status === 'sign-in' && <>
            <div className="eyebrow">Sign in to continue</div>
            <h1>Confirm your purchase.</h1>
            <p>Sign in with the account used to start this payment so we can verify it.</p>
            <Link className="btn btn-dark" href={signInUrl}>Sign in</Link>
          </>}
          {status === 'error' && <>
            <div className="eyebrow">Could not verify</div>
            <h1>We couldn’t confirm this payment.</h1>
            <p role="alert">{message}</p>
            {txRef && <button className="btn btn-dark" type="button" onClick={verifyPayment}>Try again</button>}
            <Link className={styles.returnLink} href={signInUrl}>Sign in and return</Link>
          </>}
        </div>
      </section>
    </main>
  );
}
