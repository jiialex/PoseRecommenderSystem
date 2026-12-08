"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PoseRecommendation = {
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

function isPixabayUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && (url.hostname === "pixabay.com" || url.hostname.endsWith(".pixabay.com"));
  } catch {
    return false;
  }
}

function PosePhoto({ pose }: { pose: PoseRecommendation }) {
  const [failed, setFailed] = useState(
    !isPixabayUrl(pose.imageUrl) || !isPixabayUrl(pose.photoUrl),
  );
  if (failed) return null;

  return (
    <div className="pose-card__visual">
      {failed ? (
        <div className="pose-card__missing" role="img" aria-label={`Photo unavailable for ${pose.name}`}>
          <strong>Pose guide</strong>
          <span>{pose.name}</span>
        </div>
      ) : (
        <img src={pose.imageUrl} alt={`Pose example: ${pose.name}`} loading="lazy" onError={() => setFailed(true)} />
      )}
      <div className="pose-card__meta">
        <span>{people} {people === 1 ? "person" : "people"}</span>
        <span>{pose.difficulty.toLowerCase()} pose</span>
      </div>
    </div>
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

  const pixabayItems = saved?.items.filter(
    (pose) => isPixabayUrl(pose.imageUrl) && isPixabayUrl(pose.photoUrl),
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
        {pixabayItems.length ? (
          <div
            className="recommendation-grid"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
          >
            {pixabayItems.map((pose) => (
              <article className="recommendation-card" key={pose.imageUrl}>
                <PosePhoto pose={pose} />
              </article>
            ))}
          </div>
        ) : (
          <div className="results-empty">
            <h2>No Pixabay images found</h2>
            <Link className="btn btn-dark" href="/recommend">Find my poses ↗</Link>
          </div>
        )}
      </section>
    </main>
  );
}
