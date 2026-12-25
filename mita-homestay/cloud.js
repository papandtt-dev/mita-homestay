(() => {
  'use strict';
  const config = window.MITA_CLOUD || {};
  const roomList = [
    { key: 'room1', label: 'Room 1' }, { key: 'room2', label: 'Room 2' },
    { key: 'room3', label: 'Room 3' }, { key: 'entire', label: 'Entire property' }
  ];
  const ready = () => {
    // Accept a publishable key, or legacy anon JWT only; do not send secret keys.
    if (!window.supabase?.createClient || typeof config.url !== 'string' || typeof config.publishableKey !== 'string') return false;
    try {
      const u = new URL(config.url);
      if (u.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname) || (u.pathname !== '/' && u.pathname !== '') || u.search || u.hash || u.username || u.password || u.port) return false;
      const key = config.publishableKey.trim();
      if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
      if (/^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) {
        const part = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(part.padEnd(Math.ceil(part.length/4)*4,'='))).role === 'anon';
      }
    } catch {}
    return false;
  };
  function create(admin = false) {
    if (!ready()) return null;
    return window.supabase.createClient(config.url, config.publishableKey.trim(), {
      auth: { persistSession: admin, autoRefreshToken: admin, detectSessionInUrl: false, storageKey: admin ? 'mita-admin-session-v1' : 'mita-public-session-v1' }
    });
  }
  const validPhotoPath = path => typeof path === 'string' && /^gallery\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path);
  const publicPhotoUrl = (db, path) => validPhotoPath(path) ? db.storage.from('mita-gallery').getPublicUrl(path).data.publicUrl : '';
  const rateLabel = amount => {
    if (amount == null || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return 'Enquire for rates';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(Number(amount)) + ' / night';
  };
  window.MitaCloud = Object.freeze({create, roomList, validPhotoPath, publicPhotoUrl, rateLabel});
})();
