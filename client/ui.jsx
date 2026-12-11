import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, messageFor } from './api';
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  MoreVerticalIcon,
  RecycleIcon
} from './icons';

/* Toast System */
const ToastContext = createContext({ show: () => {} });

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((message, tone = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(list => [...list.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts(list => list.filter(item => item.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="wl-toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map(item => (
          <div key={item.id} className={`wl-toast ${item.tone}`} role="status">
            <span className="wl-toast-icon" aria-hidden="true">
              {item.tone === 'error' ? <AlertIcon size={17} /> : <SuccessCheck size={17} />}
            </span>
            <span className="wl-toast-msg">{item.message}</span>
            <button
              type="button"
              className="wl-icon-btn"
              style={{ width: 28, height: 28 }}
              aria-label="Dismiss notification"
              onClick={() => setToasts(list => list.filter(t => t.id !== item.id))}
            >
              <CloseIcon size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export function SuccessCheck({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="wl-check-anim"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function RecycleSpinner({ label = 'Loading…' }) {
  return (
    <div className="wl-recycle-spin" role="status" aria-live="polite">
      <RecycleIcon size={20} />
      <span>{label}</span>
    </div>
  );
}

/* Page Header + Breadcrumbs */
export function PageHeader({ eyebrow, title, subtitle, backTo, backLabel = 'Back', breadcrumbs, actions }) {
  return (
    <header className="wl-page-header">
      <div className="wl-page-header-copy">
        {(backTo || breadcrumbs?.length) && (
          <div className="wl-breadcrumbs" style={{ marginBottom: 8 }}>
            {backTo && (
              <Link to={backTo} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 500 }}>
                <ArrowLeftIcon size={15} /> {backLabel}
              </Link>
            )}
            {breadcrumbs?.map((crumb, index) => (
              <span key={crumb.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {(backTo || index > 0) && <span aria-hidden="true">/</span>}
                {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
              </span>
            ))}
          </div>
        )}
        {eyebrow && <p className="wl-section-label">{eyebrow}</p>}
        <h1 className="wl-page-title">{title}</h1>
        {subtitle && <p className="wl-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="wl-page-header-actions">{actions}</div>}
    </header>
  );
}

/* Compatibility Hero wrapper */
export function Hero({ title, eyebrow, backTo, backLabel, actions, children }) {
  return <PageHeader eyebrow={eyebrow} title={title} subtitle={children} backTo={backTo} backLabel={backLabel} actions={actions} />;
}

export function Message({ error, children }) {
  if (!error && !children) return null;
  const tone = error ? 'error' : 'success';
  return (
    <div className={`wl-alert ${tone}`} role={error ? 'alert' : 'status'}>
      {error ? <AlertIcon size={18} /> : <SuccessCheck size={18} />}
      <span>{error || children}</span>
    </div>
  );
}

export function Field({ label, name, options, multiline, className = '', ...props }) {
  const id = useId();
  return (
    <label className={`wl-field ${multiline ? 'full' : ''} ${className}`} htmlFor={id}>
      <span className="wl-field-label">{label}</span>
      {multiline ? (
        <textarea id={id} className="wl-input" name={name} {...props} />
      ) : options ? (
        <select id={id} className="wl-input" name={name} {...props}>
          <option value="">Select an option</option>
          {options.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      ) : (
        <input id={id} className="wl-input" name={name} {...props} />
      )}
    </label>
  );
}

/* Status Badge */
const STATUS_CLASS = {
  Pending: 'wl-badge-pending',
  Submitted: 'wl-badge-pending',
  'Collector Assigned': 'wl-badge-assigned',
  'Under Review': 'wl-badge-assigned',
  'In Progress': 'wl-badge-progress',
  Assigned: 'wl-badge-progress',
  Completed: 'wl-badge-done',
  Resolved: 'wl-badge-done'
};

export function StatusBadge({ status }) {
  const tone = STATUS_CLASS[status] || 'wl-badge-neutral';
  return (
    <span className={`wl-badge ${tone}`}>
      <span className="wl-badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

/* Segmented Control with Sliding Indicator */
export function SegmentedControl({ options, value, onChange, label }) {
  const trackRef = useRef(null);
  const btnRefs = useRef([]);
  const [thumb, setThumb] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const activeIndex = options.findIndex(item => item.value === value);
    const activeBtn = btnRefs.current[activeIndex];
    if (!activeBtn) return;
    setThumb({ left: activeBtn.offsetLeft, width: activeBtn.offsetWidth, ready: true });
  }, [value, options]);

  return (
    <div ref={trackRef} className="wl-segmented" role="tablist" aria-label={label}>
      {thumb.ready && (
        <span
          className="wl-segmented-thumb"
          aria-hidden="true"
          style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
        />
      )}
      {options.map((option, index) => (
        <button
          key={option.value}
          ref={el => { btnRefs.current[index] = el; }}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className="wl-segmented-btn"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* Filter Chips */
export function FilterChips({ options, value, onChange, label = 'Filter options' }) {
  return (
    <div className="wl-chips" role="group" aria-label={label}>
      {options.map(option => {
        const optValue = typeof option === 'string' ? option : option.value;
        const optLabel = typeof option === 'string' ? option : option.label;
        const active = value === optValue;
        return (
          <button
            key={optValue || 'all'}
            type="button"
            aria-pressed={active}
            className={`wl-chip ${active ? 'active' : ''}`}
            onClick={() => onChange(optValue)}
          >
            {optLabel}
          </button>
        );
      })}
    </div>
  );
}

/* Rounded List Row */
export function ListRow({ icon, iconTone = '', title, subtitle, time, badge, actions, onClick, to, index = 0 }) {
  const content = (
    <>
      <span className={`wl-row-icon ${iconTone}`} aria-hidden="true">{icon}</span>
      <div className="wl-row-body">
        <p className="wl-row-title">{title}</p>
        {subtitle && <p className="wl-row-sub">{subtitle}</p>}
      </div>
      <div className="wl-row-end">
        {(time || badge) && (
          <div className="wl-row-meta">
            {time && <span className="wl-row-time">{time}</span>}
            {badge}
          </div>
        )}
        {actions}
      </div>
    </>
  );

  const style = { '--stagger': index };
  if (to) {
    return (
      <Link to={to} className="wl-list-row interactive wl-stagger" style={style}>
        {content}
      </Link>
    );
  }
  return (
    <div
      className={`wl-list-row wl-stagger ${onClick ? 'interactive' : ''}`}
      style={style}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    >
      {content}
    </div>
  );
}

/* Expandable Card with Coloured Tag */
export function ExpandableCard({ title, subtitle, meta, tagColor = 'green', defaultOpen = false, children, index = 0 }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <article className="wl-exp-card wl-stagger" data-open={open} style={{ '--stagger': index }}>
      <button
        type="button"
        className="wl-exp-trigger"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        <span className={`wl-exp-tag ${tagColor}`} aria-hidden="true" />
        <div className="wl-row-body">
          <div className="wl-row-title" style={{ whiteSpace: 'normal' }}>{title}</div>
          {subtitle && <div className="wl-row-sub" style={{ whiteSpace: 'normal' }}>{subtitle}</div>}
        </div>
        <div className="wl-row-end">
          {meta}
          <ChevronDownIcon size={18} className="wl-exp-chevron" />
        </div>
      </button>
      {open && <div className="wl-exp-body">{children}</div>}
    </article>
  );
}

/* Dropdown Action Menu */
export function ActionMenu({ items, label = 'More actions' }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = e => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="wl-menu-wrap" onClick={e => e.stopPropagation()}>
      <button
        type="button"
        className="wl-icon-btn"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(v => !v)}
      >
        <MoreVerticalIcon size={18} />
      </button>
      {open && (
        <div className="wl-menu" role="menu">
          {items.map(item => item.to ? (
            <Link
              key={item.label}
              to={item.to}
              role="menuitem"
              className={`wl-menu-item ${item.danger ? 'danger' : ''}`}
              onClick={() => setOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ) : item.href ? (
            <a
              key={item.label}
              href={item.href}
              role="menuitem"
              className={`wl-menu-item ${item.danger ? 'danger' : ''}`}
              onClick={() => setOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </a>
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={`wl-menu-item ${item.danger ? 'danger' : ''}`}
              onClick={() => { setOpen(false); item.onClick?.(); }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* Modal (desktop) / Bottom Sheet (mobile) */
export function ModalSheet({ open, onClose, title, subtitle, children, actions }) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="wl-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wl-modal-title" onClick={onClose}>
      <div className="wl-modal" onClick={e => e.stopPropagation()}>
        <span className="wl-sheet-handle" aria-hidden="true" />
        <div className="wl-modal-head">
          <div>
            <h2 id="wl-modal-title" className="wl-modal-title">{title}</h2>
            {subtitle && <p className="wl-card-sub" style={{ marginTop: 4 }}>{subtitle}</p>}
          </div>
          <button type="button" className="wl-icon-btn" aria-label="Close dialog" onClick={onClose}>
            <CloseIcon size={18} />
          </button>
        </div>
        <div>{children}</div>
        {actions && <div className="wl-modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

/* Confirm Dialog */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <ModalSheet
      open={open}
      onClose={onCancel}
      title={title}
      actions={
        <>
          <button type="button" className="wl-btn" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={`wl-btn ${danger ? 'wl-btn-danger' : 'wl-btn-primary'}`} disabled={busy} onClick={onConfirm}>
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ margin: 0, color: 'var(--wl-muted)', fontSize: 14 }}>{message}</p>
    </ModalSheet>
  );
}

/* Floating Action Button */
export function Fab({ to, onClick, icon, label }) {
  if (to) {
    return (
      <Link to={to} className="wl-fab">
        {icon}
        <span>{label}</span>
      </Link>
    );
  }
  return (
    <button type="button" className="wl-fab" onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

/* Skeleton Loader */
export function SkeletonList({ count = 4, height = 72 }) {
  return (
    <div className="wl-list" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="wl-skeleton" style={{ height }} />
      ))}
    </div>
  );
}

/* CountUp Stat */
export function CountUp({ value, decimals = 0 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(target);
      return;
    }
    const duration = 380;
    const start = performance.now();
    let frame;
    const step = now => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return <>{display.toLocaleString('en-IN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}</>;
}

/* Scroll Reveal */
export function Reveal({ children, className = '' }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!ref.current || !('IntersectionObserver' in window)) {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      observer.disconnect();
    }, { threshold: 0.1 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`wl-reveal ${seen ? 'in' : ''} ${className}`}>{children}</div>;
}

/* Empty State */
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="wl-empty" role="status">
      <span className="wl-empty-icon" aria-hidden="true">{icon || <RecycleIcon size={24} />}</span>
      <strong style={{ color: 'var(--wl-ink)', fontSize: 16 }}>{title}</strong>
      {description && <p style={{ margin: 0, maxWidth: 380, fontSize: 13 }}>{description}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}

/* Resource hook (unchanged contract) */
export function useResource(path, refresh = 0) {
  const [result, setResult] = useState({ data: null, error: '', loading: Boolean(path) });
  useEffect(() => {
    if (!path) {
      setResult({ data: null, error: '', loading: false });
      return;
    }
    const controller = new AbortController();
    setResult({ data: null, error: '', loading: true });
    api.get(path, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ data, error: '', loading: false });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ data: null, error: messageFor(error), loading: false });
    });
    return () => controller.abort();
  }, [path, refresh]);
  return result;
}
