"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PoseRecommendation = {
  id: string;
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
  photoCredit?: {
    name: string;
    profileUrl: string;
    photoUrl: string;
  };
};

type SavedRecommendation = {
  items: PoseRecommendation[];
  source?: "AI" | "Matched";
  people: number;
  preferences: Record<string, string>;
};

function PosePhoto({ pose, people }: { pose: PoseRecommendation; people: number }) {
  const [failed, setFailed] = useState(!pose.imageUrl);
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
      {pose.photoCredit && (
        <div className="pose-card__credit">
          Photo by <a href={pose.photoCredit.profileUrl} target="_blank" rel="noreferrer">{pose.photoCredit.name}</a>
          {" "}on <a href={pose.photoCredit.photoUrl} target="_blank" rel="noreferrer">Unsplash</a>
        </div>
      )}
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

  const preferenceLabels = saved
    ? [saved.preferences.occasion, saved.preferences.location, saved.preferences.mood, saved.preferences.style]
        .filter(Boolean)
        .map((value) => value.charAt(0).toUpperCase() + value.slice(1))
    : [];

  return (
    <main className="app-page">
      <header className="app-header">
        <Link className="brand" href="/">POSELY<span>.</span></Link>
        <nav><Link href="/recommend">Refine search</Link><Link href="/dashboard">Dashboard</Link></nav>
      </header>
      <section className="recommend-wrap recommendations-page">
        <div className="eyebrow">MATCHED FOR YOUR MOMENT</div>
        <h1>Your pose styles.</h1>
        {preferenceLabels.length > 0 && (
          <div className="result-preferences" aria-label="Selected preferences">
            {preferenceLabels.map((label) => <span key={label}>{label}</span>)}
          </div>
        )}

        {saved?.items.length ? (
          <div className="results">
            <div className="result-count">
              {saved.preferences.occasion
                ? `${saved.items.length} exact ${saved.preferences.occasion} ${saved.items.length === 1 ? "pose" : "poses"}`
                : `${saved.items.length} curated ${saved.items.length === 1 ? "pose" : "poses"}`
              } for {saved.people} {saved.people === 1 ? "person" : "people"}
              {saved.source === "AI" ? " · AI ranked" : " · Exact matching"}
            </div>
            <div className="recommendation-grid">
              {saved.items.map((pose, index) => (
                <article className="recommendation-card" key={pose.id}>
                  <PosePhoto pose={pose} people={saved.people} />
                  <div className="recommendation-card__body">
                    <div className="recommendation-number">STYLE {String(index + 1).padStart(2, "0")}</div>
                    <h2>{pose.name}</h2>
                    <p className="pose-card__description">{pose.description}</p>
                    <p className="pose-card__reason">{pose.reason}</p>
                    <div className="pose-guide">
                      <div><strong>Body position</strong><p>{pose.bodyPositioning}</p></div>
                      <div><strong>Hands</strong><p>{pose.handPlacement}</p></div>
                      <div><strong>Expression</strong><p>{pose.facialExpression}</p></div>
                      <div><strong>Camera</strong><p>{pose.cameraAngle}</p></div>
                      <div><strong>Photographer&apos;s tip</strong><p>{pose.tips}</p></div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="results-empty">
            <h2>No recommendations to show</h2>
            <p>Choose your occasion, outfit, location and style first, then generate a fresh set of poses.</p>
            <Link className="btn btn-dark" href="/recommend">Find my poses ↗</Link>
          </div>
        )}
      </section>
    </main>
  );
}
