import {useState} from 'react';
import {ArrowRight, Globe, Heart, Lock, Unlock} from 'lucide-react';
import {CARD_PALETTES, type WebPlatformGroup} from '../data/platforms';

interface PlatformCardProps {
  group: WebPlatformGroup;
  index: number;
  isFavorite: boolean;
  onToggleFavorite: (groupKey: string) => void;
  onSelect: (group: WebPlatformGroup) => void;
}

function getInitials(title: string): string {
  const words = title.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  return title.slice(0, 2).toUpperCase();
}

export function PlatformCard({
  group,
  index,
  isFavorite,
  onToggleFavorite,
  onSelect,
}: PlatformCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
  const delayMs = Math.min(index * 24, 340);

  const serverRangeText =
    group.serverCount > 1
      ? `${group.serverCount} Servers (S1–S${group.serverCount})`
      : '1 Web Portal';

  const actionLabel = group.unlocked
    ? group.serverCount > 1
      ? `Open S1–S${group.serverCount}`
      : 'Open Web Portal'
    : group.serverCount > 1
      ? `Unlock All S1–S${group.serverCount}`
      : 'Unlock Web Portal';

  return (
    <article
      className="srh-card cursor-pointer"
      style={{animationDelay: `${delayMs}ms`}}
      onClick={() => onSelect(group)}
    >
      {/* Top Colorful Accent Bar */}
      <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${palette.accentBar}`} />

      <div className="flex items-center gap-3">
        <div className={`srh-logo-frame bg-gradient-to-br ${palette.ring}`}>
          <div className="srh-logo-inner">
            {!imgFailed && group.logo ? (
              <img
                src={group.logo}
                alt={group.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className={`font-display text-base font-extrabold ${palette.badgeText}`}>
                {getInitials(group.name)}
              </span>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-display truncate text-[16px] font-extrabold text-[#1f1f2b]">
            {group.name}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#646475]">
            <Globe className={`h-3.5 w-3.5 shrink-0 ${palette.badgeText}`} />
            <span className="truncate">{serverRangeText}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(group.groupKey);
          }}
          aria-label={isFavorite ? `Remove ${group.name} from saved` : `Save ${group.name}`}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
            isFavorite
              ? 'bg-rose-50 text-rose-600'
              : 'text-[#8e8e9c] hover:bg-[#f2f0fa] hover:text-[#3338c9]'
          }`}
        >
          <Heart className={`h-[19px] w-[19px] ${isFavorite ? 'fill-rose-600' : ''}`} />
        </button>
      </div>

      {/* Clear Bottom Action Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(group);
        }}
        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-extrabold transition active:scale-[0.98] ${
          group.unlocked
            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_4px_12px_rgba(16,185,129,0.28)]'
            : 'border border-[#d8d5f7] bg-[#f4f2ff] text-[#3338c9] hover:bg-[#3338c9] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2">
          {group.unlocked ? (
            <Unlock className="h-4 w-4 shrink-0" />
          ) : (
            <Lock className="h-4 w-4 shrink-0" />
          )}
          <span>{actionLabel}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </button>
    </article>
  );
}
