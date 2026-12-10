import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";

const NAV = [
  ["Home", "/"], ["About", "/about"], ["Services", "/services"],
  ["Track", "/track"], ["Dashboard", "/dashboard"], ["Waste guide", "/waste-guide"],
  ["Grievances", "/grievance"], ["Leaderboard", "/leaderboard"], ["Contact", "/contact"],
];

const SERVICES = [
  ["Pickup request", "Book household or bulk waste collection in under a minute.", "/pickup"],
  ["Recycling guide", "Know exactly what goes in the green, blue, and orange bins.", "/waste-guide"],
  ["Green rewards", "Earn points for segregating, and climb the leaderboard.", "/leaderboard"],
];

const STEPS = [
  ["Segregate", "Sort waste at source."], ["Request", "Pick a slot online."],
  ["Track", "Follow every request live."], ["Recycle", "Earn green rewards."],
];

const TICKER = ["Pickup", "Segregation", "Recycling", "Grievances", "Rewards"];

function Reveal({ children, as: Tag = "div", className = "" }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <Tag ref={ref} className={`wl-reveal ${seen ? "in" : ""} ${className}`}>{children}</Tag>;
}

export function Navbar({ account, open, setOpen, theme, toggleTheme }) {
  return (
    <header className="wl-nav">
      <div className="wl-wrap">
        <Link to="/" className="wl-brand" aria-label="WasteLoop home" onClick={() => setOpen(false)}>
          <img src="/media/icons/wasteloop-logo.svg" alt="" width="28" height="28" />
          WasteLoop
        </Link>
        <nav id="primary-navigation" className={`wl-links ${open ? "open" : ""}`} aria-label="Primary navigation">
          {NAV.map(([label, to]) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>
          ))}
          <NavLink to="/pickup" className="wl-mobile-pickup" onClick={() => setOpen(false)}>Request pickup</NavLink>
        </nav>
        <div className="wl-nav-actions">
          <button type="button" className="wl-icon-btn" onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
            <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
          </button>
          {account}
          <Link to="/pickup" className="wl-btn wl-desktop-pickup">Request pickup</Link>
          <button type="button" className="wl-icon-btn wl-burger" onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="primary-navigation">
            <span aria-hidden="true">{open ? "×" : "☰"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function Illustration() {
  return (
    <svg viewBox="0 0 260 180" width="100%" role="img" aria-label="Recycling loop above three bins">
      <circle cx="130" cy="52" r="30" fill="none" stroke="#1F9D5B" strokeWidth="7" />
      <path d="M154 30 l16 4 l-7 13 z" fill="#F5932B" />
      <rect x="62" y="104" width="42" height="64" rx="4" fill="#1F9D5B" />
      <rect x="109" y="104" width="42" height="64" rx="4" fill="#0B3D6E" />
      <rect x="156" y="104" width="42" height="64" rx="4" fill="#F5932B" />
      <rect x="62" y="104" width="42" height="8" rx="2" fill="#0B3D2E" opacity=".35" />
      <rect x="109" y="104" width="42" height="8" rx="2" fill="#000" opacity=".25" />
      <rect x="156" y="104" width="42" height="8" rx="2" fill="#000" opacity=".15" />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="wl-hero">
      <div className="wl-wrap">
        <Reveal>
          <span className="wl-eyebrow">Citizen services · Waste and recycling portal</span>
          <h1>Waste management that <em>closes the loop.</em></h1>
          <p>Schedule pickups, learn how to segregate, and track every request, built around how your neighbourhood actually works.</p>
          <div className="wl-actions">
            <Link to="/pickup" className="wl-btn primary">Request pickup <span aria-hidden="true">→</span></Link>
            <Link to="/track" className="wl-btn">Track request</Link>
          </div>
        </Reveal>
        <Reveal className="wl-art"><Illustration /></Reveal>
      </div>
    </section>
  );
}

export function Ticker() {
  const items = [...TICKER, ...TICKER, ...TICKER, ...TICKER];
  return (
    <div className="wl-ticker" aria-hidden>
      <div className="wl-track">
        {items.map((t, i) => <span key={i}>{t.toUpperCase()} <i>/</i></span>)}
      </div>
    </div>
  );
}

export function Services() {
  return (
    <section className="wl-section">
      <div className="wl-wrap">
        <Reveal>
          <div className="wl-head">
            <h2>Services</h2>
            <Link to="/services">See all <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="wl-rows">
            {SERVICES.map(([title, desc, to]) => (
              <Link key={to} to={to} className="wl-row">
                <div><h3>{title}</h3><p>{desc}</p></div>
                <span className="wl-row-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section className="wl-section wl-process">
      <div className="wl-wrap">
        <Reveal>
          <div className="wl-head"><h2>Process</h2><span className="wl-eyebrow">How it works</span></div>
          <div className="wl-steps">
            {STEPS.map(([title, text]) => (
              <div className="wl-step" key={title}>
                <h3>{title}</h3><p>{text}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="wl-cta">
      <div className="wl-wrap">
        <h2>Ready to clear your first pickup?</h2>
        <Link to="/pickup" className="wl-btn accent">Request pickup <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="wl-foot">
      <div className="wl-wrap">
        <span>© 2026 WasteLoop · Citizen services demo</span>
        <nav aria-label="Footer navigation"><Link to="/about">About</Link><Link to="/services">Services</Link><Link to="/grievance">Grievances</Link><Link to="/contact">Contact</Link></nav>
      </div>
    </footer>
  );
}

const ANNOUNCEMENTS = [
  ["2026-08-06", "06 Aug 2026", "Pilot integration opened for urban local bodies in 40 additional cities in the demonstration scenario."],
  ["2026-07-22", "22 Jul 2026", "Green Points certificates are available for completed pickup milestones."],
  ["2026-07-10", "10 Jul 2026", "Updated dry and wet waste segregation guidance for households."],
];

export default function WasteLoopHome({ children }) {
  return <>
    <Hero />
    <Ticker />
    <Services />
    <Process />
    <section className="wl-section wl-news">
      <div className="wl-wrap">
        <div className="wl-head"><h2>Announcements</h2></div>
        <ul className="wl-news-list">
          {ANNOUNCEMENTS.map(([date, label, text]) => (
            <li key={date}><time dateTime={date}>{label}</time><span>{text}</span></li>
          ))}
        </ul>
      </div>
    </section>
    {children}
    <CtaBand />
  </>;
}
