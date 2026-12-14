import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { DEFAULT_CATEGORIES, DEFAULT_STORE_CONFIG } from '../config/storeConfig';

const StoreSettingsContext = createContext(null);
const SETTINGS_CACHE_KEY = 'tmf_settings_cache';
const CATEGORIES_CACHE_KEY = 'tmf_categories_cache';

const readJsonCache = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const StoreSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    const cached = readJsonCache(SETTINGS_CACHE_KEY);
    return cached ? { ...DEFAULT_STORE_CONFIG, ...cached } : DEFAULT_STORE_CONFIG;
  });
  const [categories, setCategories] = useState(() => {
    const cached = readJsonCache(CATEGORIES_CACHE_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_CATEGORIES;
  });
  const [loading, setLoading] = useState(false);

  const refreshSettings = async (force = true) => {
    try {
      const cfg = force ? { forceRefresh: true } : {};
      const [settingsRes, catRes] = await Promise.allSettled([
        api.get('/settings', cfg),
        api.get('/categories', cfg),
      ]);
      if (settingsRes.status === 'fulfilled' && settingsRes.value.data?.settings) {
        const merged = { ...DEFAULT_STORE_CONFIG, ...settingsRes.value.data.settings };
        setSettings(merged);
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settingsRes.value.data.settings));
        } catch {
          // Ignore storage quota errors
        }
      }
      if (
        catRes.status === 'fulfilled' &&
        Array.isArray(catRes.value.data?.categories) &&
        catRes.value.data.categories.length > 0
      ) {
        const fetchedCats = catRes.value.data.categories;
        setCategories(fetchedCats);
        try {
          localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(fetchedCats));
        } catch {
          // Ignore storage quota errors
        }
      } else {
        setCategories((prev) => (prev && prev.length > 0 ? prev : DEFAULT_CATEGORIES));
      }
    } catch {
      setCategories((prev) => (prev && prev.length > 0 ? prev : DEFAULT_CATEGORIES));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings(false);
  }, []);

  return (
    <StoreSettingsContext.Provider value={{ settings, categories, loading, refreshSettings }}>
      {children}
    </StoreSettingsContext.Provider>
  );
};

export const useStoreSettings = () => useContext(StoreSettingsContext);
