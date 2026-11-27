import Link from "next/link";

export default function FavoritesPage() {
  return (
    <main className="dashboard">
      <section className="dashboard-main">
        <div className="welcome">
          <div><p>Phase 2</p><h1>Favorites</h1></div>
          <Link className="button" href="/dashboard">Back to dashboard</Link>
        </div>
        <article className="stat-card">
          <span>Coming next</span>
          <strong style={{ fontSize: 24 }}>A saved collection of poses you love</strong>
        </article>
      </section>
    </main>
  );
}
