import {useMemo, useState} from 'react';
import {ExternalLink, Globe, Search, Unlock, X} from 'lucide-react';
import {CARD_PALETTES, type WebPlatformGroup} from '../data/platforms';

interface ServerPickerModalProps {
  group: WebPlatformGroup | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function ServerPickerModal({group, onClose, onToast}: ServerPickerModalProps) {
  const [filter, setFilter] = useState('');

  const servers = useMemo(() => {
    if (!group) return [];
    const q = filter.trim().toLowerCase();
    if (!q) return group.servers;
    return group.servers.filter((srv) =>
      `${srv.displayTitle} ${srv.category}`.toLowerCase().includes(q)
    );
  }, [group, filter]);

  if (!group) return null;

  return (
    <div
      className="hd-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="srh-modal-light p-5 text-[#1f1f2b]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close server list"
          className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#f0eef6] text-[#55556a] hover:bg-[#e5e2f2]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
            <Unlock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display truncate text-lg font-extrabold text-[#1f1f2b]">
              {group.name}
            </h3>
            <p className="text-xs font-bold text-emerald-700">
              All {group.serverCount} Web {group.serverCount > 1 ? 'Servers' : 'Portal'} Unlocked
            </p>
          </div>
        </div>

        {group.serverCount > 4 && (
          <div className="hd-search mt-3.5 h-11">
            <Search className="h-4 w-4 shrink-0" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter servers (e.g. S1, S2, StudyRays)..."
              className="min-w-0 flex-1 border-0 bg-transparent text-sm font-medium text-[#1f1f2b] outline-none"
            />
          </div>
        )}

        <div className="mt-3.5 flex max-h-[55dvh] flex-col gap-2 overflow-y-auto pr-0.5">
          {servers.map((srv, idx) => {
            const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
            return (
              <a
                key={srv.id}
                href={srv.link ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!srv.link) {
                    e.preventDefault();
                    onToast('Portal link unavailable');
                    return;
                  }
                  onToast(`Opening ${srv.displayTitle}`);
                }}
                className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-[#e4e0db] bg-[#faf9fd] px-3.5 py-2.5 transition hover:border-[#3338c9] hover:bg-[#f2f0ff]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`grid h-9 min-w-[38px] shrink-0 place-items-center rounded-xl px-2 text-xs font-black ${palette.tint}`}
                  >
                    {srv.serverTag ?? <Globe className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-[#1f1f2b]">
                      {srv.displayTitle}
                    </div>
                    <div className="truncate text-[11.5px] font-semibold text-[#7b7b88]">
                      {srv.category}
                    </div>
                  </div>
                </div>

                <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#3338c9] px-3 text-xs font-extrabold text-white">
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
