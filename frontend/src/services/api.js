// All requests go through the Vite proxy (/api → backend) unless VITE_API_URL is set.
// In Capacitor native builds, use the offline API service.

import { Capacitor } from '@capacitor/core';
import { offlineApiService, TOKEN_KEY, getToken, ApiError, apiFetch, downloadFile, fileToBase64 } from './offlineApiService';

const IS_NATIVE = Capacitor.isNativePlatform();
const API_BASE = import.meta.env.VITE_API_URL || '/api';

// Use offline API in native mode, network API in web mode
const useOfflineApi = IS_NATIVE || import.meta.env.VITE_OFFLINE_MODE === 'true';

export { TOKEN_KEY, getToken, ApiError, apiFetch, downloadFile, fileToBase64 };

// Create the api object that components expect
export const api = useOfflineApi ? offlineApiService : {
  get: async (url) => {
    const res = await fetch(`${API_BASE}${url}`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },
  post: async (url, body) => {
    const res = await fetch(`${API_BASE}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(body)
    });
    return res.json();
  },
  put: async (url, body) => {
    const res = await fetch(`${API_BASE}${url}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(body)
    });
    return res.json();
  },
  del: async (url) => {
    const res = await fetch(`${API_BASE}${url}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },
};

export default api;

// Export offlineApiService for direct access if needed
export { offlineApiService };