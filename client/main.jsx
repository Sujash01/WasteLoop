import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, messageFor } from './api';
import { SessionProvider, Protected, SignIn, useSession } from './session';
import { Dashboard, PickupPage, Track } from './pickups';
import { Contact, Leaderboard, Services, StaticContent } from './public-pages';
import { Grievances, Impact, WasteGuide } from './portal';
import { Hero, Message } from './ui';
import WasteLoopHome, { Footer, Navbar } from './WasteLoopHome';
import about from './content/about.html?raw';
import '../css/style.css';
import '../css/forms.css';
import '../css/dashboard.css';
import './utilities.css';
import './wasteloop.css';

function Layout() {
  const { user, setUser } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => {
    try { return (localStorage.getItem('wasteloopTheme') ?? localStorage.getItem('wl-theme')) === 'dark' ? 'dark' : 'light'; }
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

  const account = user
    ? <button className="wl-btn" type="button" onClick={signOut}>Sign out</button>
    : <Link to="/login" className="wl-btn">Sign in</Link>;

  return <div className="wl">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <Navbar account={account} open={menu} setOpen={setMenu} theme={theme}
      toggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} />
    <main id="main-content">
      {error && <div className="wl-wrap"><Message error={error} /></div>}
      <Outlet />
    </main>
    <Footer />
  </div>;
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
    <Route index element={<WasteLoopHome><Impact /></WasteLoopHome>} />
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
