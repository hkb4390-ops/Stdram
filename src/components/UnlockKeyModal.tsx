import {useEffect, useState} from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type {WebPlatformGroup} from '../data/platforms';

interface UnlockKeyModalProps {
  open: boolean;
  group: WebPlatformGroup | null;
  deviceId: string;
  onClose: () => void;
  onUnlocked: (groupKey: string, groupName: string, serverCount: number) => void;
  onToast: (msg: string) => void;
}

export function UnlockKeyModal({
  open,
  group,
  deviceId,
  onClose,
  onUnlocked,
  onToast,
}: UnlockKeyModalProps) {
  const [creatingLink, setCreatingLink] = useState(false);
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [codeInput, setCodeInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setShortUrl(null);
      setCopiedLink(false);
      setCodeInput('');
      setErrorMsg(null);
    }
  }, [open, group?.groupKey]);

  if (!open) return null;

  const handleGenerateLink = async () => {
    if (!group) return;
    setCreatingLink(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/key/create-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Id': deviceId,
        },
        body: JSON.stringify({
          groupKey: group.groupKey,
          deviceId,
        }),
      });

      const data = (await res.json()) as {shortUrl?: string; error?: string};
      if (!res.ok || !data.shortUrl) {
        setErrorMsg(data.error ?? 'Could not generate ShrinkMe link.');
        return;
      }

      setShortUrl(data.shortUrl);
      onToast('ShrinkMe key link ready!');
    } catch {
      setErrorMsg('Network error while creating key link. Please try again.');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shortUrl) return;
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedLink(true);
      onToast('Link copied');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onToast('Copy failed, please copy manually');
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toLowerCase();
    if (!cleaned) {
      setErrorMsg('Please enter your 1-time key code (e.g. 72hw71kqjhenbwb).');
      return;
    }

    setRedeeming(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/key/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Id': deviceId,
        },
        body: JSON.stringify({
          code: cleaned,
          groupKey: group?.groupKey,
          deviceId,
        }),
      });

      const data = (await res.json()) as {
        unlockedGroupKey?: string;
        unlockedGroupName?: string;
        serverCount?: number;
        error?: string;
      };

      if (!res.ok || !data.unlockedGroupKey) {
        setErrorMsg(data.error ?? 'Invalid or already used key.');
        return;
      }

      onUnlocked(
        data.unlockedGroupKey,
        data.unlockedGroupName ?? group?.name ?? 'Platform',
        data.serverCount ?? group?.serverCount ?? 1
      );
    } catch {
      setErrorMsg('Could not verify key right now. Please try again.');
    } finally {
      setRedeeming(false);
    }
  };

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
          aria-label="Close unlock dialog"
          className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#f0eef6] text-[#55556a] hover:bg-[#e5e2f2]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-10">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#3338c9] to-[#8446d6] text-white shadow-md">
            {group ? <Lock className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <h3 className="font-display truncate text-lg font-extrabold text-[#1f1f2b]">
              {group ? `Unlock ${group.name}` : 'Enter Access Key'}
            </h3>
            <p className="text-xs font-semibold text-[#6f6f80]">
              {group
                ? group.serverCount > 1
                  ? `1 Key unlocks ALL ${group.serverCount} servers (S1–S${group.serverCount}) on this device`
                  : '1-time device key unlocks this web portal'
                : 'Paste your one-time ShrinkMe key code below'}
            </p>
          </div>
        </div>

        {/* Step 1: Generate ShrinkMe Link (shown when a specific platform is selected) */}
        {group && (
          <div className="mt-4 rounded-2xl border border-[#dcd9f8] bg-gradient-to-br from-[#f6f5ff] to-[#eef6ff] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#3338c9] uppercase">
              <Sparkles className="h-4 w-4 text-[#8446d6]" />
              <span>Step 1 · Get Free 1-Time Key</span>
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#4f4f62]">
              Generate a ShrinkMe.io link, open it once, and receive a unique code (like{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-[#3338c9]">
                72hw71kqjhenbwb
              </code>
              ) locked to your device.
            </p>

            {!shortUrl ? (
              <button
                type="button"
                onClick={handleGenerateLink}
                disabled={creatingLink}
                className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#3338c9] via-[#5b40df] to-[#8446d6] px-4 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-70"
              >
                {creatingLink ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating ShrinkMe Link...</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    <span>Generate ShrinkMe Key Link</span>
                  </>
                )}
              </button>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-[#c9c5f6] bg-white px-3 py-2 text-xs font-semibold text-[#3338c9]">
                  <span className="min-w-0 flex-1 truncate">{shortUrl}</span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#ecebff] px-2.5 text-[11px] font-bold text-[#3338c9]"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <a
                  href={shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98]"
                >
                  <span>Open ShrinkMe Link &amp; Get Key</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Enter Key Code */}
        <form onSubmit={handleRedeem} className="mt-4 rounded-2xl border border-[#e4e0db] bg-[#faf9fc] p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#1f1f2b] uppercase">
            <KeyRound className="h-4 w-4 text-[#16a34a]" />
            <span>{group ? 'Step 2 · Enter Your Key Code' : 'Paste Your 1-Time Key'}</span>
          </div>

          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Paste code e.g. 72hw71kqjhenbwb"
            autoComplete="off"
            spellCheck={false}
            className="mt-2.5 h-12 w-full rounded-xl border-[1.5px] border-[#cfcdf3] bg-white px-3.5 font-mono text-[15px] font-bold tracking-wider text-[#1f1f2b] outline-none placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-[#8f8fa0] focus:border-[#3338c9]"
          />

          {errorMsg && (
            <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={redeeming}
            className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1f1f2b] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#3338c9] active:scale-[0.98] disabled:opacity-70"
          >
            {redeeming ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying Key...</span>
              </>
            ) : (
              <span>
                {group && group.serverCount > 1
                  ? `Unlock All ${group.name} (S1–S${group.serverCount})`
                  : 'Verify & Unlock'}
              </span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
