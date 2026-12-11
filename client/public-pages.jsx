import { useState } from 'react';
import { Link } from 'react-router-dom';
import pickupSvg from '../assets/icons/pickup.svg';
import recycleSvg from '../assets/icons/recycle.svg';
import rewardSvg from '../assets/icons/reward.svg';
import supportSvg from '../assets/icons/support.svg';
import { api, messageFor } from './api';
import {
  EmptyState,
  Fab,
  Field,
  FilterChips,
  ListRow,
  Message,
  PageHeader,
  SegmentedControl,
  SkeletonList,
  SuccessCheck,
  useResource,
  useToast
} from './ui';
import {
  ChevronRightIcon,
  ExternalIcon,
  MailIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
  TrophyIcon
} from './icons';

const ABOUT_ITEMS = [
  {
    title: 'Mission',
    tag: 'Core',
    text: 'To make waste collection, segregation, and recycling services accessible to every citizen through a transparent public portal.'
  },
  {
    title: 'Vision',
    tag: 'Impact',
    text: 'To build cleaner urban and rural communities where recoverable waste returns to productive use.'
  },
  {
    title: 'Objectives',
    tag: 'Operations',
    text: 'Enable scheduled pickup, improve segregation, reward verified recycling, and support local authorities with citizen-ready data.'
  },
  {
    title: 'Importance of Recycling',
    tag: 'Sustainability',
    text: 'Recycling reduces landfill pressure, conserves raw materials, improves public hygiene, and creates a circular economy.'
  },
  {
    title: 'Civic Initiative',
    tag: 'Public Service',
    text: 'The portal is designed in the spirit of national cleanliness and digital public service missions.'
  },
  {
    title: 'Citizen Role',
    tag: 'Participation',
    text: 'Citizens can segregate waste at source, request pickups, track status, and participate in local green campaigns.'
  }
];

export function About() {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow="About WasteLoop"
        title="Cleaner cities through circular waste collection"
        subtitle="WasteLoop supports digital pickup requests, source segregation guidance, and transparent citizen participation."
        backTo="/"
        backLabel="Home"
        actions={<Link to="/services" className="wl-btn wl-btn-primary wl-btn-sm">Explore services</Link>}
      />
      <div className="wl-grid-3">
        {ABOUT_ITEMS.map((item, idx) => (
          <article key={item.title} className="wl-card wl-stagger" style={{ '--stagger': idx }}>
            <span className="wl-badge wl-badge-done" style={{ marginBottom: 10 }}>{item.tag}</span>
            <h2 className="wl-card-title">{item.title}</h2>
            <p className="wl-card-sub" style={{ lineHeight: 1.6 }}>{item.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

const SERVICE_CARDS = [
  {
    title: 'Pickup Request',
    desc: 'Schedule dry, wet, plastic, metal, paper, e-waste, or hazardous waste pickup.',
    to: '/pickup',
    icon: <img src={pickupSvg} alt="" width="24" height="24" />,
    tone: ''
  },
  {
    title: 'Waste Segregation',
    desc: 'Check approved bin rules and sorting practices for safer handling.',
    to: '/waste-guide',
    icon: <img src={recycleSvg} alt="" width="24" height="24" />,
    tone: 'navy'
  },
  {
    title: 'Green Rewards',
    desc: 'Earn points and downloadable certificates for every completed pickup.',
    to: '/dashboard',
    icon: <img src={rewardSvg} alt="" width="24" height="24" />,
    tone: 'accent'
  },
  {
    title: 'Community Leaderboard',
    desc: 'View citizens ranked by green points earned from responsible recycling.',
    to: '/leaderboard',
    icon: <TrophyIcon size={19} />,
    tone: 'accent'
  },
  {
    title: 'Complaint Support',
    desc: 'Report missed or delayed pickups and follow resolution progress.',
    to: '/grievance',
    icon: <img src={supportSvg} alt="" width="24" height="24" />,
    tone: 'navy'
  },
  {
    title: 'Help Desk',
    desc: 'Send general feedback or support inquiries to the WasteLoop team.',
    to: '/contact',
    icon: <MailIcon size={19} />,
    tone: ''
  }
];

export function Services() {
  const [q, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const all = useResource('/api/centers');
  const filters = new URLSearchParams({ q, category });
  const filtered = useResource(q || category ? '/api/centers?' + filters : null);
  const result = q || category ? filtered : all;
  const categoryChips = [
    { value: '', label: 'All categories' },
    ...(all.data?.categories ?? []).map(c => ({ value: c, label: c }))
  ];

  return (
    <div style={{ display: 'grid', gap: 28 }}>
      <PageHeader
        eyebrow="Citizen services"
        title="Services & Recycling Centres"
        subtitle="Jump directly to any WasteLoop workflow or find an authorised recycling centre near you."
        backTo="/"
        backLabel="Home"
      />

      <section>
        <p className="wl-section-label" style={{ padding: 0, marginBottom: 12 }}>Available tools</p>
        <div className="wl-grid-3">
          {SERVICE_CARDS.map((card, idx) => (
            <Link
              key={card.title}
              to={card.to}
              className="wl-card wl-card-interactive wl-stagger"
              style={{ '--stagger': idx, display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className={`wl-row-icon ${card.tone}`} aria-hidden="true">{card.icon}</span>
                <ChevronRightIcon size={17} style={{ color: 'var(--wl-muted)' }} />
              </div>
              <h2 className="wl-card-title">{card.title}</h2>
              <p className="wl-card-sub">{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <p className="wl-section-label" style={{ padding: 0, marginBottom: 12 }}>Authorised directory</p>
        <div style={{ display: 'grid', gap: 14, marginBottom: 18 }}>
          <div className="wl-search-field">
            <SearchIcon size={18} />
            <input
              id="center-search"
              aria-label="Search city or recycling centre"
              className="wl-input"
              type="search"
              placeholder="Search by city or centre name…"
              value={q}
              maxLength={100}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
          {categoryChips.length > 1 && (
            <FilterChips
              label="Filter by accepted waste category"
              options={categoryChips}
              value={category}
              onChange={setCategory}
            />
          )}
        </div>

        <Message error={result.error} />
        {result.loading && <SkeletonList count={4} height={92} />}
        {!result.loading && result.data?.items.length === 0 && (
          <EmptyState
            icon={<MapPinIcon size={24} />}
            title="No recycling centres match"
            description="Try clearing the category chip or searching a different city name."
            action={
              (q || category) && (
                <button type="button" className="wl-btn wl-btn-sm" onClick={() => { setQuery(''); setCategory(''); }}>
                  Clear filters
                </button>
              )
            }
          />
        )}

        {!result.loading && result.data?.items.length > 0 && (
          <div className="wl-grid-3">
            {result.data.items.map((center, idx) => (
              <article
                key={center.name}
                className="wl-card wl-stagger"
                style={{ '--stagger': idx, display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <h3 className="wl-card-title">{center.name}</h3>
                    <p className="wl-card-sub">{center.city}</p>
                  </div>
                  <span className="wl-badge wl-badge-done">★ {Number(center.rating).toFixed(1)}</span>
                </div>
                <div className="wl-chips">
                  {center.accepts.map(type => (
                    <span key={type} className="wl-badge wl-badge-neutral">{type}</span>
                  ))}
                </div>
                <p className="wl-card-sub">Helpline: {center.helpline}</p>
                <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                  <a
                    className="wl-btn wl-btn-sm"
                    style={{ background: 'var(--wl-surface-raised)', width: '100%' }}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={'https://www.google.com/maps/search/?' + new URLSearchParams({
                      api: '1',
                      query: center.name + ', ' + center.city + ', India'
                    })}
                  >
                    <MapPinIcon size={15} />
                    <span>Open in Google Maps</span>
                    <ExternalIcon size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Fab to="/pickup" icon={<PlusIcon size={19} />} label="Request pickup" />
    </div>
  );
}

export function Leaderboard() {
  const [q, setQuery] = useState('');
  const [sort, setSort] = useState('points');
  const result = useResource('/api/leaderboard?' + new URLSearchParams({ q, sort }));

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow="Green points"
        title="Community Leaderboard"
        subtitle="See citizens ranked by Green Points earned from completed waste pickups."
        backTo="/"
        backLabel="Home"
        actions={<Link to="/pickup" className="wl-btn wl-btn-primary wl-btn-sm">Earn points</Link>}
      />

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="wl-search-field">
          <SearchIcon size={18} />
          <input
            id="leaderboard-search"
            aria-label="Search first name or city"
            className="wl-input"
            type="search"
            placeholder="Search first name or city…"
            value={q}
            maxLength={100}
            onChange={event => setQuery(event.target.value)}
          />
        </div>
        <SegmentedControl
          label="Sort leaderboard"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'points', label: 'Top points' },
            { value: 'city', label: 'By city' }
          ]}
        />
      </div>

      <Message error={result.error} />
      {result.loading && <SkeletonList count={5} height={66} />}

      {!result.loading && result.data?.length === 0 && (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="No leaderboard entries found"
          description="Complete pickups to appear on the community leaderboard, or broaden your search."
        />
      )}

      {!result.loading && result.data?.length > 0 && (
        <>
          {/* Mobile rounded list rows */}
          <div className="wl-mobile-only">
            <div className="wl-list">
              {result.data.map(({ name, city, points }, index) => (
                <ListRow
                  key={`${name}-${city}-${index}`}
                  index={index}
                  icon={<strong style={{ fontSize: 13 }}>#{index + 1}</strong>}
                  iconTone={index < 3 ? 'accent' : ''}
                  title={name}
                  subtitle={city}
                  badge={<span className="wl-badge wl-badge-done">{points.toLocaleString()} pts</span>}
                />
              ))}
            </div>
          </div>

          {/* Desktop wider table */}
          <div className="wl-desktop-only wl-table-wrap">
            <table className="wl-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Citizen</th>
                  <th>City</th>
                  <th>Green Points</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map(({ name, city, points }, index) => (
                  <tr key={`${name}-${city}-${index}`}>
                    <td>
                      <span className={`wl-badge ${index < 3 ? 'wl-badge-pending' : 'wl-badge-neutral'}`}>
                        #{index + 1}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{name}</td>
                    <td style={{ color: 'var(--wl-muted)' }}>{city}</td>
                    <td>
                      <span className="wl-badge wl-badge-done">{points.toLocaleString()} pts</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export function Contact() {
  const toast = useToast();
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
      toast.show('Message recorded for citizen support review.');
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 740, display: 'grid', gap: 20 }}>
      <PageHeader
        eyebrow="Citizen support"
        title="Contact WasteLoop"
        subtitle="Send a service question or feedback to the support desk. For a specific pickup issue, you can also file a tracked grievance."
        backTo="/"
        backLabel="Home"
        actions={<Link to="/grievance" className="wl-btn wl-btn-sm">Tracked grievances</Link>}
      />

      <form className="wl-panel" onSubmit={submit}>
        <div className="wl-form-grid">
          <Field label="Name" name="name" required minLength={2} maxLength={100} placeholder="Your full name" />
          <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
          <Field label="Subject" name="subject" className="full" required minLength={2} maxLength={150} placeholder="How can we help?" />
          <Field label="Message" name="message" multiline required minLength={10} maxLength={2000} placeholder="Share details of your question or feedback…" />
        </div>
        <div className="wl-form-actions">
          <button className="wl-btn wl-btn-primary" disabled={busy}>
            {sent ? <SuccessCheck size={17} /> : <MailIcon size={17} />}
            <span>{busy ? 'Sending…' : 'Submit message'}</span>
          </button>
        </div>
        <Message error={error}>{sent ? 'Your message was recorded for citizen support review.' : ''}</Message>
      </form>
    </div>
  );
}
