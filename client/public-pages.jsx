import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, messageFor } from './api';
import { Field, Hero, Message, useResource } from './ui';
import services from './content/services.html?raw';

export function StaticContent({ html }) {
  const navigate = useNavigate();
  function navigateLocal(event) {
    const href = event.target.closest('a')?.getAttribute('href');
    if (!href?.startsWith('/') || href.startsWith('//') || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    navigate(href);
  }
  return <div onClick={navigateLocal} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Services() {
  const [q, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const all = useResource('/api/centers');
  const filters = new URLSearchParams({ q, category });
  const filtered = useResource(q || category ? '/api/centers?' + filters : null);
  const result = q || category ? filtered : all;
  return <>
    <StaticContent html={services} />
    <section className="section section-muted"><div className="container">
      <div className="section-heading"><h2>Recycling Centers</h2></div>
      <div className="filter-bar">
        <label htmlFor="center-search">Search city or center</label>
        <input id="center-search" type="search" value={q} maxLength={100} onChange={event => setQuery(event.target.value)} />
        <label htmlFor="center-category">Waste category</label>
        <select id="center-category" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>{all.data?.categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>
      <Message error={result.error}>{result.loading ? 'Loading recycling centers…' : ''}</Message>
      {result.data?.items.length === 0 && <p className="empty-state">No recycling centers match your search.</p>}
      <div className="service-grid center-grid">{result.data?.items.map(center => <article key={center.name} className="service-card center-card">
        <h3>{center.name}</h3><p><strong>{center.city}</strong></p><p>{center.accepts.join(', ')}</p>
        <p>Rating: {Number(center.rating).toFixed(1)} | Helpline: {center.helpline}</p>
        <a className="btn btn-secondary" target="_blank" rel="noopener noreferrer"
          href={'https://www.google.com/maps/search/?' + new URLSearchParams({
            api: '1', query: center.name + ', ' + center.city + ', India'
          })}>Search Google Maps</a>
      </article>)}</div>
    </div></section>
  </>;
}

export function Leaderboard() {
  const [q, setQuery] = useState('');
  const [sort, setSort] = useState('points');
  const result = useResource('/api/leaderboard?' + new URLSearchParams({ q, sort }));
  return <>
    <Hero title="Community Leaderboard">See green points earned from completed pickups.</Hero>
    <section className="section"><div className="container">
      <div className="filter-bar">
        <label htmlFor="leaderboard-search">Search first name or city</label>
        <input id="leaderboard-search" type="search" value={q} maxLength={100} onChange={event => setQuery(event.target.value)} />
        <label htmlFor="leaderboard-sort">Sort by</label>
        <select id="leaderboard-sort" value={sort} onChange={event => setSort(event.target.value)}>
          <option value="points">Green Points</option><option value="city">City</option>
        </select>
      </div>
      <Message error={result.error}>{result.loading ? 'Loading leaderboard…' : ''}</Message>
      {result.data?.length === 0 && <p className="empty-state">No leaderboard entries found.</p>}
      {result.data?.length > 0 && <div className="table-wrap"><table>
        <thead><tr><th>Rank</th><th>First Name</th><th>City</th><th>Green Points</th></tr></thead>
        <tbody>{result.data.map(({ name, city, points }, index) => <tr key={index}>
          <td>{index + 1}</td><td>{name}</td><td>{city}</td><td>{points.toLocaleString()}</td>
        </tr>)}</tbody>
      </table></div>}
    </div></section>
  </>;
}

export function Contact() {
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    setSent(false);
    try {
      await api.post('/api/contact', Object.fromEntries(new FormData(form)));
      form.reset();
      setSent(true);
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  return <>
    <Hero title="Contact">Send a service question or complaint to WasteLoop.</Hero>
    <section className="section"><div className="container">
      <form className="form-panel" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Name" name="name" required minLength={2} maxLength={100} />
          <Field label="Email" name="email" type="email" required />
          <Field label="Subject" name="subject" required minLength={2} maxLength={150} />
          <Field label="Message" name="message" multiline required minLength={10} maxLength={2000} />
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Submit Message'}</button></div>
        <Message error={error}>{sent ? 'Your message was recorded for citizen support review.' : ''}</Message>
      </form>
    </div></section>
  </>;
}
