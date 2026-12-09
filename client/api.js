import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_ORIGIN || '', withCredentials: true });
export const apiOrigin = import.meta.env.VITE_API_ORIGIN || '';
export const messageFor = error => error.response?.data?.error?.message ?? 'Unable to reach WasteLoop. Try again.';
export const categoryOptions = ['Dry Waste', 'Wet Waste', 'Plastic Waste', 'Paper Waste', 'Metal Waste', 'Glass Waste', 'E-Waste', 'Hazardous Waste'];
export const statuses = ['Pending', 'Collector Assigned', 'In Progress', 'Completed'];

export function rememberPickup(id) {
  try { sessionStorage.setItem('wasteloopLastRequest', id); } catch { /* Private storage can be unavailable. */ }
}

export function lastPickup() {
  try { return sessionStorage.getItem('wasteloopLastRequest') || ''; } catch { return ''; }
}
