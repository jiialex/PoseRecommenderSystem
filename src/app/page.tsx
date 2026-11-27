import Link from "next/link";

const features = [
  { number: "01", title: "Tell us the moment", text: "Choose your occasion, subjects, setting and style." },
  { number: "02", title: "Get matched poses", text: "Receive relevant ideas ranked for your exact scene." },
  { number: "03", title: "Capture confidently", text: "Follow clear positioning, lighting and camera guidance." },
];

export default function Home() {
  return (
    <main>
      <nav className="nav-shell" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="POSELY AI home">
          <span className="brand-mark">P</span>
          <span>POSELY <b>AI</b></span>
        </Link>
        <div className="nav-actions">
          <Link className="nav-login" href="/login">Log in</Link>
          <Link className="button button-small" href="/register">Get started</Link>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /> AI-POWERED PHOTO ASSISTANT</div>
          <h1>Every moment deserves the <em>perfect pose.</em></h1>
          <p className="hero-text">Personalized photography poses shaped around your people, place, outfit and vision.</p>
          <div className="hero-actions">
            <Link className="button" href="/register">Find my pose <span aria-hidden="true">→</span></Link>
            <Link className="text-link" href="/login">Explore poses <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="trust-row">
            <span className="avatars"><i>J</i><i>M</i><i>A</i></span>
            <span><strong>Built for every kind of moment</strong><small>Weddings · Portraits · Events</small></span>
          </div>
        </div>

        <div className="hero-visual" aria-label="Photography preview">
          <div className="photo-card photo-back">
            <div className="photo-gradient gradient-two" />
          </div>
          <div className="photo-card photo-main">
            <div className="photo-gradient gradient-one">
              <div className="pose-line" />
            </div>
            <div className="pose-label">
              <span>01</span>
              <div><small>Recommended for you</small><strong>Elegant Over-Shoulder</strong></div>
            </div>
          </div>
          <div className="floating-chip chip-top"><span>✦</span> AI matched</div>
          <div className="floating-chip chip-bottom"><span>●</span> Easy to capture</div>
        </div>
      </section>

      <section className="how-section">
        <div className="section-heading">
          <div><span className="eyebrow-line" /> HOW IT WORKS</div>
          <h2>Your best shot, made simpler.</h2>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <span>{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
