import {useEffect, useState} from 'react';
import {STUDY_RAM_LOGO} from '../data/platforms';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({onDone}: SplashScreenProps) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => {
      setLeaving(true);
    }, 1350);
    const doneTimer = window.setTimeout(() => {
      onDone();
    }, 1780);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  const handleSkip = () => {
    setLeaving(true);
    window.setTimeout(onDone, 220);
  };

  return (
    <div
      className={`hd-splash ${leaving ? 'hd-leave' : ''}`}
      onClick={handleSkip}
      role="button"
      tabIndex={0}
      aria-label="Study Ram Hub Loading Screen, tap to continue"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSkip();
      }}
    >
      <div className="my-auto flex flex-col items-center text-center">
        <div className="hd-splash-logo">
          <div className="hd-ring" />
          <div className="hd-ring2" />
          <div className="relative z-10 h-[116px] w-[116px] overflow-hidden rounded-full border-[3px] border-white/90 bg-[#2428a8] shadow-[0_0_40px_rgba(120,160,255,0.65)]">
            <img
              src={STUDY_RAM_LOGO}
              alt="Study Ram Hub Logo"
              className="h-full w-full scale-[1.18] object-cover"
            />
          </div>
        </div>

        <h1 className="font-display m-0 text-[30px] font-black tracking-[0.1em] text-white sm:text-[34px]">
          STUDY RAM <span className="text-[#ffd166]">HUB</span>
        </h1>
        <p className="mt-2 text-[11px] font-semibold tracking-[0.26em] text-white/80 uppercase">
          All Web Portals • One Hub
        </p>

        <div className="hd-splash-bar">
          <div />
        </div>
        <small className="mt-2.5 text-[11px] font-semibold tracking-[0.12em] text-white/75 uppercase">
          Preparing Study Web Portals...
        </small>
      </div>

      <div className="text-[11px] font-semibold tracking-[0.12em] text-white/65 uppercase">
        Study Ram Hub • Tap anywhere to enter
      </div>
    </div>
  );
}
