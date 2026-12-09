import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, messageFor } from './api';
import { SessionProvider, Protected, SignIn, useSession } from './session';
import { Dashboard, PickupPage, Track } from './pickups';
import { Contact, Leaderboard, Services, StaticContent } from './public-pages';
import { Grievances, Impact, WasteGuide } from './portal';
import { Hero, Message } from './ui';
import home from './content/home.html?raw';
import about from './content/about.html?raw';
import '../css/style.css';
import '../css/forms.css';
import '../css/dashboard.css';
import './utilities.css';

const links = [
  ['/', 'Home'], ['/about', 'About'], ['/services', 'Services'], ['/pickup', 'Request Pickup'],
  ['/track', 'Track Request'], ['/dashboard', 'Dashboard'], ['/waste-guide', 'Waste Guide'],
  ['/grievance', 'Grievances'], ['/leaderboard', 'Leaderboard'], ['/contact', 'Contact']
];

function Layout() {
  const { user, setUser } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('wasteloopTheme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('wasteloopTheme', theme); } catch { /* The theme still applies. */ }
  }, [theme]);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  async function signOut() {
    try {
      await api.post('/api/auth/logout');
      setUser(null);
      setError('');
      navigate('/');
    } catch (error) {
      setError(messageFor(error));
    }
  }

  return <>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="site-header">
      <div className="govt-strip"><div className="container govt-strip-inner"><span>WasteLoop · Citizen services demo</span>
        <button type="button" className="theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div></div>
      <div className="container brand-row">
        <Link className="brand" to="/" aria-label="WasteLoop home">
          <img src="/media/icons/wasteloop-logo.svg" alt="" className="brand-logo" />
          <span><strong>WasteLoop</strong><small>Waste Management & Recycling Portal</small></span>
        </Link>
        <div className="header-actions gap-2">
          {user ? <button className="btn btn-secondary whitespace-nowrap" type="button" onClick={signOut}>Sign out</button> : <Link to="/login" className="btn btn-secondary whitespace-nowrap">Sign in</Link>}
          <button type="button" className="nav-toggle" aria-expanded={menu} aria-controls="primary-navigation" onClick={() => setMenu(!menu)}>Menu</button>
        </div>
      </div>
      <nav className={'primary-nav' + (menu ? ' open' : '')} id="primary-navigation" aria-label="Primary navigation">
        <div className="container nav-list">{links.map(([path, label]) => <NavLink end={path === '/'} key={path} to={path}
          className={({ isActive }) => isActive ? 'active' : undefined}>{label}</NavLink>)}</div>
      </nav>
    </header>
    <main id="main-content"><Message error={error} /><Outlet /></main>
    <footer className="site-footer">
      <div className="container footer-grid">
        <div><h2>WasteLoop</h2><p>Waste pickup, recycling, and citizen rewards.</p></div>
        <div><h3>Important Links</h3><Link to="/services">Services</Link><Link to="/contact">Contact</Link></div>
        <div><h3>Citizen Support</h3><Link to="/contact">Send a support message</Link></div>
      </div><div className="footer-bottom">WasteLoop · Government service demonstration portal</div>
    </footer>
  </>;
}

function LegacyRoute() {
  const { pathname, search, hash } = useLocation();
  const { page } = pathname.match(/^\/pages\/(?<page>[a-z-]+)\.html$/)?.groups ?? {};
  if (page === 'certificate') {
    const request = new URLSearchParams(search).get('pickup');
    return <Navigate to={request ? '/track?' + new URLSearchParams({ request }) : '/dashboard'} replace />;
  }
  return <Navigate to={(page ? '/' + page : '/') + search + hash} replace />;
}

function App() {
  return <BrowserRouter><SessionProvider><Routes><Route element={<Layout />}>
    <Route index element={<><StaticContent html={home} /><Impact /></>} />
    <Route path="about" element={<StaticContent html={about} />} />
    <Route path="services" element={<Services />} />
    <Route path="login" element={<SignIn key="login" />} />
    <Route path="register" element={<SignIn key="register" register />} />
    <Route path="pickup" element={<Protected><PickupPage /></Protected>} />
    <Route path="pickup/:id" element={<Protected><PickupPage /></Protected>} />
    <Route path="track" element={<Protected><Track /></Protected>} />
    <Route path="dashboard" element={<Protected><Dashboard /></Protected>} />
    <Route path="waste-guide" element={<WasteGuide />} />
    <Route path="grievance" element={<Protected><Grievances /></Protected>} />
    <Route path="leaderboard" element={<Leaderboard />} />
    <Route path="contact" element={<Contact />} />
    <Route path="index.html" element={<LegacyRoute />} />
    <Route path="pages/:legacy" element={<LegacyRoute />} />
    <Route path="*" element={<><Hero title="Page not found">Check the address or return home.</Hero><div className="container section"><Link to="/">Go to Home</Link></div></>} />
  </Route></Routes></SessionProvider></BrowserRouter>;
}

createRoot(document.getElementById('root')).render(<App />);
