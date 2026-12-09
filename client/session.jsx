import { createContext, useContext, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, messageFor } from './api';
import { Field, Hero, Message } from './ui';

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
  if (user === undefined) return <section className="container section"><Message>Checking your session…</Message></section>;
  if (!user) return <Navigate replace to="/login" state={{ from: location }} />;
  return children;
}

export function SignIn({ register = false }) {
  const { user, setUser } = useSession();
  const { state } = useLocation();
  const navigate = useNavigate();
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
      navigate(destination, { replace: true });
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Hero title={register ? 'Create a citizen account' : 'Citizen Login'}>Sign in to request and manage your pickups.</Hero>
    <section className="section"><div className="container">
      <form key={register} className="form-panel" onSubmit={submit}>
        <div className="form-grid">
          {register && <><Field name="name" label="Full name" autoComplete="name" required minLength={2} maxLength={100} />
            <Field name="city" label="City" autoComplete="address-level2" required minLength={2} maxLength={80} /></>}
          <Field name="email" label="Email" type="email" autoComplete="email" required />
          <Field name="password" label="Password" type="password" minLength={register ? 8 : undefined}
            maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} required />
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
        </button><Link to={register ? '/login' : '/register'} state={state}>
          {register ? 'Already have an account? Sign in' : 'Create an account'}
        </Link></div>
        <Message error={error} />
      </form>
    </div></section>
  </>;
}
