import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Message, useResource } from './ui';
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
      ? current.L.circleMarker(point, { radius: 17, color: '#13774f', weight: 2, dashArray: '4 4',
        fillColor: '#38ad78', fillOpacity: 0.32, interactive: false })
      : current.L.marker(point, { icon: current.icon, interactive: false, keyboard: false });
    current.marker.addTo(current.map);
  }, [approximate, pinLat, pinLng, ready]);

  function useMapCenter() {
    const point = view.current.map.getCenter().wrap();
    onSelect({ lat: Math.max(-85, Math.min(85, point.lat)), lng: point.lng });
  }

  return <div className="pickup-map-canvas">
    <link rel="stylesheet" href="/media/leaflet/leaflet.css" />
    <div className="pickup-map-stage">
      <div className="pickup-map-surface" ref={container} role="region"
        aria-label={onSelect ? 'Pan and zoom to select the pickup point' : 'Pickup location map'} />
      {ready && onSelect && <span className="pickup-map-crosshair" aria-hidden="true" />}
      {ready && !onSelect && <button type="button" className="pickup-map-recenter"
        onClick={() => view.current.map.setView([lat, lng], zoom)}>Recenter map</button>}
    </div>
    {onSelect && <div className="pickup-map-picker-actions">
      <p>Pan and zoom until the crosshair is over the pickup spot.</p>
      <button type="button" className="btn btn-primary" disabled={!ready || tileError} onClick={useMapCenter}>Set pin here</button>
    </div>}
    <Message error={error || (tileError ? 'Some map tiles did not load. Try zooming or refreshing.' : '')}>
      {!ready && !error ? 'Loading map…' : ''}
    </Message>
  </div>;
}

function usePickupArea(pincode, enabled) {
  return useResource(enabled && /^\d{6}$/.test(pincode) ? '/api/pickup-areas/' + pincode : null);
}

export function PickupPinPicker({ pincode, pin, onSelect }) {
  const [open, setOpen] = useState(false);
  const validPinCode = /^\d{6}$/.test(pincode);
  return <div className="pickup-map-picker">
    <div className="pickup-map-picker-heading">
      <div>
        <strong>Exact pickup pin</strong>
        <p>{pin ? 'Pin selected. Submit the form to save it.' : 'Optional. Add a pin for the pickup entrance.'}</p>
      </div>
      <div className="pickup-map-picker-buttons">
        {pin && <button type="button" className="btn btn-secondary" onClick={() => onSelect(null)}>Clear pin</button>}
        <button type="button" className="btn btn-secondary" disabled={!validPinCode} aria-expanded={open && validPinCode}
          onClick={() => setOpen(value => !value)}>{open && validPinCode ? 'Close map' : 'Choose on map'}</button>
      </div>
    </div>
    {open && validPinCode && <PinSelection key={pincode} pincode={pincode} pin={pin} onSelect={onSelect} />}
  </div>;
}

function PinSelection({ pincode, pin, onSelect }) {
  const [startingPin] = useState(pin);
  const area = usePickupArea(pincode, !startingPin);
  const areaCenter = area.data?.center;
  if (!startingPin && area.loading) return <Message>Finding PIN area…</Message>;
  return <MapCanvas center={startingPin || areaCenter || india} zoom={startingPin ? 17 : areaCenter ? 14 : 5}
    pin={pin} onSelect={onSelect} />;
}

export function PickupMap({ request }) {
  const { address, city, mapPin, pincode, pickupDate, status, collectorName } = request;
  const area = usePickupArea(pincode, !mapPin);
  const center = mapPin || area.data?.center;
  const locating = !mapPin && area.loading;
  return <section className="section pickup-map-section" aria-labelledby="pickup-map-title">
    <div className="container">
      <div className="pickup-map-panel">
        <header className="pickup-map-heading">
          <span className="pickup-map-kicker">{city} <span aria-hidden="true">/</span> PIN {pincode}</span>
          <h2 id="pickup-map-title">Pickup location</h2>
        </header>
        <div className="pickup-map-layout">
          {center ? <MapCanvas center={center} zoom={mapPin ? 17 : 14} pin={center} approximate={!mapPin} />
            : <div className="pickup-map-empty" role="status">
              <span>{locating ? 'Finding the PIN area…' : area.error || 'No map area found for this PIN code.'}</span>
            </div>}
          <aside className="pickup-map-details" aria-label="Location details">
            <div className="pickup-map-address">
              <span className="pickup-map-kicker">{mapPin ? 'Exact pickup pin' : 'Pickup address'}</span>
              <strong>{address}</strong>
              <span>{city} · {pincode}</span>
            </div>
            <dl>
              <div><dt>Pickup status</dt><dd>{status}</dd></div>
              <div><dt>Preferred date</dt><dd><time dateTime={pickupDate}>{pickupDate}</time></dd></div>
              {collectorName && <div><dt>Collector</dt><dd>{collectorName}</dd></div>}
            </dl>
            {!mapPin && area.data?.center && <p className="pickup-map-note">
              The marker shows an approximate PIN area. <a href="https://www.data.gov.in/catalog/all-india-pincode-boundary-geo-json">Boundary data from India Post</a>.
            </p>}
            {!mapPin && status === 'Pending' && <Link className="btn btn-secondary" to={'/pickup/' + request.id}>Add exact pickup pin</Link>}
          </aside>
        </div>
      </div>
    </div>
  </section>;
}
