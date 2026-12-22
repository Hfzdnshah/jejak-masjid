import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { reversePlace } from './geocode';
import { fetchNearbyMasjids } from './masjids';
import type { Masjid, Tag, Visit } from './types';

const VISITS_KEY = 'jm.visits.v1';
const MASJIDS_KEY = 'jm.masjids.v1';
const PROFILE_KEY = 'jm.profile.v1';

type Coords = { latitude: number; longitude: number };

type Store = {
  location: Coords | null;
  locationDenied: boolean;
  countryCode: string | null; // where the phone is now, e.g. 'MY', for prayer times
  masjids: Masjid[];
  loadingMasjids: boolean;
  error: string | null;
  visits: Visit[];
  refreshMasjids: (around?: Coords) => Promise<void>;
  addVisit: (visit: Omit<Visit, 'id' | 'createdAt'>) => Promise<Visit>;
  updateVisit: (visitId: string, patch: Partial<Visit>) => void;
  addMasjid: (masjid: Omit<Masjid, 'id'>) => Masjid;
  removeVisit: (visitId: string) => void;
  profileName: string;
  setProfileName: (name: string) => void;
  isVisited: (masjidId: string) => boolean;
  tagsFor: (masjidId: string) => Tag[];
};

const StoreContext = createContext<Store | null>(null);

// Kuala Lumpur city centre, used until we have the user's location.
const KL: Coords = { latitude: 3.139, longitude: 101.6869 };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Coords | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [loadingMasjids, setLoadingMasjids] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [profileName, setName] = useState('');

  const refreshMasjids = useCallback(
    async (around?: Coords) => {
      const center = around ?? location ?? KL;
      setLoadingMasjids(true);
      setError(null);
      try {
        const found = await fetchNearbyMasjids(center.latitude, center.longitude);
        setMasjids((prev) => {
          const byId = new Map(prev.map((m) => [m.id, m]));
          found.forEach((m) => byId.set(m.id, m));
          const merged = [...byId.values()];
          AsyncStorage.setItem(MASJIDS_KEY, JSON.stringify(merged)).catch(() => {});
          return merged;
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load masjids');
      } finally {
        setLoadingMasjids(false);
      }
    },
    [location],
  );

  // Load saved data, then ask for location.
  useEffect(() => {
    (async () => {
      try {
        const [v, m, p] = await Promise.all([
          AsyncStorage.getItem(VISITS_KEY),
          AsyncStorage.getItem(MASJIDS_KEY),
          AsyncStorage.getItem(PROFILE_KEY),
        ]);
        if (p) setName(p);
        if (v) setVisits(JSON.parse(v));
        if (m) setMasjids(JSON.parse(m));
      } catch {
        // Corrupt storage: start fresh rather than crash.
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationDenied(true);
        refreshMasjids(KL);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setLocation(coords);
      refreshMasjids(coords);
      reversePlace(coords.latitude, coords.longitude)
        .then((place) => setCountryCode(place.countryCode))
        .catch(() => {});
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addVisit = useCallback(async (input: Omit<Visit, 'id' | 'createdAt'>) => {
    const visit: Visit = {
      ...input,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    };
    setVisits((prev) => {
      const next = [visit, ...prev];
      AsyncStorage.setItem(VISITS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return visit;
  }, []);

  const updateVisit = useCallback((visitId: string, patch: Partial<Visit>) => {
    setVisits((prev) => {
      const next = prev.map((v) => (v.id === visitId ? { ...v, ...patch } : v));
      AsyncStorage.setItem(VISITS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // For masjids and suraus missing from OpenStreetMap. Saved on the phone only.
  const addMasjid = useCallback((input: Omit<Masjid, 'id'>): Masjid => {
    const masjid: Masjid = { ...input, id: `custom/${Date.now()}` };
    setMasjids((prev) => {
      const next = [...prev, masjid];
      AsyncStorage.setItem(MASJIDS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return masjid;
  }, []);

  const removeVisit = useCallback((visitId: string) => {
    setVisits((prev) => {
      const next = prev.filter((v) => v.id !== visitId);
      AsyncStorage.setItem(VISITS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const setProfileName = useCallback((name: string) => {
    setName(name);
    AsyncStorage.setItem(PROFILE_KEY, name).catch(() => {});
  }, []);

  const value = useMemo<Store>(() => {
    const visitedIds = new Set(visits.map((v) => v.masjidId));
    return {
      location,
      locationDenied,
      countryCode,
      masjids,
      loadingMasjids,
      error,
      visits,
      refreshMasjids,
      addVisit,
      updateVisit,
      addMasjid,
      removeVisit,
      profileName,
      setProfileName,
      isVisited: (id) => visitedIds.has(id),
      // For v1, tags come from your own check-ins. v2 can share them between users.
      tagsFor: (id) => [...new Set(visits.filter((v) => v.masjidId === id).flatMap((v) => v.tags))],
    };
  }, [location, locationDenied, countryCode, masjids, loadingMasjids, error, visits, refreshMasjids, addVisit, updateVisit, addMasjid, removeVisit, profileName, setProfileName]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export const theme = {
  green: '#0F6B4F',
  greenLight: '#E3F1EB',
  gold: '#C9A227',
  text: '#1B1B1B',
  muted: '#6B6B6B',
  bg: '#FAF8F3',
  card: '#FFFFFF',
  border: '#E6E2D8',
  night: '#0E1729',
  goldText: '#7D5F00', // gold for text on paper: the plain gold is too pale to read
  danger: '#B3261E',
  onGreen: '#CFE6DB', // quiet text on green
  slot: '#CFC9BA', // empty stamp outlines
};
