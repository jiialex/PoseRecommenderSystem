'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

type PreferenceKey = 'occasion' | 'subject' | 'outfit' | 'location' | 'mood' | 'style' | 'gender' | 'interest';
type PreferenceValues = Partial<Record<PreferenceKey, string>> & { people: string };

const fields: Array<{ key: PreferenceKey; label: string; options: string[] }> = [
  { key: 'occasion', label: 'Occasion', options: ['Birthday', 'Wedding', 'Graduation', 'Celebration', 'Anniversary', 'Bridal Shower', 'Baby Shower', 'Baby Shoot', 'Casual', 'Professional', 'Fashion'] },
  { key: 'subject', label: 'Who is in the photo?', options: ['Individual', 'Children', 'Couple', 'Friends', 'Family', 'Group'] },
  { key: 'outfit', label: 'Outfit', options: ['Casual', 'Formal', 'Traditional', 'Fashion', 'Business', 'Streetwear', 'Sportswear', 'Activewear', 'Evening Wear', 'Wedding Attire', 'Uniform'] },
  { key: 'location', label: 'Location', options: ['Studio', 'Indoor', 'Outdoor', 'Garden', 'Urban', 'Beach', 'Park', 'Home', 'Street', 'Office', 'Campus', 'Restaurant', 'Rooftop', 'Forest', 'Countryside', 'Landmark'] },
  { key: 'mood', label: 'Mood', options: ['Confident', 'Romantic', 'Elegant', 'Natural', 'Creative', 'Joyful'] },
  { key: 'style', label: 'Photography style', options: ['Minimalist', 'Editorial', 'Romantic', 'Natural', 'Cinematic'] },
];

export default function Recommend() {
  const [values, setValues] = useState<PreferenceValues>({ people: '1' });
  const [error, setError] = useState('');
  const [limitReached, setLimitReached] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLimitReached(false);
    if (!localStorage.getItem('posely_token')) {
      router.push('/login');
      return;
    }

    const people = Number(values.people);
    if (!Number.isInteger(people) || people < 1 || people > 20) {
      setError('Enter a whole number of people between 1 and 20.');
      return;
    }
    if (values.subject === 'individual' && !values.gender) {
      setError('Choose female or male for an individual photo.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const response = await api('/api/v1/recommendations', {
        method: 'POST',
        body: JSON.stringify({ ...values, people }),
      });
      sessionStorage.setItem('posely_recommendation', JSON.stringify({
        items: Array.isArray(response.images) ? response.images : [],
        usage: response.usage,
      }));
      router.push('/recommendations');
    } catch (requestError) {
      const message = requestError instanceof Error
        ? requestError.message
        : 'Could not load pose recommendations.';
      setError(message);
      setLimitReached(message.toLowerCase().includes('limit'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">POSELY<span>.</span></Link>
        <nav><Link href="/dashboard">Dashboard</Link><Link href="/">Home</Link></nav>
      </header>
      <section className="recommend-wrap">
        <div className="eyebrow">A FEW DETAILS, A BETTER MATCH</div>
        <h1>Let&apos;s find your pose.</h1>
        <p>Tell us a little about the photo you&apos;re planning. We&apos;ll match your preferences with practical pose ideas.</p>
        <form className="preference-form" onSubmit={submit}>
          {fields.map(({ key, label, options }) => (
            <div className="preference-field" key={key}>
              <label>{label}</label>
              <div className="choice-list">
                {options.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={values[key] === option.toLowerCase() ? 'choice selected' : 'choice'}
                    aria-pressed={values[key] === option.toLowerCase()}
                    onClick={() => setValues((current) => ({
                      ...current,
                      [key]: option.toLowerCase(),
                      ...(key === 'subject'
                        ? {
                            people: String(option === 'Individual' || option === 'Children' ? 1 : option === 'Couple' ? 2 : option === 'Friends' ? 3 : option === 'Family' ? 4 : 5),
                            gender: option === 'Individual' ? current.gender || '' : '',
                          }
                        : {}),
                    }))}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {key === 'subject' && values.subject === 'individual' && (
                <div className="preference-field">
                  <label>Gender for image search</label>
                  <div className="choice-list">
                    {['Female', 'Male'].map((gender) => (
                      <button
                        type="button"
                        key={gender}
                        className={values.gender === gender.toLowerCase() ? 'choice selected' : 'choice'}
                        aria-pressed={values.gender === gender.toLowerCase()}
                        onClick={() => setValues((current) => ({ ...current, gender: gender.toLowerCase() }))}
                      >
                        {gender}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className="preference-field">
            <label htmlFor="interest">Interests</label>
            <input
              id="interest"
              maxLength={80}
              value={values.interest || ''}
              onChange={(event) => setValues((current) => ({ ...current, interest: event.target.value }))}
              placeholder="e.g. travel, music, sports, or nature"
            />
          </div>
          <div className="preference-field">
            <label htmlFor="people-count">Number of people</label>
            <input id="people-count" type="number" min="1" max="20" step="1" value={values.people} onChange={(event) => setValues({ ...values, people: event.target.value })} />
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {limitReached && (
            <Link className="btn btn-bronze" href="/premium">
              Upgrade to Pro for more recommendations ↗
            </Link>
          )}
          <button className="btn btn-dark" disabled={busy}>{busy ? 'Finding your matches…' : 'Find my poses ↗'}</button>
        </form>
      </section>
    </main>
  );
}
