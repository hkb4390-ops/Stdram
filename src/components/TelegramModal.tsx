import {ChevronRight, Send, Sparkles, X} from 'lucide-react';
import {STUDY_RAM_LOGO, TELEGRAM_URL} from '../data/platforms';

interface TelegramModalProps {
  open: boolean;
  totalGroups: number;
  totalServers: number;
  onClose: () => void;
}

export function TelegramModal({
  open,
  totalGroups,
  totalServers,
  onClose,
}: TelegramModalProps) {
  if (!open) return null;

  return (
    <div
      className="hd-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hd-sub-card text-center">
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-white/35" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Telegram dialog"
          className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative mx-auto mt-1 mb-3 grid h-[88px] w-[88px] place-items-center">
          <div className="h-[76px] w-[76px] overflow-hidden rounded-full border-[3px] border-white shadow-[0_0_28px_rgba(140,160,255,0.85)]">
            <img
              src={STUDY_RAM_LOGO}
              alt="Study Ram Hub"
              className="h-full w-full scale-[1.18] object-cover"
            />
          </div>
        </div>

        <h3 className="font-display text-xl font-black tracking-wide text-white">
          Study Ram Hub Community
        </h3>
        <p className="mt-1.5 px-2 text-[13px] leading-relaxed text-white/80">
          Access {totalGroups} study platforms ({totalServers} web portal servers) with quick one-time key unlocks.
        </p>

        <a
          href={TELEGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-white/25 bg-gradient-to-br from-[#2aabee] to-[#1a78c9] p-3 text-left text-white shadow-lg transition active:scale-[0.98]"
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/20">
            <Send className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-extrabold">Join Official Telegram</div>
            <div className="truncate text-[11.5px] font-medium text-white/85">
              Portal updates, new servers & support
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 opacity-85" />
        </a>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/70 uppercase">
          <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" />
          <span>Study Ram Hub • Web Portal Directory</span>
        </div>
      </div>
    </div>
  );
}
