
"use client";
import { useMemo, useState } from "react";

const categories = [
  {name:"Portraits",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=650&q=85"},
  {name:"Couples",image:"https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=650&q=85"},
  {name:"Graduation",image:"https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=650&q=85"},
  {name:"Fashion",image:"https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=650&q=85"},
  {name:"Friends",image:"https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=650&q=85"}
];
const poses = [
 {name:"The Quiet Confidence",type:"Portrait",level:"Easy",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85",desc:"Relaxed posture, natural light"},
 {name:"Golden Hour Walk",type:"Couples",level:"Easy",image:"https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=85",desc:"A candid moment in motion"},
 {name:"The Graduate",type:"Graduation",level:"Medium",image:"https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=700&q=85",desc:"Celebrate the milestone"},
 {name:"Editorial Stance",type:"Fashion",level:"Medium",image:"https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=700&q=85",desc:"Strong lines and clean framing"},
 {name:"The In-between",type:"Friends",level:"Easy",image:"https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=85",desc:"Movement over perfection"},
 {name:"Soft Portrait",type:"Portrait",level:"Easy",image:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=85",desc:"Gentle expression, soft shoulders"},
 {name:"Together, Naturally",type:"Couples",level:"Easy",image:"https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=85",desc:"Close, connected, effortless"},
 {name:"Modern Muse",type:"Fashion",level:"Advanced",image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=85",desc:"A confident fashion-forward pose"}
];
const filters=["All","Portrait","Couples","Graduation","Fashion","Friends"];
export default function Home(){
 const [filter,setFilter]=useState("All"),[saved,setSaved]=useState<number[]>([]),[menu,setMenu]=useState(false),[email,setEmail]=useState("");
 const shown=useMemo(()=>filter==="All"?poses:poses.filter(p=>p.type===filter),[filter]);
 const toggle=(i:number)=>setSaved(s=>s.includes(i)?s.filter(x=>x!==i):[...s,i]);
 return <main className="site-shell">
  <header className="topbar"><a className="brand" href="#">POSELY<span>.</span></a>
   <nav className="navlinks"><a href="#home">Home</a><a href="#explore">Explore poses</a><a href="#how">How it works</a><a href="#pricing">Pricing</a></nav>
   <div className="nav-actions"><a className="btn btn-light" href="/login">Sign in</a><a className="btn btn-dark" href="/register">Get started <span>↗</span></a></div>
   <button className="menu-toggle" aria-label="Toggle menu" onClick={()=>setMenu(!menu)}>{menu?"×":"☰"}</button>
   {menu&&<nav className="mobile-menu"><a onClick={()=>setMenu(false)} href="#home">Home</a><a onClick={()=>setMenu(false)} href="#explore">Explore poses</a><a onClick={()=>setMenu(false)} href="#how">How it works</a><a onClick={()=>setMenu(false)} href="#pricing">Pricing</a><a onClick={()=>setMenu(false)} href="/register">Get started</a></nav>}
  </header>
  <section className="hero" id="home"><div><div className="eyebrow">The art of being photographed</div><h1>Your perfect<br/>pose starts <em>here.</em></h1><p className="hero-copy">Feel confident in front of every camera. Discover thoughtful pose ideas tailored to your style, your story, and the moment you want to remember.</p><div className="hero-actions"><a className="btn btn-dark" href="/register">Find my pose <span>↗</span></a><a className="btn btn-light" href="#explore">Explore gallery</a></div><div className="hero-note">PERSONALIZED INSPIRATION · EVERY BODY · EVERY MOMENT</div></div>
   <div className="hero-visual"><div className="hero-photo"/><div className="hero-stamp"><strong>Be in the moment.</strong><small>We'll help you find the pose that feels like you.</small></div></div>
  </section>
  <section className="section"><div className="section-head"><div><div className="eyebrow">Find your moment</div><h2>Every occasion,<br/>a different kind of you.</h2></div><p className="section-intro">From a spontaneous portrait to a once-in-a-lifetime celebration, find inspiration that fits the moment.</p></div>
   <div className="categories">{categories.map(c=><a className="category" href="#explore" key={c.name}><img src={c.image} alt={c.name}/><span>{c.name}</span></a>)}</div>
  </section>
  <section className="section how" id="how"><div className="section-head"><div><div className="eyebrow">Simple by design</div><h2>From “what do I do?”<br/>to “that's the one.”</h2></div><p className="section-intro">A little guidance can change the whole picture. Start with what matters to you.</p></div>
   <div className="steps"><article className="step"><div className="step-num">01 / YOUR MOMENT</div><h3>Tell us the occasion</h3><p>Choose your setting, who you're taking photos with, and the kind of feeling you want to capture.</p></article><article className="step"><div className="step-num">02 / YOUR STYLE</div><h3>Make it yours</h3><p>Share your outfit, mood, and photography style. We'll use your preferences to narrow the possibilities.</p></article><article className="step"><div className="step-num">03 / YOUR POSES</div><h3>Find your confidence</h3><p>Explore pose ideas with clear positioning tips, camera angles, and practical guidance.</p></article></div>
  </section>
  <section className="section gallery" id="explore"><div className="section-head"><div><div className="eyebrow">A little inspiration</div><h2>Poses worth remembering.</h2></div><p className="section-intro">Explore a few favorites from our growing collection. Save the ones that feel right.</p></div>
   <div className="filter-row">{filters.map(f=><button key={f} className={`filter-chip ${filter===f?"active":""}`} onClick={()=>setFilter(f)}>{f}</button>)}</div>
   <div className="pose-grid">{shown.map(p=>{const i=poses.indexOf(p);return <article className="pose-card" key={p.name}><div className="pose-image"><img src={p.image} alt={p.name}/><button aria-label="Save pose" className={`heart ${saved.includes(i)?"saved":""}`} onClick={()=>toggle(i)}>{saved.includes(i)?"♥":"♡"}</button></div><div className="pose-meta"><small>{p.type}</small><h3>{p.name}</h3><p>{p.desc}</p><div className="pose-footer"><span>{p.level} · 2 min read</span><span>View pose ↗</span></div></div></article>})}</div>
  </section>
  <section className="section" id="pricing"><div className="section-head"><div><div className="eyebrow">Plans for every picture</div><h2>More confidence.<br/>More ways to create.</h2></div><p className="section-intro">Start for free, then choose the level of inspiration that fits your photography journey.</p></div>
   <div className="pricing"><article className="price-card"><div className="plan">The essential</div><div className="price">Free</div><p>A lovely place to start finding your style.</p><ul><li>Explore basic pose collection</li><li>Limited recommendations</li><li>Save favorite poses</li></ul><a className="btn btn-light" href="/register">Get started</a></article>
    <article className="price-card featured"><div className="plan">Most loved · Premium</div><div className="price">199 <small>ETB / month</small></div><p>For more inspiration and more personalized guidance.</p><ul><li>Personalized pose recommendations</li><li>Outfit and occasion matching</li><li>Unlimited favorites</li><li>Detailed pose instructions</li></ul><a className="btn btn-bronze" href="/register">Choose premium</a></article>
    <article className="price-card"><div className="plan">For professionals</div><div className="price">499 <small>ETB / month</small></div><p>Organize ideas and plan beautiful client sessions.</p><ul><li>Everything in Premium</li><li>Professional pose collections</li><li>Advanced group inspiration</li><li>Client project organization</li></ul><a className="btn btn-light" href="/register">Choose professional</a></article></div>
   <p style={{fontSize:10,color:"#999",marginTop:18}}>Displayed prices are proposed launch pricing and can be adjusted before payments go live.</p>
  </section>
  <section className="cta" id="start"><div><div className="eyebrow">Your next favorite photo</div><h2>Let's make it<br/>feel like you.</h2><p>Get inspired, try something new, and step in front of the camera with a little more confidence.</p></div><a className="btn btn-dark" href="/register">Discover your poses ↗</a></section>
  <footer className="footer"><div className="footer-top"><div><a className="brand" href="#">POSELY<span>.</span></a><p>Thoughtful pose inspiration for every person, every style, and every moment worth capturing.</p></div><div className="footer-links"><div><strong>Explore</strong><a href="#explore">Pose gallery</a><a href="#how">How it works</a><a href="#pricing">Pricing</a></div><div><strong>Company</strong><a href="#home">About Posely</a><a href="#start">Get started</a><a href="mailto:hello@posely.ai">Contact</a></div></div></div><div className="footer-bottom"><span>© 2026 POSELY AI. All rights reserved.</span><span>Find your pose. Capture your moment.</span></div></footer>
 </main>
}
