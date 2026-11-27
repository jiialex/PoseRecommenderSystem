import Link from "next/link";

export default function RecommendationsPage() {
  return (
    <main className="dashboard">
      <section className="dashboard-main">
        <div className="welcome">
          <div><p>Phase 2</p><h1>Recommendations</h1></div>
          <Link className="button" href="/dashboard">Back to dashboard</Link>
        </div>
        <article className="stat-card">
          <span>Coming next</span>
          <strong style={{ fontSize: 24 }}>Pose matching and personalized results</strong>
        </article>
      </section>
    </main>
  );
}
