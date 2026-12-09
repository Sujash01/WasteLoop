import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, messageFor } from './api';
import { useSession } from './session';
import { Field, Hero, Message, useResource } from './ui';

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata'
});

export function WasteGuide() {
  const [draft, setDraft] = useState('');
  const [q, setQuery] = useState('');
  const result = useResource('/api/waste-guide?' + new URLSearchParams({ q }));
  return <>
    <Hero title="Waste Guide">Find sorting and disposal guidance for common household items.</Hero>
    <section className="section"><div className="container">
      <form className="filter-bar" onSubmit={event => { event.preventDefault(); setQuery(draft.trim()); }}>
        <label htmlFor="waste-search">Search waste items</label>
        <input id="waste-search" type="search" value={draft} maxLength={100} onChange={event => setDraft(event.target.value)} />
        <button className="btn btn-primary">Search</button>
      </form>
      <Message error={result.error}>{result.loading ? 'Loading the waste guide…' : ''}</Message>
      {result.data?.items.length === 0 && <p className="empty-state">No items match your search.</p>}
      <div className="service-grid">{result.data?.items.map(item => <article className="service-card" key={item.id}>
        <h2>{item.item}</h2><p><strong>{item.stream}</strong></p>
        <p>{item.recommendedAction}</p><p>{item.warning}</p>
      </article>)}</div>
    </div></section>
  </>;
}

export function Impact({ personal = false, refresh = 0 }) {
  const result = useResource(personal ? '/api/dashboard/impact' : '/api/impact', refresh);
  const data = result.data;
  return <section className="section section-muted"><div className="container">
    <h2>{personal ? 'Your environmental impact' : 'Community environmental impact'}</h2>
    <Message error={result.error}>{result.loading ? 'Loading impact data…' : ''}</Message>
    {data && <>
      <div className="dashboard-grid">
        <article className="dashboard-card"><span>Completed pickups</span><strong>{amount.format(data.completed)}</strong></article>
        <article className="dashboard-card"><span>Waste collected</span><strong>{amount.format(data.weightKg)} kg</strong></article>
        <article className="dashboard-card"><span>Estimated emissions avoided</span><strong>{amount.format(data.carbonKg)} kg CO₂e</strong></article>
      </div>
      {personal && data.categories.length > 0 && <div className="table-wrap"><table>
        <thead><tr><th>Category</th><th>Waste collected</th><th>Estimated CO₂e avoided</th></tr></thead>
        <tbody>{data.categories.map(item => <tr key={item.category}><td>{item.category}</td>
          <td>{amount.format(item.weightKg)} kg</td><td>{amount.format(item.carbonKg)} kg</td></tr>)}</tbody>
      </table></div>}
      <p>Estimates use the weight of completed pickups and illustrative factors by material.</p>
    </>}
  </div></section>;
}

export function Grievances() {
  const { user } = useSession();
  const [params] = useSearchParams();
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [contactMethod, setContactMethod] = useState('');
  const result = useResource('/api/grievances?page=' + page, refresh);
  const data = result.data;
  const collector = user.role === 'collector';

  async function save(request) {
    setError('');
    setBusy(true);
    try {
      await request();
      setRefresh(value => value + 1);
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const details = Object.fromEntries(new FormData(form));
    setSaved('');
    save(async () => {
      const response = await api.post('/api/grievances', details);
      setSaved(response.data.id);
      form.reset();
      setContactMethod('');
      setPage(1);
    });
  }

  return <>
    <Hero title="Grievances">{collector ? 'Review and update grievance cases.' : 'Report a collection issue and follow the response.'}</Hero>
    <section className="section"><div className="container">
      <Message error={error || result.error}>{saved ? 'Grievance submitted. Reference ' + saved : ''}</Message>
      {data && !collector && <form className="form-panel" onSubmit={submit}>
        <h2>Submit a grievance</h2>
        <div className="form-grid">
          <Field name="complaintType" label="Complaint type" options={data.complaintTypes} required />
          <Field name="pickupId" label="Pickup request ID (optional)" defaultValue={params.get('pickup') || ''} />
          <Field name="contactMethod" label="Preferred contact method" options={data.contactMethods} required
            value={contactMethod} onChange={event => setContactMethod(event.target.value)} />
          <Field name="mobile" label="Mobile number" type="tel" pattern="[6-9][0-9]{9}"
            required={Boolean(contactMethod && contactMethod !== 'Email')} />
          <Field name="description" label="Description" minLength={15} maxLength={2000} multiline required />
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>Submit grievance</button></div>
      </form>}
      <h2>{collector ? 'Grievance cases' : 'My grievances'}</h2>
      {result.loading && <Message>Loading grievances…</Message>}
      {data?.items.length === 0 && <p className="empty-state">No grievances found.</p>}
      {data?.items.map(item => {
        const next = data.statuses[data.statuses.indexOf(item.status) + 1];
        return <details className="info-card" key={item.id}>
          <summary><strong>{item.complaintType}</strong> · {item.status} · {item.id}</summary>
          <p>{item.description}</p>
          {item.pickupId && <p>Pickup {item.pickupId}</p>}
          {collector && <p>Contact via {item.contactMethod} · {item.contactMethod === 'Email' ? item.email : item.mobile}</p>}
          <ol>{item.history.map(entry => <li key={entry.status}>{entry.status} · {dateTime.format(new Date(entry.at))}</li>)}</ol>
          {collector && next && <button className="btn btn-secondary" disabled={busy}
            onClick={() => save(() => api.patch('/api/grievances/' + item.id + '/status', { status: next }))}>Mark as {next}</button>}
        </details>;
      })}
      {data && data.total > data.limit && <div className="form-actions">
        <button className="btn btn-secondary" disabled={page === 1 || busy} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="btn btn-secondary" disabled={page * data.limit >= data.total || busy} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </div></section>
  </>;
}
