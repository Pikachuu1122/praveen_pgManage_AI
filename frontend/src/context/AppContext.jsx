import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { offlineApiService, api } from '../services/api';
import { useAuth } from './AuthContext';

const IS_NATIVE = Capacitor.isNativePlatform();

/* ---------------- Toasts ---------------- */
const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t.slice(-3), { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), type === 'error' ? 5500 : 3500);
  }, []);
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div className="toast-stack" aria-live="polite">
          {toasts.map(t => {
            const I = Icon[t.type] || Info;
            return <div key={t.id} className={`toast toast-${t.type}`}><I size={18} />{t.message}</div>;
          })}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------------- Theme ---------------- */
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pg_theme') ||
        (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }
    return 'light';
  });
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
      localStorage.setItem('pg_theme', theme);
    }
  }, [theme]);
  const toggleTheme = useCallback(() => setTheme(t => (t === 'dark' ? 'light' : 'dark')), []);
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/* ---------------- Realtime + notifications (offline-compatible) ---------------- */
const LiveContext = createContext(null);

// Simple event emitter for offline mode
class OfflineEventEmitter {
  constructor() {
    this.listeners = new Map();
  }
  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }
  off(event, callback) {
    if (!this.listeners.has(event)) return;
    this.listeners.get(event).delete(callback);
  }
  emit(event, data) {
    if (!this.listeners.has(event)) return;
    this.listeners.get(event).forEach(cb => cb(data));
  }
}

const offlineEmitter = new OfflineEventEmitter();

// Listen for data changes and fan out
if (typeof window !== 'undefined') {
  window.addEventListener('pg:data-changed', (e) => {
    offlineEmitter.emit(e.detail?.event || 'data-changed', e.detail);
  });
}

export function LiveProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [emergency, setEmergency] = useState(null);
  const [connected, setConnected] = useState(IS_NATIVE || false); // Always "connected" in offline mode
  const socketRef = useRef(null);
  const loadNotificationsRef = useRef();

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await offlineApiService.getNotifications(user._id);
      setNotifications(res.data || []);
      setUnread(res.data?.filter(n => !n.is_read).length || 0);
    } catch { /* offline */ }
  }, [user]);

  loadNotificationsRef.current = loadNotifications;

  useEffect(() => {
    if (!user) return;
    loadNotifications();

    // Set up real-time for web mode
    if (!IS_NATIVE) {
      try {
        const { io } = require('socket.io-client');
        const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
          auth: { token: localStorage.getItem('pg_token') },
          transports: ['websocket', 'polling']
        });
        socketRef.current = socket;

        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('notification', (n) => {
          setNotifications(list => [{ ...n, isRead: false }, ...list].slice(0, 40));
          setUnread(c => c + 1);
          if (n.type !== 'emergency') toast(n.title, 'info');
        });
        socket.on('emergency', (data) => {
          if (user.role === 'owner' || String(data.complaint?.tenant?._id) === String(user._id)) setEmergency(data);
        });
        return () => {
          socket.disconnect();
          socketRef.current = null;
        };
      } catch (e) {
        console.warn('Socket.io not available, using offline mode');
      }
    } else {
      // Native mode - use offline emitter
      setConnected(true);
      const off = offlineEmitter.on('notification', (n) => {
        setNotifications(list => [{ ...n, isRead: false }, ...list].slice(0, 40));
        setUnread(c => c + 1);
        if (n.type !== 'emergency') toast(n.title, 'info');
      });
      return off;
    }
  }, [user, loadNotifications, toast]);

  // Subscribe to offline events
  const subscribe = useCallback((event, fn) => {
    return offlineEmitter.on(event, fn);
  }, []);

  const markAllRead = useCallback(async () => {
    if (!user) return;
    setNotifications(list => list.map(n => ({ ...n, isRead: true })));
    setUnread(0);
    await offlineApiService.markAllNotificationsRead(user._id);
  }, [user]);

  const markRead = useCallback(async (id) => {
    if (!user) return;
    setNotifications(list => list.map(n => (n._id === id ? { ...n, isRead: true } : n)));
    setUnread(c => Math.max(0, c - 1));
    await offlineApiService.markNotificationRead(id);
  }, [user]);

  const reload = useCallback(() => loadNotifications(), [loadNotifications]);

  return (
    <LiveContext.Provider value={{
      notifications,
      unread,
      markAllRead,
      markRead,
      emergency,
      setEmergency,
      subscribe,
      connected,
      reload
    }}>
      {children}
    </LiveContext.Provider>
  );
}

export const useLive = () => useContext(LiveContext);

/** Re-run `fn` whenever one of the given realtime events arrives. */
export function useLiveRefresh(events, fn) {
  const live = useLive();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!live) return;
    const offs = [].concat(events).map(e => live.subscribe(e, () => ref.current()));
    return () => offs.forEach(off => off());
  }, [live, [].concat(events).join()]);
}

/* ---------------- Data loading hook ---------------- */
export function useApi(endpoint, { deps = [], initial = null, transform } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!!endpoint);
  const [error, setError] = useState(null);
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const load = useCallback(async ({ silent } = {}) => {
    if (!endpoint) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      // Use the unified API which handles both online and offline
      const res = await api.get(endpoint);
      setData(transformRef.current ? transformRef.current(res) : res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    load();
  }, [load, ...deps]);

  // When data changes (payment recorded, complaint logged...), refresh quietly
  useEffect(() => {
    const onChange = () => load({ silent: true });
    if (typeof window !== 'undefined') {
      window.addEventListener('pg:data-changed', onChange);
      return () => window.removeEventListener('pg:data-changed', onChange);
    }
  }, [load]);

  return { data, setData, loading, error, reload: load };
}

// Export the emitter for direct use
export { offlineEmitter };