import { getCountry, isRecognizedCountry } from '@/lib/utils';
import type { Instant } from '@/lib/types';

/**
 * Extrait la liste exacte des pays reconnus pour le Passeport Momenty
 * (même logique que PassportView : instants + lieux manuels).
 */
export function extractPassportCountries(
  instants: Array<Pick<Instant, 'location'>>,
  manualLocations: Array<{ name?: string }> = []
): string[] {
  const countries = new Set<string>();

  for (const inst of instants || []) {
    const c = getCountry(inst?.location || '');
    if (c && isRecognizedCountry(c)) {
      countries.add(c.trim());
    }
  }

  for (const m of manualLocations || []) {
    const c = getCountry(m?.name || '');
    if (c && isRecognizedCountry(c)) {
      countries.add(c.trim());
    }
  }

  return Array.from(countries).sort((a, b) => a.localeCompare(b, 'fr'));
}

export async function syncMomentyPassportToKolYoum(params: {
  userId?: string | null;
  userEmail?: string | null;
  instants: Array<Pick<Instant, 'location'>>;
  manualLocations?: Array<{ name?: string }>;
  force?: boolean;
}): Promise<void> {
  const { userId, userEmail, instants, manualLocations = [], force = false } = params;
  if (!userEmail || typeof window === 'undefined' || !navigator.onLine) return;

  const countries = extractPassportCountries(instants, manualLocations);
  if (countries.length === 0) return;

  const storageKey = `kolyoum_passport_sync_sig_${userId || userEmail}`;
  const signature = countries.join('|');
  try {
    if (!force && localStorage.getItem(storageKey) === signature) {
      return;
    }

    const res = await fetch('/api/sync-kol-youm-passport', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userEmail,
        visitedCountries: countries,
      }),
    });

    if (res.ok) {
      localStorage.setItem(storageKey, signature);
    }
  } catch (err) {
    console.warn('[Kol Youm Passport Sync] Silent sync skipped:', err);
  }
}
