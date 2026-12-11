import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, messageFor } from './api';
import { Field, PageHeader, RecycleSpinner, SegmentedControl, SkeletonList, Message, useToast } from './ui';
import { LogInIcon, UserIcon } from './icons';

const Session = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data))
      .catch(() => { if (!controller.signal.aborted) setUser(null); });
    return () => controller.abort();
  }, []);
  return <Session.Provider value={{ user, setUser }}>{children}</Session.Provider>;
}

export const useSession = () => useContext(Session);

export function Protected({ children }) {
  const { user } = useSession();
  const location = useLocation();
  if (user === undefined) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <RecycleSpinner label="Checking your session…" />
        <SkeletonList count={3} height={74} />
      </div>
    );
  }
  if (!user) return <Navigate replace to="/login" state={{ from: location }} />;
  return children;
}

export function SignIn({ register = false }) {
  const { user, setUser } = useSession();
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const destination = state?.from ? state.from.pathname + state.from.search : '/dashboard';

  if (user) return <Navigate replace to={destination} />;

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(register ? '/api/auth/register' : '/api/auth/login', body);
      setUser(data);
      toast.show(
        register
          ? `Welcome to WasteLoop, ${data.name}!`
          : `Signed in as ${data.name} (${data.role}).`
      );
      navigate(destination, { replace: true });
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <PageHeader
        eyebrow="Account access"
        title={register ? 'Create account' : 'Sign in to WasteLoop'}
        subtitle={
          register
            ? 'Register a citizen account to schedule pickups, earn Green Points, and track requests.'
            : 'Citizens and collectors sign in here to access their dashboard and live tasks.'
        }
        backTo="/"
        backLabel="Home"
      />

      <div style={{ marginBottom: 18 }}>
        <SegmentedControl
          label="Authentication mode"
          value={register ? 'register' : 'login'}
          onChange={mode => navigate(mode === 'register' ? '/register' : '/login', { state, replace: true })}
          options={[
            { value: 'login', label: 'Sign in' },
            { value: 'register', label: 'Create account' }
          ]}
        />
      </div>

      <form key={register ? 'reg' : 'log'} className="wl-panel" onSubmit={submit}>
        <div className="wl-form-grid">
          {register && (
            <>
              <Field name="name" label="Full name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Aarav Sharma" />
              <Field name="city" label="City" autoComplete="address-level2" required minLength={2} maxLength={80} placeholder="Ludhiana" />
            </>
          )}
          <Field name="email" label="Email address" type="email" autoComplete="email" required placeholder="you@example.com" />
          <Field
            name="password"
            label="Password"
            type="password"
            minLength={register ? 8 : undefined}
            maxLength={72}
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            placeholder={register ? 'At least 8 characters' : 'Enter your password'}
          />
        </div>

        <div className="wl-form-actions">
          <button className="wl-btn wl-btn-primary" disabled={busy}>
            {register ? <UserIcon size={17} /> : <LogInIcon size={17} />}
            <span>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</span>
          </button>
        </div>

        <Message error={error} />
      </form>
    </div>
  );
}
