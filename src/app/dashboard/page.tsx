"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SessionUser = { id: string; email: string; fullName: string; role: string };

export default function DashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (response) => {
        if (!response.ok) throw new Error("unauthorized");
        const payload = await response.json();
        setUser(payload.data);
      })
      .catch(() => { window.location.href = "/login"; })
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  if (loading) return <main className="dashboard"><p style={{ padding: 40 }}>Loading…</p></main>;
  if (!user) return null;

  return (
    <main className="dashboard">
      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        <Link className="brand" href="/"><span className="brand-mark">P</span><span>POSELY <b>AI</b></span></Link>
        <div className="dashboard-links">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/recommendations">Recommendations</Link>
          <Link href="/favorites">Favorites</Link>
        </div>
        <button className="text-link" type="button" onClick={logout} style={{ border: 0, background: "transparent", cursor: "pointer" }}>Log out</button>
      </nav>
      <section className="dashboard-main">
        <div className="welcome">
          <div>
            <p>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
            <h1>Hello, {user.fullName || "photographer"}.</h1>
          </div>
          <Link className="button" href="/recommendations">Create recommendation <span>→</span></Link>
        </div>
        <div className="stat-grid">
          <article className="stat-card"><span>Current plan</span><strong>Free</strong></article>
          <article className="stat-card"><span>Saved favorites</span><strong>0</strong></article>
          <article className="stat-card"><span>Recommendations</span><strong>0</strong></article>
        </div>
      </section>
    </main>
  );
}
