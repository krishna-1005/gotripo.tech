import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { WinterSnowCharacter } from "./WinterSnowCharacter";

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  drift: string;
}

const makeFlakes = (count: number, offset = 0): Flake[] =>
  Array.from({ length: count }, (_, idx) => {
    const i = idx + offset;
    const seed = (i * 37 + 13) % 100;
    return {
      id: i,
      left: `${(i * 3.6 + (seed % 7)) % 98}%`,
      size: 3 + (seed % 5),
      duration: `${offset > 0 ? 5 + (seed % 5) : 10 + (seed % 11)}s`,
      delay: `${offset > 0 ? -((seed % 4) * 0.4) : -((seed % 15) * 0.9)}s`,
      opacity: 0.35 + ((seed % 45) / 100),
      drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (seed % 34))}px`,
    };
  });

const BASE_FLAKES = makeFlakes(28, 0);
const BURST_FLAKES = makeFlakes(24, 100);

export function WinterSnowfall() {
  const { pathname } = useLocation();
  const [enabled, setEnabled] = useState(true);
  const [blizzardBurst, setBlizzardBurst] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("gotripo_winter_snow");
    if (saved === "off") setEnabled(false);
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const toggleSnow = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem("gotripo_winter_snow", next ? "on" : "off");
  };

  const triggerBlizzardBurst = () => {
    if (!enabled) {
      setEnabled(true);
      localStorage.setItem("gotripo_winter_snow", "on");
    }
    setBlizzardBurst(true);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => {
      setBlizzardBurst(false);
    }, 3500);
  };

  const activeFlakes = blizzardBurst ? [...BASE_FLAKES, ...BURST_FLAKES] : BASE_FLAKES;

  return (
    <>
      {enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[55] overflow-hidden print:hidden"
        >
          {activeFlakes.map((flake) => (
            <span
              key={flake.id}
              className="winter-snowflake"
              style={
                {
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                  "--flake-opacity": flake.opacity,
                  "--flake-drift": flake.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <WinterSnowCharacter
        snowEnabled={enabled}
        onToggleSnow={toggleSnow}
        onBlizzardBurst={triggerBlizzardBurst}
      />
    </>
  );
}
