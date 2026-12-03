export const STUDY_RAM_LOGO = '/src/assets/images/study_ram_logo_1796265608473.jpg';
export const STUDY_RAM_HERO = '/src/assets/images/study_ram_hero_1796265608468.jpg';
export const TELEGRAM_URL = 'https://t.me/+zBjN54xZholhNTA1';

export interface WebServerItem {
  id: string;
  displayTitle: string;
  serverTag: string | null;
  logo: string;
  category: string;
  link: string | null;
}

export interface WebPlatformGroup {
  groupKey: string;
  name: string;
  logo: string;
  categories: string[];
  serverCount: number;
  unlocked: boolean;
  servers: WebServerItem[];
}

export interface CatalogResponse {
  totalServers: number;
  totalGroups: number;
  unlockedCount: number;
  groups: WebPlatformGroup[];
}

export interface CardPalette {
  ring: string;
  tint: string;
  badgeText: string;
  accentBar: string;
}

export const CARD_PALETTES: CardPalette[] = [
  {
    ring: 'from-[#3338c9] via-[#5b63ff] to-[#38bdf8]',
    tint: 'bg-[#ecebff] text-[#3338c9]',
    badgeText: 'text-[#3338c9]',
    accentBar: 'from-[#3338c9] to-[#5b63ff]',
  },
  {
    ring: 'from-[#8446d6] via-[#c026d3] to-[#f472b6]',
    tint: 'bg-[#f5ebff] text-[#7e22ce]',
    badgeText: 'text-[#7e22ce]',
    accentBar: 'from-[#8446d6] to-[#d946ef]',
  },
  {
    ring: 'from-[#0284c7] via-[#06b6d4] to-[#10b981]',
    tint: 'bg-[#e6f7ff] text-[#0369a1]',
    badgeText: 'text-[#0369a1]',
    accentBar: 'from-[#0284c7] to-[#06b6d4]',
  },
  {
    ring: 'from-[#ea580c] via-[#f59e0b] to-[#fbbf24]',
    tint: 'bg-[#fff3e6] text-[#c2410c]',
    badgeText: 'text-[#c2410c]',
    accentBar: 'from-[#ea580c] to-[#f59e0b]',
  },
  {
    ring: 'from-[#e11d48] via-[#fb7185] to-[#f97316]',
    tint: 'bg-[#ffe9ef] text-[#be123c]',
    badgeText: 'text-[#be123c]',
    accentBar: 'from-[#e11d48] to-[#f43f5e]',
  },
  {
    ring: 'from-[#059669] via-[#10b981] to-[#34d399]',
    tint: 'bg-[#e8fbf3] text-[#047857]',
    badgeText: 'text-[#047857]',
    accentBar: 'from-[#059669] to-[#10b981]',
  },
];

const DEVICE_STORAGE_KEY = 'study_ram_hub_device_id_v1';

export function getOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    window.localStorage.setItem(DEVICE_STORAGE_KEY, id);
    return id;
  } catch {
    return 'srh-fallback-device-0001';
  }
}
