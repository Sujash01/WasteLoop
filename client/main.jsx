import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SessionProvider, Protected, SignIn } from './session';
import { Layout } from './layout';
import { Dashboard, PickupPage, Track } from './pickups';
import { About, Contact, Leaderboard, Services } from './public-pages';
import { Grievances, Impact, WasteGuide } from './portal';
import { PageHeader, ToastProvider } from './ui';
import WasteLoopHome from './WasteLoopHome';
import './utilities.css';
import './tokens.css';
import './components.css';

function LegacyRoute() {
  const { pathname, search, hash } = useLocation();
  const { page } = pathname.match(/^\/pages\/(?<page>[a-z-]+)\.html$/)?.groups ?? {};
  if (page === 'certificate') {
    const request = new URLSearchParams(search).get('pickup');
    return <Navigate to={request ? '/track?' + new URLSearchParams({ request }) : '/dashboard'} replace />;
  }
  return <Navigate to={(page ? '/' + page : '/') + search + hash} replace />;
}

function NotFound() {
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <PageHeader
        eyebrow="404"
        title="Page not found"
        subtitle="Check the address or head back to the WasteLoop portal."
        backTo="/"
        backLabel="Home"
      />
      <div>
        <Link to="/" className="wl-btn wl-btn-primary">Return home</Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SessionProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<WasteLoopHome><Impact /></WasteLoopHome>} />
              <Route path="about" element={<About />} />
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
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </SessionProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);
