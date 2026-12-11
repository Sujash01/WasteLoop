import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Message, StatusBadge, useResource } from './ui';
import './pickup-map.css';

const india = { lat: 22.5, lng: 79.5 };
let leaflet;

function loadLeaflet() {
  leaflet ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/media/leaflet/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = () => {
      script.remove();
      reject(new Error('The map could not load.'));
    };
    document.head.append(script);
  }).catch(error => {
    leaflet = undefined;
    throw error;
  });
  return leaflet;
}

function MapCanvas({ center, zoom, pin, approximate = false, onSelect }) {
  const container = useRef(null);
  const view = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [tileError, setTileError] = useState(false);
  const { lat, lng } = center;
  const pinLat = pin?.lat;
  const pinLng = pin?.lng;

  useEffect(() => {
    let active = true;
    let map;
    setReady(false);
    setError('');
    setTileError(false);
    loadLeaflet().then(L => {
      if (!active) return;
      map = L.map(container.current, { scrollWheelZoom: false }).setView([lat, lng], zoom);
      L.control.scale({ imperial: false }).addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).on('tileerror', () => setTileError(true))
        .on('tileload', () => setTileError(false))
        .addTo(map);
      const icon = L.divIcon({
        className: 'pickup-map-marker',
        html: '<span></span>',
        iconSize: [32, 38],
        iconAnchor: [16, 34]
      });
      view.current = { L, map, icon, marker: null };
      setReady(true);
    }).catch(() => {
      if (active) setError('The map could not load. Try refreshing the page.');
    });
    return () => {
      active = false;
      view.current = null;
      map?.remove();
    };
  }, [lat, lng, zoom]);

  useEffect(() => {
    if (!ready || !view.current) return;
    const current = view.current;
    current.marker?.remove();
    current.marker = null;
    if (pinLat === undefined || pinLng === undefined) return;
    const point = [pinLat, pinLng];
    current.marker = approximate
      ? current.L.circleMarker(point, {
        radius: 17,
        color: '#167448',
        weight: 2,
        dashArray: '4 4',
        fillColor: '#1f9d5b',
        fillOpacity: 0.28,
        interactive: false
      })
      : current.L.marker(point, { icon: current.icon, interactive: false, keyboard: false });
    current.marker.addTo(current.map);
  }, [approximate, pinLat, pinLng, ready]);

  function useMapCenter() {
    const point = view.current.map.getCenter().wrap();
    onSelect({ lat: Math.max(-85, Math.min(85, point.lat)), lng: point.lng });
  }

  return (
    <div className="pickup-map-canvas">
      <link rel="stylesheet" href="/media/leaflet/leaflet.css" />
      <div className="pickup-map-stage">
        <div
          className="pickup-map-surface"
          ref={container}
          role="region"
          aria-label={onSelect ? 'Pan and zoom to select the pickup point' : 'Pickup location map'}
        />
        {ready && onSelect && <span className="pickup-map-crosshair" aria-hidden="true" />}
        {ready && !onSelect && (
          <button
            type="button"
            className="pickup-map-recenter"
            onClick={() => view.current.map.setView([lat, lng], zoom)}
          >
            Recenter map
          </button>
        )}
      </div>
      {onSelect && (
        <div className="pickup-map-picker-actions">
          <p>Pan and zoom until the crosshair is over the pickup spot.</p>
          <button type="button" className="wl-btn wl-btn-primary wl-btn-sm" disabled={!ready || tileError} onClick={useMapCenter}>
            Set pin here
          </button>
        </div>
      )}
      <Message error={error || (tileError ? 'Some map tiles did not load. Try zooming or refreshing.' : '')}>
        {!ready && !error ? 'Loading map…' : ''}
      </Message>
    </div>
  );
}

function usePickupArea(pincode, enabled) {
  return useResource(enabled && /^\d{6}$/.test(pincode) ? '/api/pickup-areas/' + pincode : null);
}

export function PickupPinPicker({ pincode, pin, onSelect }) {
  const [open, setOpen] = useState(false);
  const validPinCode = /^\d{6}$/.test(pincode);
  return (
    <div className="pickup-map-picker">
      <div className="pickup-map-picker-heading">
        <div>
          <strong style={{ fontSize: 14 }}>Exact pickup pin</strong>
          <p>{pin ? 'Pin selected. Submit the form to save it.' : 'Optional. Enter a 6-digit PIN code, then set a pin for the entrance.'}</p>
        </div>
        <div className="pickup-map-picker-buttons">
          {pin && (
            <button type="button" className="wl-btn wl-btn-sm" style={{ background: 'var(--wl-surface)' }} onClick={() => onSelect(null)}>
              Clear pin
            </button>
          )}
          <button
            type="button"
            className="wl-btn wl-btn-sm"
            style={{ background: 'var(--wl-surface)' }}
            disabled={!validPinCode}
            aria-expanded={open && validPinCode}
            onClick={() => setOpen(value => !value)}
          >
            {open && validPinCode ? 'Close map' : 'Choose on map'}
          </button>
        </div>
      </div>
      {open && validPinCode && <PinSelection key={pincode} pincode={pincode} pin={pin} onSelect={onSelect} />}
    </div>
  );
}

function PinSelection({ pincode, pin, onSelect }) {
  const [startingPin] = useState(pin);
  const area = usePickupArea(pincode, !startingPin);
  const areaCenter = area.data?.center;
  if (!startingPin && area.loading) return <div style={{ padding: 14, fontSize: 13, color: 'var(--wl-muted)' }}>Finding PIN area…</div>;
  return (
    <MapCanvas
      center={startingPin || areaCenter || india}
      zoom={startingPin ? 17 : areaCenter ? 14 : 5}
      pin={pin}
      onSelect={onSelect}
    />
  );
}

export function PickupMap({ request }) {
  const { address, city, mapPin, pincode, pickupDate, status, collectorName } = request;
  const area = usePickupArea(pincode, !mapPin);
  const center = mapPin || area.data?.center;
  const locating = !mapPin && area.loading;

  return (
    <section className="pickup-map-section" aria-labelledby="pickup-map-title">
      <div className="pickup-map-panel">
        <header className="pickup-map-heading">
          <span className="wl-section-label" style={{ padding: 0 }}>{city} / PIN {pincode}</span>
          <h2 id="pickup-map-title">Pickup location</h2>
        </header>
        <div className="pickup-map-layout">
          {center ? (
            <MapCanvas center={center} zoom={mapPin ? 17 : 14} pin={center} approximate={!mapPin} />
          ) : (
            <div className="pickup-map-empty" role="status">
              <span>{locating ? 'Finding the PIN area…' : area.error || 'No map area found for this PIN code.'}</span>
            </div>
          )}
          <aside className="pickup-map-details" aria-label="Location details">
            <div className="pickup-map-address">
              <span className="wl-section-label" style={{ padding: 0 }}>{mapPin ? 'Exact pickup pin' : 'Pickup address'}</span>
              <strong>{address}</strong>
              <span>{city} · {pincode}</span>
            </div>
            <dl>
              <div>
                <dt>Pickup status</dt>
                <dd style={{ marginTop: 4 }}><StatusBadge status={status} /></dd>
              </div>
              <div>
                <dt>Preferred date</dt>
                <dd><time dateTime={pickupDate}>{pickupDate}</time></dd>
              </div>
              {collectorName && (
                <div>
                  <dt>Collector</dt>
                  <dd>{collectorName}</dd>
                </div>
              )}
            </dl>
            {!mapPin && area.data?.center && (
              <p className="pickup-map-note">
                The marker shows an approximate PIN area.{' '}
                <a href="https://www.data.gov.in/catalog/all-india-pincode-boundary-geo-json" target="_blank" rel="noopener noreferrer">
                  Boundary data from India Post
                </a>.
              </p>
            )}
            {!mapPin && status === 'Pending' && (
              <Link className="wl-btn wl-btn-sm" style={{ background: 'var(--wl-surface-raised)' }} to={'/pickup/' + request.id}>
                Add exact pickup pin
              </Link>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
