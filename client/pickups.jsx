import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { currentPickupDate } from '../server/pickup-date.js';
import { api, apiOrigin, categoryOptions, lastPickup, messageFor, rememberPickup, statuses } from './api';
import { useSession } from './session';
import { Field, Hero, Message, useResource } from './ui';
import { Impact } from './portal';
import { PickupMap, PickupPinPicker } from './pickup-map';

function usePickupRefresh(userId) {
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const socket = io(apiOrigin || undefined, { withCredentials: true });
    const update = () => setRefresh(value => value + 1);
    socket.on('connect', update).on('pickup:changed', update);
    return () => { socket.disconnect(); };
  }, [userId]);
  return [refresh, () => setRefresh(value => value + 1)];
}

function PickupEditor({ request }) {
  const { user } = useSession();
  const [values, setValues] = useState(request ?? { citizenName: user.name, city: user.city, email: user.email });
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');
  const [classifying, setClassifying] = useState(false);

  const bind = name => ({
    name, value: values[name] ?? '',
    onChange: event => {
      const value = event.target.value;
      const locationField = name === 'address' || name === 'city' || name === 'pincode';
      setValues(current => ({
        ...current,
        [name]: value,
        ...(locationField && value.trim() !== (current[name] ?? '').trim() && { mapPin: null })
      }));
    }
  });

  async function classify() {
    setClassifying(true);
    setHint('');
    try {
      const { data } = await api.post('/api/classify', { description: values.remarks });
      setHint(data.category ? 'Suggested category: ' + data.category + '. Confirm that it fits your waste.' :
        'No confident match. Select a category yourself.');
    } catch (error) {
      setHint(messageFor(error));
    } finally {
      setClassifying(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    if (values.mapPin !== undefined) {
      body.set('mapPin', values.mapPin ? values.mapPin.lat.toFixed(6) + ',' + values.mapPin.lng.toFixed(6) : '');
    }
    if (!body.get('photo')?.size) body.delete('photo');
    setError('');
    setBusy(true);
    try {
      const response = request ? await api.put('/api/pickups/' + request.id, body) : await api.post('/api/pickups', body);
      setSaved(response.data);
      rememberPickup(response.data.id);
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  if (saved) return <div className="form-panel">
    <Message>Pickup {request ? 'updated' : 'submitted'}. Request ID: {saved.id}. Estimated green points: {saved.points}.</Message>
    <Link className="btn btn-primary" to={'/track?request=' + saved.id}>Track this pickup</Link>
  </div>;

  return <form className="form-panel" onSubmit={submit}>
    <div className="form-grid">
      <Field label="Citizen name" {...bind('citizenName')} required minLength={2} maxLength={100} />
      <Field label="Mobile number" {...bind('mobile')} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required />
      <Field label="Email" {...bind('email')} type="email" required />
      <Field label="City" {...bind('city')} required minLength={2} maxLength={80} />
      <Field label="Address" {...bind('address')} multiline required minLength={8} maxLength={300} />
      <Field label="Pincode" {...bind('pincode')} inputMode="numeric" pattern="[0-9]{6}" required />
      <Field label="Waste category" {...bind('wasteCategory')} options={categoryOptions} required />
      <Field label="Estimated weight (kg)" {...bind('weight')} type="number" min="1" max="5000" step="any" required />
      <Field label="Preferred pickup date" {...bind('pickupDate')} type="date" min={currentPickupDate()} required />
      <Field label="Photo (optional, up to 5 MB)" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <Field label="Remarks" {...bind('remarks')} multiline maxLength={500} />
    </div>
    <PickupPinPicker pincode={values.pincode?.trim() ?? ''} pin={values.mapPin}
      onSelect={mapPin => setValues(current => ({ ...current, mapPin }))} />
    <div className="form-actions">
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : request ? 'Save changes' : 'Submit request'}</button>
      <button type="button" className="btn btn-secondary" onClick={classify}
        disabled={classifying || !values.remarks || values.remarks.trim().length < 3 || values.remarks.length > 300}>
        {classifying ? 'Checking…' : 'Suggest category from remarks'}
      </button>
    </div>
    <Message>{hint}</Message><Message error={error} />
  </form>;
}

export function PickupPage() {
  const { id } = useParams();
  const result = useResource(id ? '/api/pickups/' + encodeURIComponent(id) : null);
  return <>
    <Hero title={id ? 'Edit Pickup' : 'Request Pickup'}>Schedule a waste collection and track its progress.</Hero>
    <div className="container section">
      {id && result.loading && <Message>Loading pickup…</Message>}
      <Message error={result.error} />
      {(!id || result.data?.status === 'Pending') && <PickupEditor key={id || 'new'} request={result.data} />}
      {result.data && result.data.status !== 'Pending' && <Message error="Only pending requests can be edited." />}
    </div>
  </>;
}

export function Track() {
  const { user } = useSession();
  const [refresh, reload] = usePickupRefresh(user.id);
  const [params, setParams] = useSearchParams();
  const id = (params.get('request') || params.get('id') || '').trim().toUpperCase();
  const [draft, setDraft] = useState(id || lastPickup());
  const result = useResource(id ? '/api/pickups/' + encodeURIComponent(id) : null, refresh);
  const request = result.data?.id === id ? result.data : null;
  const active = statuses.indexOf(request?.status);
  return <>
    <Hero title="Track Request">Enter a request ID to view its current status.</Hero>
    <section className="section"><div className="container contact-grid">
      <form className="form-panel" onSubmit={event => {
        event.preventDefault();
        setParams({ request: draft.trim().toUpperCase() });
        reload();
      }}>
        <Field name="requestId" label="Request ID" value={draft} onChange={event => setDraft(event.target.value)} required />
        <div className="form-actions"><button className="btn btn-primary">Track Status</button></div>
        <Message error={result.error}>{id && result.loading ? 'Loading pickup…' : ''}</Message>
        {request && <div className="info-card">
          <h2>{request.city}</h2><p>{request.wasteCategory} · {request.weight} kg</p>
          <p>Preferred date: {request.pickupDate}</p><p>Status: <strong>{request.status}</strong></p>
          {request.collectorName && <p>Assigned collector: {request.collectorName}</p>}
          <p><a href={apiOrigin + '/api/pickups/' + request.id + '/receipt'}>Open receipt</a></p>
          {request.status === 'Completed' && <p><a href={apiOrigin + '/api/pickups/' + request.id + '/certificate'}>Open recycling certificate</a></p>}
          {user.role !== 'collector' && <p><Link to={'/grievance?pickup=' + request.id}>Report a collection issue</Link></p>}
          {request.hasPhoto && <p><a href={apiOrigin + '/api/pickups/' + request.id + '/photo'}>View uploaded photo</a></p>}
        </div>}
      </form>
      <div className="timeline"><h2>Pickup Status</h2><ol className="timeline-list">
        {statuses.map((status, index) => <li key={status} className={index < active ? 'completed' : index === active ? 'active' : ''}>{status}</li>)}
      </ol></div>
    </div></section>
    {request && <PickupMap key={request.id} request={request} />}
  </>;
}

export function Dashboard() {
  const { user } = useSession();
  const [refresh, reload] = usePickupRefresh(user.id);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const summary = useResource('/api/dashboard', refresh);
  const query = new URLSearchParams({ page });
  if (status) query.set('status', status);
  const pickups = useResource('/api/pickups?' + query, refresh);
  const collector = user.role === 'collector';
  const data = summary.data;
  const items = pickups.data?.items ?? [];

  async function change(request, nextStatus) {
    setError('');
    if (!nextStatus && !window.confirm('Cancel pickup ' + request.id + '?')) return;
    setBusy(true);
    try {
      const url = '/api/pickups/' + request.id;
      if (nextStatus) await api.patch(url + '/status', { status: nextStatus });
      else await api.delete(url);
      if (page > 1 && items.length === 1 && (!nextStatus || status)) setPage(page - 1);
      reload();
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Hero title={collector ? 'Collector Dashboard' : 'Citizen Dashboard'}>Manage pickup requests and view recycling activity.</Hero>
    {!collector && <section className="section"><div className="container">
      <Message error={summary.error}>{summary.loading ? 'Loading your summary…' : ''}</Message>
      {data && <div className="dashboard-grid">{Object.entries({
        'Citizen Name': data.name, 'Green Points': data.points, 'Completed Pickups': data.completed,
        'Pending Pickups': data.pending, 'Certificates Earned': data.certificates.length
      }).map(([label, value]) => <article className="dashboard-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>}
    </div></section>}
    {!collector && <Impact personal refresh={refresh} />}
    <section className="section section-muted"><div className="container">
      <div className="section-heading"><h2>{collector ? 'Pickup Requests' : 'My Pickup Requests'}</h2></div>
      <label>Status <select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
        <option value="">All statuses</option>{statuses.map(item => <option key={item}>{item}</option>)}
      </select></label>
      <Message error={error || pickups.error}>{pickups.loading ? 'Loading requests…' : ''}</Message>
      {!pickups.loading && !pickups.error && !items.length && <p className="empty-state">No pickups found.</p>}
      {items.length > 0 && <div className="table-wrap"><table>
        <thead><tr>{['Request ID', 'City', 'Category', 'Weight', 'Status', 'Actions'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{items.map(item => <tr key={item.id}>
          <td><Link to={'/track?request=' + item.id}>{item.id}</Link></td><td>{item.city}</td><td>{item.wasteCategory}</td>
          <td>{item.weight} kg</td><td>{item.status}</td><td>
            {item.status === 'Completed' && <a href={apiOrigin + '/api/pickups/' + item.id + '/certificate'}>Certificate</a>}
            {item.status === 'Pending' && !collector && <div className="form-actions">
              <Link to={'/pickup/' + item.id}>Edit</Link>
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => change(item)}>Cancel</button>
            </div>}
            {collector && item.status !== 'Completed' && <button type="button" className="btn btn-secondary" disabled={busy}
              onClick={() => change(item, statuses[statuses.indexOf(item.status) + 1])}>{statuses[statuses.indexOf(item.status) + 1]}</button>}
          </td>
        </tr>)}</tbody>
      </table></div>}
      <div className="form-actions">
        <button className="btn btn-secondary" disabled={page === 1 || pickups.loading} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className="btn btn-secondary" disabled={pickups.loading || !pickups.data || page * pickups.data.limit >= pickups.data.total}
          onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div></section>
    {!collector && data && <section className="section"><div className="container">
      <h2>Certificates Earned</h2>
      {data.certificates.length ? <ul className="certificate-list">{data.certificates.map(item => <li key={item}>{item}</li>)}</ul> :
        <p className="empty-state">Complete a pickup to earn your first certificate.</p>}
    </div></section>}
  </>;
}
