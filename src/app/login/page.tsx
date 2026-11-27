"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Unable to log in.");
      window.location.href = "/dashboard";
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to log in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" href="/">
          <span className="brand-mark">P</span>
          <span>POSELY <b>AI</b></span>
        </Link>
        <div className="auth-copy">
          <blockquote>Every great photograph begins with a great connection.</blockquote>
          <p>Find the pose that lets your personality, story and moment shine.</p>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="auth-card">
          <h1>Welcome back</h1>
          <p>Log in to continue creating memorable photos.</p>
          <form className="form-stack" onSubmit={submit}>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Your password" required />
            </div>
            <button className="button auth-submit" type="submit" disabled={loading}>
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>
          <p className="auth-switch">New to POSELY AI? <Link href="/register">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
