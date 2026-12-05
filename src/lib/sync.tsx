import { useEffect, useRef } from 'react';

import { useAuth } from './auth';
import { publishVisit, updateMyStats } from './cloud';
import { useStore } from './store';
import { statsFromVisits } from './xp';
import { streaksFromVisits } from './streaks';

/**
 * Uploads shared check-ins that are not on the server yet. Runs whenever check-ins
 * change or the user signs in, so a post made offline goes up the next time it can.
 */
export function CloudSync() {
  const { session, profile } = useAuth();
  const { visits, masjids, updateVisit } = useStore();
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (!session || !profile) return;
    const pending = visits.filter((v) => v.share && !v.cloudId && v.photoUri && !busy.current.has(v.id));
    pending.forEach(async (v) => {
      busy.current.add(v.id);
      try {
        const m = masjids.find((x) => x.id === v.masjidId);
        const cloudId = await publishVisit(v, session.user.id, m);
        const ext = (v.photoUri!.split('.').pop() || 'jpg').toLowerCase();
        updateVisit(v.id, { cloudId, cloudPath: `${session.user.id}/${v.id}.${ext}` });
      } catch {
        // Offline or server error: leave it pending and try again later.
      } finally {
        busy.current.delete(v.id);
      }
    });
  }, [visits, session, profile, masjids, updateVisit]);

  // Keep the profile's game tallies (XP, level, counts, longest streak) in sync,
  // so the leaderboard reflects this user. Only sends when the numbers change.
  const lastStats = useRef('');
  useEffect(() => {
    if (!session || !profile) return;
    const g = statsFromVisits(visits);
    const s = {
      xp: g.xp,
      level: g.level,
      masjid_count: g.masjidCount,
      longest_streak: streaksFromVisits(visits).longest,
      countries_count: g.countriesCount,
    };
    const key = JSON.stringify(s);
    if (key === lastStats.current) return;
    lastStats.current = key;
    updateMyStats(session.user.id, s).catch(() => {
      lastStats.current = ''; // failed (offline): retry next change
    });
  }, [visits, session, profile]);

  return null;
}
