import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { currentPickupDate } from '../server/pickup-date.js';
import { api, apiOrigin, categoryOptions, lastPickup, messageFor, rememberPickup, statuses } from './api';
import { useSession } from './session';
import {
  ActionMenu,
  ConfirmDialog,
  CountUp,
  EmptyState,
  Fab,
  Field,
  FilterChips,
  ListRow,
  Message,
  ModalSheet,
  PageHeader,
  RecycleSpinner,
  SegmentedControl,
  SkeletonList,
  StatusBadge,
  SuccessCheck,
  useResource,
  useToast
} from './ui';
import { Impact } from './portal';
import { PickupMap, PickupPinPicker } from './pickup-map';
import {
  AlertIcon,
  AwardIcon,
  CameraIcon,
  CheckIcon,
  EditIcon,
  FileTextIcon,
  PlusIcon,
  RecycleIcon,
  RouteIcon,
  SearchIcon,
  SparkleIcon,
  TrashIcon,
  TruckIcon
} from './icons';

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
  const toast = useToast();
  const [values, setValues] = useState(request ?? { citizenName: user.name, city: user.city, email: user.email });
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');
  const [classifying, setClassifying] = useState(false);

  const bind = name => ({
    name,
    value: values[name] ?? '',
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
      setHint(
        data.category
          ? `Suggested category: ${data.category}. Confirm that it fits your waste.`
          : 'No confident match. Select a category yourself.'
      );
    } catch (err) {
      setHint(messageFor(err));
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
      const response = request
        ? await api.put('/api/pickups/' + request.id, body)
        : await api.post('/api/pickups', body);
      setSaved(response.data);
      rememberPickup(response.data.id);
      toast.show(request ? 'Pickup request updated.' : 'Pickup request submitted!');
    } catch (err) {
      const msg = messageFor(err);
      setError(msg);
      toast.show(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (saved) {
    return (
      <div className="wl-panel" style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="wl-row-icon" style={{ background: 'var(--wl-st-done-bg)', color: 'var(--wl-st-done-fg)' }}>
            <SuccessCheck size={22} />
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
              Pickup {request ? 'updated' : 'scheduled'}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--wl-muted)' }}>
              Request ID: <strong>{saved.id}</strong> · Estimated {saved.points} Green Points
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="wl-btn wl-btn-primary" to={'/track?request=' + saved.id}>
            <RouteIcon size={17} />
            <span>Track this pickup</span>
          </Link>
          <Link className="wl-btn" style={{ background: 'var(--wl-surface-raised)' }} to="/dashboard">
            Back to dashboard
          </Link>
          {!request && (
            <button
              type="button"
              className="wl-btn wl-btn-ghost"
              onClick={() => {
                setSaved(null);
                setValues({ citizenName: user.name, city: user.city, email: user.email });
                setHint('');
              }}
            >
              Schedule another
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form className="wl-panel" onSubmit={submit}>
      <div className="wl-form-grid">
        <Field label="Citizen name" {...bind('citizenName')} required minLength={2} maxLength={100} />
        <Field label="Mobile number" {...bind('mobile')} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required placeholder="10-digit mobile" />
        <Field label="Email" {...bind('email')} type="email" required />
        <Field label="City" {...bind('city')} required minLength={2} maxLength={80} />
        <Field label="Address" {...bind('address')} multiline required minLength={8} maxLength={300} placeholder="House no, street, locality…" />
        <Field label="Pincode" {...bind('pincode')} inputMode="numeric" pattern="[0-9]{6}" required placeholder="6-digit PIN" />
        <Field label="Waste category" {...bind('wasteCategory')} options={categoryOptions} required />
        <Field label="Estimated weight (kg)" {...bind('weight')} type="number" min="1" max="5000" step="any" required />
        <Field label="Preferred pickup date" {...bind('pickupDate')} type="date" min={currentPickupDate()} required />
        <Field label="Photo (optional, up to 5 MB)" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
        <Field label="Remarks" {...bind('remarks')} multiline maxLength={500} placeholder="Describe items (e.g. old newspapers, plastic bottles)…" />
      </div>

      <PickupPinPicker
        pincode={values.pincode?.trim() ?? ''}
        pin={values.mapPin}
        onSelect={mapPin => setValues(current => ({ ...current, mapPin }))}
      />

      <div className="wl-form-actions">
        <button className="wl-btn wl-btn-primary" disabled={busy}>
          <TruckIcon size={17} />
          <span>{busy ? 'Saving…' : request ? 'Save changes' : 'Submit request'}</span>
        </button>
        <button
          type="button"
          className="wl-btn"
          style={{ background: 'var(--wl-surface-raised)' }}
          onClick={classify}
          disabled={classifying || !values.remarks || values.remarks.trim().length < 3 || values.remarks.length > 300}
        >
          <SparkleIcon size={16} />
          <span>{classifying ? 'Checking…' : 'Suggest category from remarks'}</span>
        </button>
      </div>

      {hint && <div className="wl-alert info">{hint}</div>}
      <Message error={error} />
    </form>
  );
}

export function PickupPage() {
  const { id } = useParams();
  const result = useResource(id ? '/api/pickups/' + encodeURIComponent(id) : null);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow={id ? 'Edit pickup' : 'New pickup'}
        title={id ? 'Edit Pickup Request' : 'Request Waste Pickup'}
        subtitle="Schedule a doorstep waste collection and optionally drop an exact pickup pin."
        backTo="/dashboard"
        backLabel="Dashboard"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: id ? id : 'New pickup' }
        ]}
      />

      {id && result.loading && <RecycleSpinner label="Loading pickup request…" />}
      <Message error={result.error} />
      {(!id || result.data?.status === 'Pending') && <PickupEditor key={id || 'new'} request={result.data} />}
      {result.data && result.data.status !== 'Pending' && (
        <Message error="Only pending requests can be edited." />
      )}
    </div>
  );
}

export function Track() {
  const { user } = useSession();
  const [refresh, reload] = usePickupRefresh(user.id);
  const [params, setParams] = useSearchParams();
  const id = (params.get('request') || params.get('id') || '').trim().toUpperCase();
  const [draft, setDraft] = useState(id || lastPickup());
  const [photoOpen, setPhotoOpen] = useState(false);
  const result = useResource(id ? '/api/pickups/' + encodeURIComponent(id) : null, refresh);
  const request = result.data?.id === id ? result.data : null;
  const active = statuses.indexOf(request?.status);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <PageHeader
        eyebrow="Live tracking"
        title="Track Pickup Request"
        subtitle="Enter a Request ID to view live collector progress, route map, receipt, and certificate."
        backTo="/dashboard"
        backLabel="Dashboard"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: request ? request.id : 'Track' }
        ]}
      />

      <form
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
        onSubmit={event => {
          event.preventDefault();
          const cleaned = draft.trim().toUpperCase();
          if (!cleaned) return;
          setParams({ request: cleaned });
          reload();
        }}
      >
        <div className="wl-search-field">
          <SearchIcon size={18} />
          <input
            aria-label="Request ID"
            className="wl-input"
            name="requestId"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            placeholder="Enter Request ID (e.g. WL-261211-…)"
            required
          />
        </div>
        <button className="wl-btn wl-btn-primary">Track status</button>
      </form>

      <Message error={result.error} />
      {id && result.loading && <SkeletonList count={2} height={110} />}

      {!id && !result.loading && (
        <EmptyState
          icon={<RouteIcon size={24} />}
          title="Enter a Request ID above"
          description="You can also open any pickup directly from your Dashboard to view live updates."
          action={<Link to="/dashboard" className="wl-btn wl-btn-sm">Go to dashboard</Link>}
        />
      )}

      {request && (
        <>
          <div className="wl-grid-2">
            {/* Summary & Actions Card */}
            <article className="wl-panel" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <span className="wl-section-label" style={{ padding: 0 }}>{request.id}</span>
                  <h2 style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 600 }}>
                    {request.wasteCategory} · {request.weight} kg
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--wl-muted)' }}>
                    {request.city} · Preferred date {request.pickupDate}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </div>

              {request.collectorName && (
                <div className="wl-card" style={{ background: 'var(--wl-surface-raised)', padding: 14 }}>
                  <span className="wl-stat-label">Assigned collector</span>
                  <strong style={{ fontSize: 15 }}>{request.collectorName}</strong>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a className="wl-btn wl-btn-sm" style={{ background: 'var(--wl-surface-raised)' }} href={apiOrigin + '/api/pickups/' + request.id + '/receipt'}>
                  <FileTextIcon size={15} />
                  <span>Open receipt</span>
                </a>
                {request.status === 'Completed' && (
                  <a className="wl-btn wl-btn-primary wl-btn-sm" href={apiOrigin + '/api/pickups/' + request.id + '/certificate'}>
                    <AwardIcon size={15} />
                    <span>Recycling certificate</span>
                  </a>
                )}
                {request.hasPhoto && (
                  <button
                    type="button"
                    className="wl-btn wl-btn-sm"
                    style={{ background: 'var(--wl-surface-raised)' }}
                    onClick={() => setPhotoOpen(true)}
                  >
                    <CameraIcon size={15} />
                    <span>View photo</span>
                  </button>
                )}
                {request.status === 'Pending' && user.role !== 'collector' && (
                  <Link className="wl-btn wl-btn-sm" style={{ background: 'var(--wl-surface-raised)' }} to={'/pickup/' + request.id}>
                    <EditIcon size={15} />
                    <span>Edit request</span>
                  </Link>
                )}
                {user.role !== 'collector' && (
                  <Link className="wl-btn wl-btn-ghost wl-btn-sm" to={'/grievance?pickup=' + request.id}>
                    <AlertIcon size={15} />
                    <span>Report an issue</span>
                  </Link>
                )}
              </div>
            </article>

            {/* Stepper Timeline */}
            <article className="wl-panel">
              <p className="wl-section-label" style={{ padding: 0, marginBottom: 12 }}>Progress timeline</p>
              <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 14 }}>
                {statuses.map((status, index) => {
                  const done = index < active;
                  const current = index === active;
                  return (
                    <li
                      key={status}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 14px',
                        borderRadius: 'var(--wl-r-row)',
                        background: current ? 'var(--wl-surface-raised)' : 'transparent',
                        boxShadow: current ? 'var(--wl-shadow-pill)' : 'none',
                        color: done || current ? 'var(--wl-ink)' : 'var(--wl-muted)',
                        fontWeight: current ? 600 : 500
                      }}
                    >
                      <span
                        className="wl-row-icon"
                        style={{
                          width: 32,
                          height: 32,
                          background: done
                            ? 'var(--wl-st-done-bg)'
                            : current
                              ? 'var(--wl-primary)'
                              : 'var(--wl-surface-raised)',
                          color: done
                            ? 'var(--wl-st-done-fg)'
                            : current
                              ? 'var(--wl-primary-ink)'
                              : 'var(--wl-muted)'
                        }}
                      >
                        {done ? <CheckIcon size={15} /> : index + 1}
                      </span>
                      <span style={{ flex: 1 }}>{status}</span>
                      {current && <StatusBadge status={status} />}
                    </li>
                  );
                })}
              </ol>
            </article>
          </div>

          <PickupMap key={request.id} request={request} />

          <ModalSheet
            open={photoOpen}
            onClose={() => setPhotoOpen(false)}
            title="Uploaded waste photo"
            subtitle={request.id}
            actions={
              <a
                className="wl-btn wl-btn-primary wl-btn-sm"
                href={apiOrigin + '/api/pickups/' + request.id + '/photo'}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open full image
              </a>
            }
          >
            <img
              src={apiOrigin + '/api/pickups/' + request.id + '/photo'}
              alt={`Uploaded waste photo for ${request.id}`}
              style={{ width: '100%', borderRadius: 'var(--wl-r-card)', maxHeight: '60dvh', objectFit: 'contain' }}
            />
          </ModalSheet>
        </>
      )}
    </div>
  );
}

export function Dashboard() {
  const { user } = useSession();
  const toast = useToast();
  const [refresh, reload] = usePickupRefresh(user.id);
  const [page, setPage] = useState(1);
  const [segment, setSegment] = useState('all');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(null);

  const collector = user.role === 'collector';
  const summary = useResource(!collector ? '/api/dashboard' : null, refresh);
  const effectiveStatus = segment === 'completed' ? 'Completed' : status;
  const query = new URLSearchParams({ page });
  if (effectiveStatus) query.set('status', effectiveStatus);
  const pickups = useResource('/api/pickups?' + query, refresh);

  const data = summary.data;
  const items = pickups.data?.items ?? [];

  function handleSegment(next) {
    setSegment(next);
    setStatus(next === 'completed' ? 'Completed' : '');
    setPage(1);
  }

  function handleChip(next) {
    setStatus(next);
    setSegment(next === 'Completed' ? 'completed' : 'all');
    setPage(1);
  }

  async function advance(request, nextStatus) {
    setError('');
    setBusy(true);
    try {
      await api.patch('/api/pickups/' + request.id + '/status', { status: nextStatus });
      if (page > 1 && items.length === 1 && effectiveStatus) setPage(page - 1);
      toast.show(`Pickup ${request.id} moved to ${nextStatus}.`);
      reload();
    } catch (err) {
      const msg = messageFor(err);
      setError(msg);
      toast.show(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function performCancel() {
    if (!confirmCancel) return;
    setError('');
    setBusy(true);
    try {
      await api.delete('/api/pickups/' + confirmCancel.id);
      if (page > 1 && items.length === 1) setPage(page - 1);
      toast.show(`Pickup ${confirmCancel.id} cancelled.`);
      setConfirmCancel(null);
      reload();
    } catch (err) {
      const msg = messageFor(err);
      setError(msg);
      toast.show(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  const chipOptions = [
    { value: '', label: 'All statuses' },
    ...statuses.filter(s => s !== 'Completed').map(s => ({ value: s, label: s })),
    { value: 'Completed', label: 'Completed' }
  ];

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <PageHeader
        eyebrow={collector ? 'Collector workspace' : 'Citizen workspace'}
        title={collector ? 'Collector Dashboard' : 'Citizen Dashboard'}
        subtitle={
          collector
            ? 'Review incoming pickup requests and update collection progress live.'
            : 'Manage your waste pickups, track Green Points, and view recycling impact.'
        }
        actions={
          collector ? (
            <Link to="/grievance" className="wl-btn wl-btn-primary wl-btn-sm">
              <AlertIcon size={16} />
              <span>Grievance cases</span>
            </Link>
          ) : (
            <Link to="/pickup" className="wl-btn wl-btn-primary wl-btn-sm">
              <PlusIcon size={16} />
              <span>Request pickup</span>
            </Link>
          )
        }
      />

      {!collector && (
        <section style={{ display: 'grid', gap: 14 }}>
          <Message error={summary.error} />
          {summary.loading && <SkeletonList count={1} height={94} />}
          {data && (
            <div className="wl-grid-5">
              <article className="wl-stat-card">
                <span className="wl-stat-label">Citizen</span>
                <strong className="wl-stat-value" style={{ fontSize: 18 }}>{data.name}</strong>
              </article>
              <article className="wl-stat-card">
                <span className="wl-stat-label">Green Points</span>
                <strong className="wl-stat-value" style={{ color: 'var(--wl-primary)' }}>
                  <CountUp value={data.points} />
                </strong>
              </article>
              <article className="wl-stat-card">
                <span className="wl-stat-label">Completed</span>
                <strong className="wl-stat-value"><CountUp value={data.completed} /></strong>
              </article>
              <article className="wl-stat-card">
                <span className="wl-stat-label">Active / Pending</span>
                <strong className="wl-stat-value"><CountUp value={data.pending} /></strong>
              </article>
              <article className="wl-stat-card">
                <span className="wl-stat-label">Certificates</span>
                <strong className="wl-stat-value"><CountUp value={data.certificates.length} /></strong>
              </article>
            </div>
          )}
        </section>
      )}

      {!collector && <Impact personal refresh={refresh} />}

      {/* Pickups List / Table */}
      <section style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p className="wl-section-label" style={{ padding: 0, marginBottom: 4 }}>Pickups</p>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
              {collector ? 'All Pickup Requests' : 'My Pickup Requests'}
            </h2>
          </div>

          <SegmentedControl
            label="Pickup view"
            value={segment}
            onChange={handleSegment}
            options={[
              { value: 'all', label: 'All' },
              { value: 'completed', label: 'Completed' }
            ]}
          />
        </div>

        <FilterChips
          label="Filter pickups by status"
          options={chipOptions}
          value={effectiveStatus}
          onChange={handleChip}
        />

        <Message error={error || pickups.error} />
        {pickups.loading && <SkeletonList count={4} height={74} />}

        {!pickups.loading && !pickups.error && items.length === 0 && (
          <EmptyState
            icon={<TruckIcon size={24} />}
            title="No pickups found"
            description={
              effectiveStatus
                ? `No requests currently have status "${effectiveStatus}".`
                : 'Schedule your first waste pickup to start earning Green Points.'
            }
            action={
              !collector && (
                <Link to="/pickup" className="wl-btn wl-btn-primary wl-btn-sm">
                  Request pickup
                </Link>
              )
            }
          />
        )}

        {!pickups.loading && items.length > 0 && (
          <>
            {/* Mobile Inbox-Style Rounded List Rows */}
            <div className="wl-mobile-only">
              <div className="wl-list">
                {items.map((item, idx) => {
                  const nextStatus = collector && item.status !== 'Completed'
                    ? statuses[statuses.indexOf(item.status) + 1]
                    : null;
                  const menuItems = [
                    { label: 'Track & map', to: '/track?request=' + item.id, icon: <RouteIcon size={16} /> },
                    ...(item.status === 'Pending' && !collector
                      ? [
                        { label: 'Edit pickup', to: '/pickup/' + item.id, icon: <EditIcon size={16} /> },
                        { label: 'Cancel pickup', onClick: () => setConfirmCancel(item), icon: <TrashIcon size={16} />, danger: true }
                      ]
                      : []),
                    ...(nextStatus
                      ? [{ label: `Mark ${nextStatus}`, onClick: () => advance(item, nextStatus), icon: <CheckIcon size={16} />, disabled: busy }]
                      : []),
                    ...(item.status === 'Completed'
                      ? [{ label: 'Open certificate', href: apiOrigin + '/api/pickups/' + item.id + '/certificate', icon: <AwardIcon size={16} /> }]
                      : [])
                  ];

                  return (
                    <ListRow
                      key={item.id}
                      index={idx}
                      to={'/track?request=' + item.id}
                      icon={<TruckIcon size={18} />}
                      iconTone={item.status === 'Completed' ? '' : item.status === 'Pending' ? 'accent' : 'navy'}
                      title={`${item.wasteCategory} · ${item.weight} kg`}
                      subtitle={`${item.id} · ${item.city}`}
                      time={item.pickupDate}
                      badge={<StatusBadge status={item.status} />}
                      actions={<ActionMenu label={`Actions for ${item.id}`} items={menuItems} />}
                    />
                  );
                })}
              </div>
            </div>

            {/* Desktop Wide Table */}
            <div className="wl-desktop-only wl-table-wrap">
              <table className="wl-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>City</th>
                    <th>Category</th>
                    <th>Weight</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => {
                    const nextStatus = collector && item.status !== 'Completed'
                      ? statuses[statuses.indexOf(item.status) + 1]
                      : null;
                    return (
                      <tr key={item.id}>
                        <td>
                          <Link
                            to={'/track?request=' + item.id}
                            style={{ fontWeight: 600, color: 'var(--wl-primary)' }}
                          >
                            {item.id}
                          </Link>
                        </td>
                        <td>{item.city}</td>
                        <td>{item.wasteCategory}</td>
                        <td>{item.weight} kg</td>
                        <td style={{ color: 'var(--wl-muted)' }}>{item.pickupDate}</td>
                        <td><StatusBadge status={item.status} /></td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {item.status === 'Completed' && (
                              <a
                                className="wl-btn wl-btn-sm"
                                style={{ background: 'var(--wl-surface-raised)' }}
                                href={apiOrigin + '/api/pickups/' + item.id + '/certificate'}
                              >
                                <AwardIcon size={14} />
                                <span>Certificate</span>
                              </a>
                            )}
                            {item.status === 'Pending' && !collector && (
                              <>
                                <Link
                                  className="wl-btn wl-btn-sm"
                                  style={{ background: 'var(--wl-surface-raised)' }}
                                  to={'/pickup/' + item.id}
                                >
                                  Edit
                                </Link>
                                <button
                                  type="button"
                                  className="wl-btn wl-btn-danger wl-btn-sm"
                                  disabled={busy}
                                  onClick={() => setConfirmCancel(item)}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {nextStatus && (
                              <button
                                type="button"
                                className="wl-btn wl-btn-primary wl-btn-sm"
                                disabled={busy}
                                onClick={() => advance(item, nextStatus)}
                              >
                                Mark {nextStatus}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button
            type="button"
            className="wl-btn wl-btn-sm"
            disabled={page === 1 || pickups.loading}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span style={{ fontSize: 13, color: 'var(--wl-muted)' }}>
            Page {page}{pickups.data ? ` · ${pickups.data.total} total` : ''}
          </span>
          <button
            type="button"
            className="wl-btn wl-btn-sm"
            disabled={pickups.loading || !pickups.data || page * pickups.data.limit >= pickups.data.total}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </section>

      {!collector && data && (
        <section style={{ display: 'grid', gap: 12 }}>
          <div>
            <p className="wl-section-label" style={{ padding: 0, marginBottom: 4 }}>Milestones</p>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Certificates Earned</h2>
          </div>
          {data.certificates.length ? (
            <div className="wl-list">
              {data.certificates.map((cert, idx) => (
                <ListRow
                  key={cert}
                  index={idx}
                  icon={<AwardIcon size={18} />}
                  iconTone="accent"
                  title={cert}
                  subtitle="Unlocked from completed pickups"
                  badge={<span className="wl-badge wl-badge-done">Earned</span>}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<AwardIcon size={24} />}
              title="No certificates earned yet"
              description="Complete your first waste pickup to unlock your first recycling certificate."
            />
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmCancel)}
        title="Cancel pickup request?"
        message={
          confirmCancel
            ? `Are you sure you want to cancel pickup ${confirmCancel.id} (${confirmCancel.wasteCategory}, ${confirmCancel.weight} kg)? This cannot be undone.`
            : ''
        }
        confirmLabel="Cancel pickup"
        cancelLabel="Keep pickup"
        danger
        busy={busy}
        onConfirm={performCancel}
        onCancel={() => setConfirmCancel(null)}
      />

      <Fab
        to={collector ? '/track' : '/pickup'}
        icon={collector ? <RouteIcon size={19} /> : <PlusIcon size={19} />}
        label={collector ? 'Track pickup' : 'Request pickup'}
      />
    </div>
  );
}
