import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Compass,
  Heart,
  Home,
  KeyRound,
  Layers,
  Loader2,
  Search,
  Send,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {ClaimKeyModal} from './components/ClaimKeyModal';
import {PlatformCard} from './components/PlatformCard';
import {ServerPickerModal} from './components/ServerPickerModal';
import {SplashScreen} from './components/SplashScreen';
import {TelegramModal} from './components/TelegramModal';
import {UnlockKeyModal} from './components/UnlockKeyModal';
import {
  getOrCreateDeviceId,
  STUDY_RAM_HERO,
  STUDY_RAM_LOGO,
  TELEGRAM_URL,
  type CatalogResponse,
  type WebPlatformGroup,
} from './data/platforms';

type ViewFilter = 'all' | 'unlocked' | 'saved';
type NavTab = 'home' | 'saved';

const FAVORITES_STORAGE_KEY = 'study_ram_hub_favorites_v2';

export default function App() {
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [showSplash, setShowSplash] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalog, setCatalog] = useState<CatalogResponse>({
    totalServers: 0,
    totalGroups: 0,
    unlockedCount: 0,
    groups: [],
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [telegramOpen, setTelegramOpen] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockTargetGroup, setUnlockTargetGroup] = useState<WebPlatformGroup | null>(null);
  const [serverPickerGroupKey, setServerPickerGroupKey] = useState<string | null>(null);
  const [pendingClaimId, setPendingClaimId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const claim = params.get('claim')?.trim() ?? '';
    return claim || null;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const catalogSectionRef = useRef<HTMLElement>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // Ignore storage read failures
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage write failures
    }
  }, [favorites]);

  // Clean ?claim= from URL after capturing it
  useEffect(() => {
    if (pendingClaimId && window.location.search.includes('claim=')) {
      window.history.replaceState({}, '', window.location.pathname);
      setShowSplash(false);
    }
  }, [pendingClaimId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/platforms', {
        headers: {'X-Device-Id': deviceId},
      });
      if (!res.ok) return null;
      const data = (await res.json()) as CatalogResponse;
      setCatalog(data);
      return data;
    } catch {
      return null;
    } finally {
      setLoadingCatalog(false);
    }
  }, [deviceId]);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const serverPickerGroup = useMemo(() => {
    if (!serverPickerGroupKey) return null;
    return catalog.groups.find((g) => g.groupKey === serverPickerGroupKey) ?? null;
  }, [catalog.groups, serverPickerGroupKey]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const effectiveFilter: ViewFilter = activeTab === 'saved' ? 'saved' : viewFilter;

    return catalog.groups.filter((group) => {
      if (effectiveFilter === 'unlocked' && !group.unlocked) return false;
      if (effectiveFilter === 'saved' && !favoriteSet.has(group.groupKey)) return false;

      if (q) {
        const hay = `${group.name} ${group.categories.join(' ')} ${group.servers
          .map((s) => s.displayTitle)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [catalog.groups, activeTab, viewFilter, favoriteSet, searchQuery]);

  const toggleFavorite = (groupKey: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(groupKey);
      const next = exists ? prev.filter((k) => k !== groupKey) : [groupKey, ...prev];
      showToast(exists ? 'Removed from Saved' : 'Saved to Favorites');
      return next;
    });
  };

  const handleSelectGroup = (group: WebPlatformGroup) => {
    if (!group.unlocked) {
      setUnlockTargetGroup(group);
      setUnlockModalOpen(true);
      return;
    }
    setServerPickerGroupKey(group.groupKey);
  };

  const handleUnlockedSuccess = async (
    unlockedKey: string,
    groupName: string,
    serverCount: number
  ) => {
    setUnlockModalOpen(false);
    setPendingClaimId(null);
    await fetchCatalog();
    showToast(
      serverCount > 1
        ? `${groupName} unlocked! All S1–S${serverCount} servers ready.`
        : `${groupName} unlocked!`
    );
    setServerPickerGroupKey(unlockedKey);
  };

  const scrollToCatalog = () => {
    catalogSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const focusSearch = () => {
    setActiveTab('home');
    catalogSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 240);
  };

  return (
    <>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      <div className="hd-app">
        {/* Sticky Cobalt-Violet Top Bar */}
        <header className="hd-bar">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              setViewFilter('all');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="flex min-w-0 items-center gap-2.5 pl-1 text-left"
          >
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-[#202496]">
              <img
                src={STUDY_RAM_LOGO}
                alt="Study Ram Hub Logo"
                className="h-full w-full scale-[1.18] object-cover"
              />
            </div>
            <span className="font-display block truncate text-[17px] font-extrabold tracking-[0.06em] text-white sm:text-[19px]">
              STUDY RAM HUB
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={focusSearch}
              className="hd-ibtn"
              aria-label="Search web portals"
              title="Search web portals"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setUnlockTargetGroup(null);
                setUnlockModalOpen(true);
              }}
              className="hd-ibtn"
              aria-label="Enter access key"
              title="Enter access key"
            >
              <KeyRound className="h-5 w-5 text-[#ffd166]" />
            </button>

            <button
              type="button"
              onClick={() => setTelegramOpen(true)}
              className="hd-ibtn"
              aria-label="Official Telegram"
              title="Official Telegram"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="px-3.5 pt-3.5 pb-4 sm:px-6 sm:pt-5">
          {activeTab === 'home' && (
            <>
              {/* Greeting */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <h1 className="text-[19px] font-medium text-[#2b2b36] sm:text-[22px]">
                  Welcome to <b className="font-extrabold text-[#3338c9]">Study Ram Hub</b>
                </h1>
                <span className="text-xs font-extrabold text-[#6d35d8]">
                  {catalog.totalServers} Web Portals
                </span>
              </div>

              {/* Colorful Hero Banner with Clear 3-Step Guide */}
              <section className="srh-hero">
                <img
                  src={STUDY_RAM_HERO}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-screen"
                />
                <div className="srh-hero-grid" />
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 text-[11px] font-extrabold tracking-[0.16em] text-[#ffd166] uppercase">
                    <i className="srh-pulse" />
                    <span>Web Portals Only • 1-Time Key Unlock</span>
                  </div>

                  <h2 className="font-display mt-2.5 text-[26px] leading-[1.08] font-black tracking-tight text-white sm:text-[34px]">
                    Unlock Once.{' '}
                    <span className="text-[#ffd166]">Open All S1–S34.</span>
                  </h2>

                  {/* 3 Simple Steps so anyone understands instantly */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-white/20 bg-white/10 p-2.5 backdrop-blur-sm">
                      <div className="text-[11px] font-black text-[#ffd166]">STEP 1</div>
                      <div className="mt-0.5 text-[12px] leading-tight font-bold text-white">
                        Pick Any App
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/20 bg-white/10 p-2.5 backdrop-blur-sm">
                      <div className="text-[11px] font-black text-[#ffd166]">STEP 2</div>
                      <div className="mt-0.5 text-[12px] leading-tight font-bold text-white">
                        Get ShrinkMe Key
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/20 bg-white/10 p-2.5 backdrop-blur-sm">
                      <div className="text-[11px] font-black text-[#ffd166]">STEP 3</div>
                      <div className="mt-0.5 text-[12px] leading-tight font-bold text-white">
                        All S Unlock!
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={scrollToCatalog}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[13.5px] font-extrabold text-[#2428a8] shadow-md transition active:scale-[0.97]"
                    >
                      <Compass className="h-4 w-4" />
                      <span>Browse Platforms</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUnlockTargetGroup(null);
                        setUnlockModalOpen(true);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-[13.5px] font-bold text-white backdrop-blur-sm transition hover:bg-white/25 active:scale-[0.97]"
                    >
                      <KeyRound className="h-4 w-4 text-[#ffd166]" />
                      <span>I Have a Key</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Colorful Quick Action Tiles */}
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setViewFilter('all');
                    scrollToCatalog();
                  }}
                  className={`hd-tile ${viewFilter === 'all' ? 'on' : ''}`}
                >
                  <div className="grid h-12 w-12 place-items-center rounded-[14px] bg-gradient-to-br from-[#3338c9] to-[#5b63ff] text-white shadow-sm">
                    <Layers className="h-6 w-6" />
                  </div>
                  <span className="text-center text-[12.5px] leading-tight font-bold text-[#2f2f3c]">
                    All ({catalog.totalGroups})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setViewFilter((prev) => (prev === 'unlocked' ? 'all' : 'unlocked'));
                    scrollToCatalog();
                  }}
                  className={`hd-tile ${viewFilter === 'unlocked' ? 'on' : ''}`}
                >
                  <div className="grid h-12 w-12 place-items-center rounded-[14px] bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                    <Unlock className="h-6 w-6" />
                  </div>
                  <span className="text-center text-[12.5px] leading-tight font-bold text-[#2f2f3c]">
                    Unlocked ({catalog.unlockedCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUnlockTargetGroup(null);
                    setUnlockModalOpen(true);
                  }}
                  className="hd-tile"
                >
                  <div className="grid h-12 w-12 place-items-center rounded-[14px] bg-gradient-to-br from-[#8446d6] to-[#ec4899] text-white shadow-sm">
                    <KeyRound className="h-6 w-6" />
                  </div>
                  <span className="text-center text-[12.5px] leading-tight font-bold text-[#2f2f3c]">
                    Enter Key
                  </span>
                </button>
              </div>

              {/* Official Telegram Card */}
              <div className="mt-4 flex items-center gap-3 rounded-[16px] border border-[#dce4f8] bg-gradient-to-r from-[#eef6ff] to-[#f4f2ff] p-3.5 shadow-[0_2px_8px_rgba(30,30,70,0.04)]">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#2aabee] to-[#1a78c9] text-white shadow-sm">
                  <Send className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-extrabold text-[#1f1f2b]">
                    Official Study Ram Hub Telegram
                  </div>
                  <div className="truncate text-[12px] font-semibold text-[#646478]">
                    Portal updates &amp; support
                  </div>
                </div>
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#2563eb] px-4 text-xs font-extrabold tracking-wide text-white shadow-sm transition hover:bg-[#1d4ed8] active:scale-[0.97]"
                >
                  JOIN
                </a>
              </div>
            </>
          )}

          {/* Web Portals Grid Section */}
          <section ref={catalogSectionRef} className={activeTab === 'home' ? 'mt-5' : 'mt-1'}>
            <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#6d35d8]" />
                <h2 className="font-display text-[17px] font-extrabold text-[#1f1f2b]">
                  {activeTab === 'saved' ? 'Saved Web Platforms' : 'Choose Web Platform'}
                </h2>
              </div>
              <span className="text-xs font-extrabold text-[#3338c9]">
                {filteredGroups.length} PLATFORMS
              </span>
            </div>

            {/* Search Input */}
            <div className="hd-search mb-3">
              <Search className="h-[19px] w-[19px] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Physics Wallah, Next Topper, KGS..."
                aria-label="Search study web platforms"
                className="min-w-0 flex-1 border-0 bg-transparent text-[14.5px] font-medium text-[#1f1f2b] outline-none placeholder:text-[#8c8c9b]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#7b7b88] hover:bg-[#f0eef6]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Clean Filter Tabs */}
            {activeTab === 'home' && (
              <div className="no-scrollbar mb-3.5 flex items-center gap-2 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setViewFilter('all')}
                  className={`hd-tab-btn ${viewFilter === 'all' ? 'on' : ''}`}
                >
                  All Platforms ({catalog.totalGroups})
                </button>
                <button
                  type="button"
                  onClick={() => setViewFilter('unlocked')}
                  className={`hd-tab-btn ${viewFilter === 'unlocked' ? 'on' : ''}`}
                >
                  Unlocked ({catalog.unlockedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setViewFilter('saved')}
                  className={`hd-tab-btn ${viewFilter === 'saved' ? 'on' : ''}`}
                >
                  Saved ({favorites.length})
                </button>
              </div>
            )}

            {/* Platform Cards Grid */}
            {loadingCatalog ? (
              <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#e4e0db] bg-white py-14 text-sm font-bold text-[#3338c9]">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Loading web portals...</span>
              </div>
            ) : filteredGroups.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGroups.map((group, idx) => (
                  <PlatformCard
                    key={group.groupKey}
                    group={group}
                    index={idx}
                    isFavorite={favoriteSet.has(group.groupKey)}
                    onToggleFavorite={toggleFavorite}
                    onSelect={handleSelectGroup}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#cdcadb] bg-white px-5 py-10 text-center">
                <p className="text-sm font-semibold text-[#7b7b88]">
                  {activeTab === 'saved' || viewFilter === 'saved'
                    ? 'No saved platforms yet. Tap the heart icon on any platform to bookmark it.'
                    : viewFilter === 'unlocked'
                      ? 'No platforms unlocked on this device yet. Tap any platform to unlock all its servers with a key!'
                      : 'No web platforms matched your search.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setViewFilter('all');
                    setActiveTab('home');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#3338c9] px-5 text-sm font-bold text-white shadow-sm transition active:scale-[0.97]"
                >
                  Show All Platforms
                </button>
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-8 flex items-center justify-center gap-3 pt-4 pb-2 text-[#7b7b88]">
            <div className="h-8 w-8 overflow-hidden rounded-full border border-[#d6d3e6]">
              <img
                src={STUDY_RAM_LOGO}
                alt="Study Ram Hub"
                className="h-full w-full scale-[1.18] object-cover"
              />
            </div>
            <div className="flex flex-col text-[11px] leading-snug">
              <b className="text-[12.5px] font-extrabold text-[#3b3b48]">Study Ram Hub</b>
              <span>{catalog.totalServers} Web Portals • Device-Verified Key Hub</span>
            </div>
          </footer>
        </main>

        {/* Floating Bottom Pill Navigation */}
        <nav className="hd-nav" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={activeTab === 'home' ? 'on' : ''}
          >
            <Home className="h-[20px] w-[20px]" />
            <span>HOME</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('saved');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={activeTab === 'saved' ? 'on' : ''}
          >
            <Heart className={`h-[20px] w-[20px] ${activeTab === 'saved' ? 'fill-current' : ''}`} />
            <span>SAVED ({favorites.length})</span>
          </button>

          <button type="button" onClick={() => setTelegramOpen(true)}>
            <Send className="h-[20px] w-[20px]" />
            <span>TELEGRAM</span>
          </button>
        </nav>
      </div>

      {/* Modals */}
      <TelegramModal
        open={telegramOpen}
        totalGroups={catalog.totalGroups}
        totalServers={catalog.totalServers}
        onClose={() => setTelegramOpen(false)}
      />

      <UnlockKeyModal
        open={unlockModalOpen}
        group={unlockTargetGroup}
        deviceId={deviceId}
        onClose={() => setUnlockModalOpen(false)}
        onUnlocked={(key, name, count) => void handleUnlockedSuccess(key, name, count)}
        onToast={showToast}
      />

      <ClaimKeyModal
        claimId={pendingClaimId}
        deviceId={deviceId}
        onClose={() => setPendingClaimId(null)}
        onUnlocked={(key, name, count) => void handleUnlockedSuccess(key, name, count)}
        onToast={showToast}
      />

      <ServerPickerModal
        group={serverPickerGroup}
        onClose={() => setServerPickerGroupKey(null)}
        onToast={showToast}
      />

      {toastMessage && (
        <div className="hd-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </>
  );
}
