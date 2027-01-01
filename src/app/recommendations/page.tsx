"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PoseRecommendation = {
  name: string;
  imageUrl: string;
  description: string;
  bodyPositioning: string;
  handPlacement: string;
  facialExpression: string;
  cameraAngle: string;
  tips: string;
  difficulty: string;
  reason: string;
  styles?: string;
  photoUrl?: string;
  photoCredit?: {
    name: string;
    profileUrl: string;
    photoUrl: string;
  };
};

type SavedRecommendation = {
  items: PoseRecommendation[];
  usage?: {
    planCode: string;
    planName: string;
    used: number;
    limit: number;
    remaining: number;
  };
};

function isSupportedImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && (
        url.hostname === "pixabay.com"
        || url.hostname.endsWith(".pixabay.com")
        || url.hostname === "images.unsplash.com"
      );
  } catch {
    return false;
  }
}

function PosePhoto({ pose }: { pose: PoseRecommendation }) {
  const [failed, setFailed] = useState(!isSupportedImageUrl(pose.imageUrl));
  if (failed) return null;

  return (
    <>
      <div className="pose-card__visual">
        <img src={pose.imageUrl} alt={`Pose example: ${pose.name}`} loading="lazy" onError={() => setFailed(true)} />
        <div className="pose-card__meta">
          <span>{pose.difficulty.toLowerCase()} pose</span>
        </div>
      </div>
      {pose.photoCredit && (
        <p className="pose-photo-credit">
          Photo by <a href={pose.photoCredit.profileUrl} target="_blank" rel="noreferrer">{pose.photoCredit.name}</a>
          {' '}on <a href={pose.photoCredit.photoUrl} target="_blank" rel="noreferrer">Unsplash</a>
        </p>
      )}
      {!pose.photoCredit && pose.photoUrl && (
        <p className="pose-photo-credit">
          <a href={pose.photoUrl} target="_blank" rel="noreferrer">View image on Pixabay</a>
        </p>
      )}
    </>
  );
}

export default function RecommendationsPage() {
  const [saved, setSaved] = useState<SavedRecommendation | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("posely_recommendation");
      setSaved(stored ? JSON.parse(stored) : null);
    } catch {
      setSaved(null);
    }
  }, []);

  const inspirationItems = saved?.items.filter(
    (pose) => isSupportedImageUrl(pose.imageUrl),
  ) ?? [];

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">POSELY<span>.</span></Link>
        <nav><Link href="/recommend" aria-label="Back to pose preferences">← Back</Link><Link href="/dashboard">Dashboard</Link></nav>
      </header>
      <section className="recommend-wrap recommendations-page">
        {saved?.usage && (
          <p className="dashboard-sub">
            {saved.usage.planCode === 'FREE'
              ? `Free plan: ${saved.usage.used} of ${saved.usage.limit} recommendations used in the last 24 hours. ${saved.usage.remaining} remaining.`
              : `${saved.usage.planName}: ${saved.usage.used} of ${saved.usage.limit} recommendations used in the last 24 hours.`}
            {saved.usage.planCode === 'FREE' && (
              <> <Link href="/premium">Upgrade to Pro for more ↗</Link></>
            )}
          </p>
        )}
        {inspirationItems.length ? (
          <div
            className="recommendation-grid"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
          >
            {inspirationItems.map((pose) => (
              <article className="recommendation-card" key={pose.imageUrl}>
                <PosePhoto pose={pose} />
                <div className="recommendation-card__body">
                  <h2>{pose.name}</h2>
                  <p>{pose.description}</p>
                  <p><strong>How to pose:</strong> {pose.bodyPositioning}</p>
                  {pose.handPlacement && <p><strong>Hands:</strong> {pose.handPlacement}</p>}
                  {pose.reason && <p>{pose.reason}</p>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="results-empty">
            <h2>No inspiration images found</h2>
            <p>Set PIXABAY_API_KEY or UNSPLASH_ACCESS_KEY in backend/.env to search for relevant photos.</p>
            <Link className="btn btn-dark" href="/recommend">Find my poses ↗</Link>
          </div>
        )}
      </section>
    </main>
  );
}
