import {useEffect, useState} from 'react';
import {Check, Copy, KeyRound, Loader2, Sparkles, Unlock, X} from 'lucide-react';

interface ClaimKeyModalProps {
  claimId: string | null;
  deviceId: string;
  onClose: () => void;
  onUnlocked: (groupKey: string, groupName: string, serverCount: number) => void;
  onToast: (msg: string) => void;
}

export function ClaimKeyModal({
  claimId,
  deviceId,
  onClose,
  onUnlocked,
  onToast,
}: ClaimKeyModalProps) {
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState<string | null>(null);
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [groupName, setGroupName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    if (!claimId) return;
    let cancelled = false;

    const claimKey = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/key/claim', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Device-Id': deviceId,
          },
          body: JSON.stringify({claimId, deviceId}),
        });
        const data = (await res.json()) as {
          code?: string;
          groupKey?: string;
          groupName?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.code) {
          setErrorMsg(data.error ?? 'Could not claim this key link.');
          return;
        }
        setCode(data.code);
        setGroupKey(data.groupKey ?? null);
        setGroupName(data.groupName ?? 'Platform');
      } catch {
        if (!cancelled) {
          setErrorMsg('Network error while claiming your key.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void claimKey();
    return () => {
      cancelled = true;
    };
  }, [claimId, deviceId]);

  if (!claimId) return null;

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onToast('One-time key copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('Copy failed, please copy code manually');
    }
  };

  const handleUseKeyNow = async () => {
    if (!code) return;
    setUnlocking(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/key/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Id': deviceId,
        },
        body: JSON.stringify({
          code,
          groupKey: groupKey ?? undefined,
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
        setErrorMsg(data.error ?? 'Could not redeem key.');
        return;
      }
      onUnlocked(
        data.unlockedGroupKey,
        data.unlockedGroupName ?? groupName,
        data.serverCount ?? 1
      );
    } catch {
      setErrorMsg('Failed to redeem key. Try again.');
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div
      className="hd-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hd-sub-card text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close key claim dialog"
          className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-[#ffd166] shadow-inner">
          <KeyRound className="h-7 w-7" />
        </div>

        {loading ? (
          <div className="py-6">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#ffd166]" />
            <p className="mt-3 text-sm font-bold text-white/90">
              Generating your 1-time device key...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="py-3">
            <h3 className="font-display text-lg font-black text-white">Key Link Unavailable</h3>
            <p className="mt-2 rounded-xl bg-rose-500/25 px-3 py-2.5 text-xs font-semibold text-rose-100">
              {errorMsg}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 min-h-[44px] w-full rounded-xl bg-white px-4 text-sm font-extrabold text-[#2428a8]"
            >
              Back to Study Ram Hub
            </button>
          </div>
        ) : (
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest text-[#ffd166] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>One-Time Device Key Ready</span>
            </div>

            <h3 className="font-display mt-1.5 text-xl font-black text-white">
              {groupName}
            </h3>
            <p className="mt-1 text-xs text-white/80">
              Valid once on this device only. Unlocks all S servers for {groupName}.
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-white/25 bg-black/25 px-4 py-3">
              <code className="font-mono text-lg font-extrabold tracking-widest text-[#ffd166] select-all">
                {code}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleUseKeyNow}
              disabled={unlocking}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 text-sm font-black text-[#08261a] shadow-lg transition active:scale-[0.98] disabled:opacity-70"
            >
              {unlocking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Unlocking All Servers...</span>
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Use Key &amp; Unlock {groupName}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
