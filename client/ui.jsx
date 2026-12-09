import { useEffect, useState } from 'react';
import { api, messageFor } from './api';

export function Hero({ title, children }) {
  return <section className="page-hero"><div className="container"><h1>{title}</h1><p>{children}</p></div></section>;
}

export function Message({ error, children }) {
  return <div className={'status-message ' + (error ? 'error' : children ? 'success' : '')} role={error ? 'alert' : 'status'}>{error || children}</div>;
}

export function Field({ label, name, options, multiline, ...props }) {
  return <label className={'form-field' + (multiline ? ' full' : '')}>
    {label}
    {multiline ? <textarea name={name} {...props} /> :
      options ? <select name={name} {...props}><option value="">Select an option</option>
        {options.map(value => <option key={value}>{value}</option>)}</select> :
        <input name={name} {...props} />}
  </label>;
}

export function useResource(path, refresh = 0) {
  const [result, setResult] = useState({ data: null, error: '', loading: true });
  useEffect(() => {
    if (!path) return;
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
