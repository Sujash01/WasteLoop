import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, messageFor } from './api';
import { useSession } from './session';
import {
  CountUp,
  EmptyState,
  ExpandableCard,
  Fab,
  Field,
  FilterChips,
  ListRow,
  Message,
  ModalSheet,
  PageHeader,
  SegmentedControl,
  SkeletonList,
  StatusBadge,
  useResource,
  useToast
} from './ui';
import {
  AlertIcon,
  BookIcon,
  CheckIcon,
  LeafIcon,
  PlusIcon,
  RecycleIcon,
  SearchIcon,
  TruckIcon
} from './icons';

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata'
});

export function WasteGuide() {
  const [draft, setDraft] = useState('');
  const [q, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const result = useResource('/api/waste-guide?' + new URLSearchParams({ q }));

  const rawItems = result.data?.items ?? [];
  const items = rawItems.filter(item => {
    if (filter === 'recyclable') return item.recyclable;
    if (filter === 'special') return !item.recyclable;
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow="Segregation reference"
        title="Waste Guide"
        subtitle="Find sorting, bin colour, and safe disposal guidance for common household items."
        backTo="/"
        backLabel="Home"
        actions={<Link to="/pickup" className="wl-btn wl-btn-primary wl-btn-sm">Request pickup</Link>}
      />

      <div style={{ display: 'grid', gap: 14 }}>
        <form
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
          onSubmit={event => {
            event.preventDefault();
            setQuery(draft.trim());
          }}
        >
          <div className="wl-search-field">
            <SearchIcon size={18} />
            <input
              id="waste-search"
              aria-label="Search waste items"
              className="wl-input"
              type="search"
              placeholder="Search plastic, phone, battery, cardboard…"
              value={draft}
              maxLength={100}
              onChange={event => {
                setDraft(event.target.value);
                if (!event.target.value) setQuery('');
              }}
            />
          </div>
          <button className="wl-btn wl-btn-primary">Search</button>
        </form>

        <FilterChips
          label="Filter waste guide items"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All items' },
            { value: 'recyclable', label: 'Recyclable' },
            { value: 'special', label: 'Special / Hazardous' }
          ]}
        />
      </div>

      <Message error={result.error} />
      {result.loading && <SkeletonList count={4} height={110} />}

      {!result.loading && items.length === 0 && (
        <EmptyState
          icon={<BookIcon size={24} />}
          title="No items match your search"
          description="Try another keyword such as glass, food, clothes, or battery."
          action={
            (q || filter !== 'all') && (
              <button
                type="button"
                className="wl-btn wl-btn-sm"
                onClick={() => { setDraft(''); setQuery(''); setFilter('all'); }}
              >
                Reset search
              </button>
            )
          }
        />
      )}

      {!result.loading && items.length > 0 && (
        <div className="wl-grid-3">
          {items.map((item, idx) => (
            <article
              className="wl-card wl-stagger"
              key={item.id}
              style={{ '--stagger': idx, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <h2 className="wl-card-title">{item.item}</h2>
                <span className={`wl-badge ${item.recyclable ? 'wl-badge-done' : 'wl-badge-pending'}`}>
                  {item.recyclable ? 'Recyclable' : 'Special handling'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--wl-primary)' }}>
                {item.stream}
              </p>
              <p className="wl-card-sub" style={{ color: 'var(--wl-ink)' }}>{item.recommendedAction}</p>
              <p className="wl-card-sub" style={{ fontSize: 12 }}>{item.warning}</p>
              <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="wl-badge wl-badge-neutral">{item.greenPointsPerKg} pts/kg</span>
                <Link to="/pickup" className="wl-btn wl-btn-ghost wl-btn-sm">Schedule</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function Impact({ personal = false, refresh = 0 }) {
  const result = useResource(personal ? '/api/dashboard/impact' : '/api/impact', refresh);
  const data = result.data;

  return (
    <section className="wl-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <p className="wl-section-label" style={{ padding: 0, marginBottom: 4 }}>Environmental impact</p>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            {personal ? 'Your recycling impact' : 'Community environmental impact'}
          </h2>
        </div>
        <span className="wl-row-icon" aria-hidden="true"><LeafIcon size={20} /></span>
      </div>

      <Message error={result.error} />
      {result.loading && <SkeletonList count={2} height={74} />}

      {data && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="wl-grid-3">
            <article className="wl-stat-card" style={{ background: 'var(--wl-surface-raised)' }}>
              <span className="wl-stat-label">Completed pickups</span>
              <strong className="wl-stat-value"><CountUp value={data.completed} /></strong>
            </article>
            <article className="wl-stat-card" style={{ background: 'var(--wl-surface-raised)' }}>
              <span className="wl-stat-label">Waste collected</span>
              <strong className="wl-stat-value"><CountUp value={data.weightKg} decimals={1} /> kg</strong>
            </article>
            <article className="wl-stat-card" style={{ background: 'var(--wl-surface-raised)' }}>
              <span className="wl-stat-label">Estimated CO₂e avoided</span>
              <strong className="wl-stat-value"><CountUp value={data.carbonKg} decimals={1} /> kg</strong>
            </article>
          </div>

          {personal && data.categories.length > 0 && (
            <>
              <div className="wl-mobile-only">
                <div className="wl-list">
                  {data.categories.map((item, idx) => (
                    <ListRow
                      key={item.category}
                      index={idx}
                      icon={<RecycleIcon size={18} />}
                      title={item.category}
                      subtitle={`${amount.format(item.weightKg)} kg collected`}
                      badge={<span className="wl-badge wl-badge-done">{amount.format(item.carbonKg)} kg CO₂e</span>}
                    />
                  ))}
                </div>
              </div>
              <div className="wl-desktop-only wl-table-wrap" style={{ background: 'var(--wl-surface-raised)' }}>
                <table className="wl-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Waste collected</th>
                      <th>Estimated CO₂e avoided</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.categories.map(item => (
                      <tr key={item.category}>
                        <td style={{ fontWeight: 600 }}>{item.category}</td>
                        <td>{amount.format(item.weightKg)} kg</td>
                        <td><span className="wl-badge wl-badge-done">{amount.format(item.carbonKg)} kg</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p style={{ margin: 0, fontSize: 12, color: 'var(--wl-muted)' }}>
            Estimates use the weight of completed pickups and illustrative factors by material.
          </p>
        </div>
      )}
    </section>
  );
}

const GRIEVANCE_TAG = {
  Submitted: 'orange',
  'Under Review': 'navy',
  Assigned: 'navy',
  Resolved: 'green'
};

export function Grievances() {
  const { user } = useSession();
  const toast = useToast();
  const [params] = useSearchParams();
  const initialPickup = params.get('pickup') || '';
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [view, setView] = useState('all');
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [contactMethod, setContactMethod] = useState('');
  const [sheetOpen, setSheetOpen] = useState(Boolean(initialPickup));
  const result = useResource('/api/grievances?page=' + page, refresh);
  const data = result.data;
  const collector = user.role === 'collector';

  useEffect(() => {
    if (initialPickup && !collector) setSheetOpen(true);
  }, [initialPickup, collector]);

  async function save(request, successMessage) {
    setError('');
    setBusy(true);
    try {
      await request();
      setRefresh(value => value + 1);
      if (successMessage) toast.show(successMessage);
    } catch (err) {
      const msg = messageFor(err);
      setError(msg);
      toast.show(msg, 'error');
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
      setSheetOpen(false);
    }, 'Grievance submitted.');
  }

  const allItems = data?.items ?? [];
  const items = allItems.filter(item => {
    if (view === 'open') return item.status !== 'Resolved';
    if (view === 'resolved') return item.status === 'Resolved';
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow={collector ? 'Collector resolution' : 'Citizen support'}
        title={collector ? 'Grievance Cases' : 'My Grievances'}
        subtitle={collector ? 'Review submitted citizen issues and advance case resolution.' : 'Report a collection issue and follow status updates.'}
        backTo="/dashboard"
        backLabel="Dashboard"
        actions={
          !collector && data && (
            <button type="button" className="wl-btn wl-btn-primary wl-btn-sm" onClick={() => setSheetOpen(true)}>
              <PlusIcon size={16} />
              <span>New grievance</span>
            </button>
          )
        }
      />

      <Message error={error || result.error}>
        {saved ? `Grievance submitted. Reference: ${saved}` : ''}
      </Message>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <SegmentedControl
          label="Filter grievances"
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: 'All' },
            { value: 'open', label: 'Open' },
            { value: 'resolved', label: 'Resolved' }
          ]}
        />
        {data && (
          <span style={{ fontSize: 13, color: 'var(--wl-muted)' }}>
            Showing {items.length} of {data.total} cases
          </span>
        )}
      </div>

      {result.loading && <SkeletonList count={4} height={82} />}

      {!result.loading && data && items.length === 0 && (
        <EmptyState
          icon={<AlertIcon size={24} />}
          title="No grievances found"
          description={
            collector
              ? 'No grievance cases match the selected filter.'
              : 'If a pickup was delayed or missed, you can file a tracked grievance anytime.'
          }
          action={
            !collector && (
              <button type="button" className="wl-btn wl-btn-primary wl-btn-sm" onClick={() => setSheetOpen(true)}>
                Submit a grievance
              </button>
            )
          }
        />
      )}

      {!result.loading && items.length > 0 && (
        <div className="wl-list">
          {items.map((item, idx) => {
            const next = data.statuses[data.statuses.indexOf(item.status) + 1];
            return (
              <ExpandableCard
                key={item.id}
                index={idx}
                tagColor={GRIEVANCE_TAG[item.status] || 'green'}
                title={item.complaintType}
                subtitle={`${item.id}${item.pickupId ? ` · Pickup ${item.pickupId}` : ''}`}
                meta={<StatusBadge status={item.status} />}
                defaultOpen={saved === item.id || idx === 0}
              >
                <div style={{ display: 'grid', gap: 12 }}>
                  <p style={{ margin: 0, color: 'var(--wl-ink)' }}>{item.description}</p>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    {item.pickupId && (
                      <Link to={'/track?request=' + item.pickupId} className="wl-btn wl-btn-sm" style={{ background: 'var(--wl-surface-raised)' }}>
                        <TruckIcon size={15} />
                        <span>Track {item.pickupId}</span>
                      </Link>
                    )}
                    {collector && (
                      <span className="wl-badge wl-badge-neutral">
                        Contact via {item.contactMethod}: {item.contactMethod === 'Email' ? item.email : item.mobile}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="wl-section-label" style={{ padding: 0, marginBottom: 6 }}>Timeline</p>
                    <ol style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4, fontSize: 13 }}>
                      {item.history.map(entry => (
                        <li key={entry.status}>
                          <strong style={{ color: 'var(--wl-ink)' }}>{entry.status}</strong> · {dateTime.format(new Date(entry.at))}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {collector && next && (
                    <div>
                      <button
                        type="button"
                        className="wl-btn wl-btn-primary wl-btn-sm"
                        disabled={busy}
                        onClick={() => save(
                          () => api.patch('/api/grievances/' + item.id + '/status', { status: next }),
                          `Grievance ${item.id} marked as ${next}.`
                        )}
                      >
                        <CheckIcon size={15} />
                        <span>Mark as {next}</span>
                      </button>
                    </div>
                  )}
                </div>
              </ExpandableCard>
            );
          })}
        </div>
      )}

      {data && data.total > data.limit && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button
            type="button"
            className="wl-btn wl-btn-sm"
            disabled={page === 1 || busy}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span style={{ fontSize: 13, color: 'var(--wl-muted)' }}>Page {page}</span>
          <button
            type="button"
            className="wl-btn wl-btn-sm"
            disabled={page * data.limit >= data.total || busy}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {!collector && data && (
        <ModalSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Submit a grievance"
          subtitle="Provide details so a collector or coordinator can review your request."
        >
          <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
            <div className="wl-form-grid">
              <Field name="complaintType" label="Complaint type" options={data.complaintTypes} required />
              <Field name="pickupId" label="Pickup request ID (optional)" defaultValue={initialPickup} placeholder="WL-261211-..." />
              <Field
                name="contactMethod"
                label="Preferred contact method"
                options={data.contactMethods}
                required
                value={contactMethod}
                onChange={event => setContactMethod(event.target.value)}
              />
              <Field
                name="mobile"
                label="Mobile number"
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                placeholder="10-digit mobile"
                required={Boolean(contactMethod && contactMethod !== 'Email')}
              />
              <Field
                name="description"
                label="Description"
                minLength={15}
                maxLength={2000}
                multiline
                required
                placeholder="Describe what happened (at least 15 characters)…"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="wl-btn" onClick={() => setSheetOpen(false)}>Cancel</button>
              <button className="wl-btn wl-btn-primary" disabled={busy}>
                {busy ? 'Submitting…' : 'Submit grievance'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}

      {!collector && data && (
        <Fab onClick={() => setSheetOpen(true)} icon={<PlusIcon size={19} />} label="New grievance" />
      )}
    </div>
  );
}
