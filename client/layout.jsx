import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import wasteLoopLogo from '../assets/icons/wasteloop-logo.svg';
import { api, messageFor } from './api';
import { useSession } from './session';
import { Message, useToast } from './ui';
import {
  AlertIcon,
  BookIcon,
  ChevronDownIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  InfoIcon,
  LogInIcon,
  LogOutIcon,
  MailIcon,
  MapPinIcon,
  MenuIcon,
  MoonIcon,
  PlusIcon,
  RouteIcon,
  SunIcon,
  TrophyIcon,
  UserIcon
} from './icons';

const SERVICES_MENU = [
  { label: 'Services & Centres', to: '/services', icon: MapPinIcon },
  { label: 'Waste Guide', to: '/waste-guide', icon: BookIcon },
  { label: 'Leaderboard', to: '/leaderboard', icon: TrophyIcon }
];

function pickupsMenu(role) {
  const isCollector = role === 'collector';
  return [
    { label: isCollector ? 'Collector Dashboard' : 'Dashboard', to: '/dashboard', icon: GridIcon },
    ...(!isCollector ? [{ label: 'Request Pickup', to: '/pickup', icon: PlusIcon }] : []),
    { label: 'Track Request', to: '/track', icon: RouteIcon },
    { label: isCollector ? 'Grievance Cases' : 'Grievances', to: '/grievance', icon: AlertIcon }
  ];
}

function initials(name) {
  return (name || 'W')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('');
}

function NavDropdown({ id, label, items, activeRoutes, openId, setOpenId }) {
  const location = useLocation();
  const open = openId === id;
  const active = activeRoutes.some(route => location.pathname === route || location.pathname.startsWith(route + '/'));

  return (
    <div className="wl-nav-dropdown">
      <button
        type="button"
        className={`wl-nav-link ${active ? 'active' : ''}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpenId(open ? null : id)}
      >
        <span>{label}</span>
        <ChevronDownIcon size={15} className="wl-nav-chevron" />
      </button>
      {open && (
        <div className="wl-nav-menu" role="menu">
          {items.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                role="menuitem"
                className={({ isActive }) => `wl-menu-item ${isActive ? 'active' : ''}`}
                style={({ isActive }) => isActive ? { background: 'var(--wl-surface)', color: 'var(--wl-primary)', fontWeight: 600 } : undefined}
                onClick={() => setOpenId(null)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Layout() {
  const { user, setUser } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const navRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => {
    try {
      return (localStorage.getItem('wasteloopTheme') ?? localStorage.getItem('wl-theme')) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('wasteloopTheme', theme); } catch { /* Ignore storage errors */ }
  }, [theme]);

  useEffect(() => {
    setOpenMenu(null);
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const onDown = e => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpenMenu(null);
    };
    const onKey = e => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setDrawer(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  async function signOut() {
    try {
      await api.post('/api/auth/logout');
      setUser(null);
      setError('');
      setOpenMenu(null);
      setDrawer(false);
      toast.show('Signed out of WasteLoop.');
      navigate('/');
    } catch (err) {
      const msg = messageFor(err);
      setError(msg);
      toast.show(msg, 'error');
    }
  }

  const isCollector = user?.role === 'collector';
  const workspaceItems = pickupsMenu(user?.role);

  return (
    <div className="wl-app">
      <a className="wl-skip-link" href="#main-content">Skip to main content</a>

      <header className="wl-navbar" ref={navRef}>
        <div className="wl-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="wl-icon-btn wl-mobile-trigger"
              aria-label={drawer ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawer}
              onClick={() => setDrawer(v => !v)}
            >
              {drawer ? <CloseIcon size={19} /> : <MenuIcon size={19} />}
            </button>

            <Link to="/" className="wl-brand" aria-label="WasteLoop home" onClick={() => setOpenMenu(null)}>
              <img src={wasteLoopLogo} alt="" width="34" height="34" />
              <span>
                WasteLoop
                <span className="wl-brand-sub">{isCollector ? 'Collector Portal' : 'Waste & Recycling'}</span>
              </span>
            </Link>
          </div>

          <nav className="wl-nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className={({ isActive }) => `wl-nav-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>

            <NavDropdown
              id="services"
              label="Services"
              items={SERVICES_MENU}
              activeRoutes={['/services', '/waste-guide', '/leaderboard']}
              openId={openMenu}
              setOpenId={setOpenMenu}
            />

            <NavDropdown
              id="pickups"
              label={isCollector ? 'Operations' : 'Pickups'}
              items={workspaceItems}
              activeRoutes={['/dashboard', '/pickup', '/track', '/grievance']}
              openId={openMenu}
              setOpenId={setOpenMenu}
            />

            <NavLink to="/about" className={({ isActive }) => `wl-nav-link ${isActive ? 'active' : ''}`}>
              About
            </NavLink>

            <NavLink to="/contact" className={({ isActive }) => `wl-nav-link ${isActive ? 'active' : ''}`}>
              Contact
            </NavLink>
          </nav>

          <div className="wl-nav-actions">
            <button
              type="button"
              className="wl-icon-btn"
              onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
            </button>

            {!isCollector && location.pathname !== '/pickup' && (
              <Link to="/pickup" className="wl-btn wl-btn-primary wl-btn-sm wl-nav-cta">
                <PlusIcon size={16} />
                <span>Request pickup</span>
              </Link>
            )}

            {user ? (
              <div className="wl-nav-dropdown">
                <button
                  type="button"
                  className="wl-account-btn"
                  aria-expanded={openMenu === 'account'}
                  aria-haspopup="menu"
                  onClick={() => setOpenMenu(openMenu === 'account' ? null : 'account')}
                >
                  <span className="wl-avatar" aria-hidden="true">{initials(user.name)}</span>
                  <span className="wl-desktop-only">{user.name.split(' ')[0]}</span>
                  <ChevronDownIcon size={14} className="wl-nav-chevron" />
                </button>
                {openMenu === 'account' && (
                  <div className="wl-nav-menu right" role="menu">
                    <div className="wl-nav-menu-head">
                      <strong>{user.name}</strong>
                      <span style={{ textTransform: 'capitalize' }}>{user.role} · {user.city}</span>
                    </div>
                    {workspaceItems.map(item => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          className="wl-menu-item"
                          onClick={() => setOpenMenu(null)}
                        >
                          <Icon size={16} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                    <button type="button" role="menuitem" className="wl-menu-item danger" onClick={signOut}>
                      <LogOutIcon size={16} />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="wl-btn wl-btn-sm">
                <UserIcon size={16} />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="wl-page-shell">
        <main id="main-content" className="wl-main">
          {error && <Message error={error} />}
          <div key={location.pathname} className="wl-page-enter">
            <Outlet />
          </div>
        </main>

        <footer className="wl-footer">
          <span>© 2026 WasteLoop · Citizen & Collector Portal</span>
          <nav aria-label="Footer navigation">
            <Link to="/about">About</Link>
            <Link to="/services">Services</Link>
            <Link to="/waste-guide">Waste guide</Link>
            <Link to="/track">Track</Link>
            <Link to="/leaderboard">Leaderboard</Link>
            <Link to="/grievance">Grievances</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </footer>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawer && (
        <>
          <div className="wl-drawer-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="wl-drawer" aria-label="Mobile navigation">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px' }}>
              <Link to="/" className="wl-brand" onClick={() => setDrawer(false)}>
                <img src={wasteLoopLogo} alt="" width="32" height="32" />
                <span>WasteLoop</span>
              </Link>
              <button type="button" className="wl-icon-btn" aria-label="Close navigation" onClick={() => setDrawer(false)}>
                <CloseIcon size={18} />
              </button>
            </div>

            <nav aria-label="Workspace navigation" className="wl-nav-group">
              <p className="wl-section-label">{isCollector ? 'Operations' : 'Pickups'}</p>
              {workspaceItems.map(item => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawer(false)}
                    className={({ isActive }) => `wl-nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <nav aria-label="Explore WasteLoop" className="wl-nav-group">
              <p className="wl-section-label">Explore</p>
              {[
                { label: 'Home', to: '/', icon: HomeIcon, end: true },
                ...SERVICES_MENU,
                { label: 'About', to: '/about', icon: InfoIcon },
                { label: 'Contact', to: '/contact', icon: MailIcon }
              ].map(item => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setDrawer(false)}
                    className={({ isActive }) => `wl-nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
              {user ? (
                <div className="wl-user-card">
                  <span className="wl-avatar" aria-hidden="true">{initials(user.name)}</span>
                  <div className="wl-user-meta">
                    <strong>{user.name}</strong>
                    <span>{user.role} · {user.city}</span>
                  </div>
                  <button type="button" className="wl-icon-btn" onClick={signOut} aria-label="Sign out">
                    <LogOutIcon size={17} />
                  </button>
                </div>
              ) : (
                <Link to="/login" onClick={() => setDrawer(false)} className="wl-btn wl-btn-primary" style={{ width: '100%' }}>
                  <LogInIcon size={17} />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
