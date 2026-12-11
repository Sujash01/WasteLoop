import { Link } from 'react-router-dom';
import pickupSvg from '../assets/icons/pickup.svg';
import recycleSvg from '../assets/icons/recycle.svg';
import rewardSvg from '../assets/icons/reward.svg';
import supportSvg from '../assets/icons/support.svg';
import wasteManagementSvg from '../assets/images/waste-management.svg';
import { ExpandableCard, Fab, ListRow, Reveal } from './ui';
import { useSession } from './session';
import {
  ArrowRightIcon,
  ChevronRightIcon,
  GridIcon,
  PlusIcon,
  RecycleIcon
} from './icons';

const SERVICES = [
  {
    title: 'Request pickup',
    desc: 'Schedule household or bulk waste collection and drop an exact map pin.',
    to: '/pickup',
    badge: '1 min',
    icon: <img src={pickupSvg} alt="" width="24" height="24" />,
    tone: ''
  },
  {
    title: 'Track request',
    desc: 'Follow live collector updates, route map, receipt, and recycling certificate.',
    to: '/track',
    badge: 'Live',
    icon: <img src={supportSvg} alt="" width="24" height="24" />,
    tone: 'navy'
  },
  {
    title: 'Waste guide',
    desc: 'Check green, blue, and hazardous bin rules before you segregate.',
    to: '/waste-guide',
    badge: '12 items',
    icon: <img src={recycleSvg} alt="" width="24" height="24" />,
    tone: ''
  },
  {
    title: 'Green rewards & leaderboard',
    desc: 'Earn points for completed pickups and see top cities.',
    to: '/leaderboard',
    badge: 'Rankings',
    icon: <img src={rewardSvg} alt="" width="24" height="24" />,
    tone: 'accent'
  }
];

const STEPS = [
  { step: '01', title: 'Segregate', text: 'Sort dry, wet, e-waste, and hazardous streams at source.' },
  { step: '02', title: 'Request', text: 'Pick a date, upload a photo if helpful, and set your pickup pin.' },
  { step: '03', title: 'Track', text: 'Watch collector assignment and progress updates in real time.' },
  { step: '04', title: 'Recycle', text: 'Earn Green Points and download your completion certificate.' }
];

const ANNOUNCEMENTS = [
  {
    date: '06 Aug 2026',
    tag: 'green',
    title: '40 additional urban local bodies added',
    detail: 'Pilot integration opened for urban local bodies in 40 additional cities in the demonstration scenario.'
  },
  {
    date: '22 Jul 2026',
    tag: 'orange',
    title: 'Green Points certificates available',
    detail: 'Printable recycling certificates are automatically unlocked for every completed waste pickup milestone.'
  },
  {
    date: '10 Jul 2026',
    tag: 'navy',
    title: 'Updated household segregation guide',
    detail: 'Fresh dry, wet, e-waste, and hazardous bin guidance is now searchable in the Waste Guide.'
  }
];

function HeroIllustration() {
  return (
    <img
      src={wasteManagementSvg}
      alt="Illustration of sorted recycling bins and civic waste collection"
      style={{ width: '100%', height: 'auto', borderRadius: '14px' }}
    />
  );
}

export default function WasteLoopHome({ children }) {
  const { user } = useSession();
  const isCollector = user?.role === 'collector';

  return (
    <div style={{ display: 'grid', gap: 28 }}>
      {/* Hero Panel */}
      <section className="wl-panel" style={{ padding: 'clamp(22px, 4vw, 38px)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 28,
            alignItems: 'center'
          }}
        >
          <div>
            <p className="wl-section-label" style={{ padding: 0, marginBottom: 10 }}>
              Citizen & collector services · Recycling portal
            </p>
            <h1
              style={{
                margin: '0 0 14px',
                fontSize: 'clamp(26px, 4vw, 40px)',
                fontWeight: 600,
                lineHeight: 1.15,
                letterSpacing: '-0.025em'
              }}
            >
              Waste collection that <span style={{ color: 'var(--wl-primary)' }}>closes the loop.</span>
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--wl-muted)', fontSize: 15, maxWidth: 500 }}>
              Schedule doorstep pickups, check segregation rules, locate nearby recycling centres, and track every request live.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {isCollector ? (
                <Link to="/dashboard" className="wl-btn wl-btn-primary">
                  <GridIcon size={17} />
                  <span>Open collector queue</span>
                  <ArrowRightIcon size={16} />
                </Link>
              ) : (
                <Link to="/pickup" className="wl-btn wl-btn-primary">
                  <PlusIcon size={17} />
                  <span>Request pickup</span>
                  <ArrowRightIcon size={16} />
                </Link>
              )}
              <Link to={user ? '/track' : '/services'} className="wl-btn" style={{ background: 'var(--wl-surface-raised)' }}>
                <span>{user ? 'Track request' : 'Find centres'}</span>
              </Link>
            </div>
          </div>

          <div
            style={{
              padding: 20,
              borderRadius: 'var(--wl-r-card)',
              background: 'var(--wl-surface-raised)'
            }}
          >
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Quick Services List */}
      <Reveal>
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <p className="wl-section-label" style={{ padding: 0, margin: 0 }}>Services</p>
            <Link to="/services" className="wl-btn wl-btn-ghost wl-btn-sm">
              <span>See all</span>
              <ChevronRightIcon size={15} />
            </Link>
          </div>
          <div className="wl-list">
            {SERVICES.map((item, idx) => (
              <ListRow
                key={item.to}
                index={idx}
                to={item.to}
                icon={item.icon}
                iconTone={item.tone}
                title={item.title}
                subtitle={item.desc}
                badge={<span className="wl-badge wl-badge-neutral">{item.badge}</span>}
                actions={<ChevronRightIcon size={18} style={{ color: 'var(--wl-muted)' }} />}
              />
            ))}
          </div>
        </section>
      </Reveal>

      {/* How it works */}
      <Reveal>
        <section>
          <p className="wl-section-label" style={{ padding: 0, marginBottom: 12 }}>How it works</p>
          <div className="wl-grid-4">
            {STEPS.map(item => (
              <article key={item.step} className="wl-card">
                <span className="wl-badge wl-badge-done" style={{ marginBottom: 10 }}>{item.step}</span>
                <h2 className="wl-card-title">{item.title}</h2>
                <p className="wl-card-sub">{item.text}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Community Impact (passed as children from main.jsx) */}
      {children}

      {/* Expandable Announcements */}
      <Reveal>
        <section>
          <p className="wl-section-label" style={{ padding: 0, marginBottom: 12 }}>Announcements</p>
          <div className="wl-list">
            {ANNOUNCEMENTS.map((item, idx) => (
              <ExpandableCard
                key={item.date}
                index={idx}
                tagColor={item.tag}
                title={item.title}
                subtitle={item.date}
                defaultOpen={idx === 0}
              >
                <p style={{ margin: 0 }}>{item.detail}</p>
              </ExpandableCard>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Bottom CTA Panel */}
      <Reveal>
        <section
          className="wl-panel"
          style={{
            background: 'var(--wl-forest)',
            color: '#e7f5ec',
            display: 'grid',
            justifyItems: 'start',
            gap: 16
          }}
        >
          <div>
            <p className="wl-section-label" style={{ padding: 0, color: '#9ee0b8', marginBottom: 4 }}>Ready to recycle</p>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>
              {isCollector ? 'Check active citizen pickup requests.' : 'Ready to clear your first pickup?'}
            </h2>
          </div>
          <Link
            to={isCollector ? '/dashboard' : '/pickup'}
            className="wl-btn wl-btn-accent"
          >
            <RecycleIcon size={17} />
            <span>{isCollector ? 'Open dashboard' : 'Request pickup'}</span>
          </Link>
        </section>
      </Reveal>

      <Fab
        to={isCollector ? '/dashboard' : '/pickup'}
        icon={isCollector ? <GridIcon size={19} /> : <PlusIcon size={19} />}
        label={isCollector ? 'Queue' : 'Request pickup'}
      />
    </div>
  );
}
