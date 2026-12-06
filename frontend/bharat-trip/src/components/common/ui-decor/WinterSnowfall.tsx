import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Snowflake } from "lucide-react";

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  drift: string;
}

const FLAKES: Flake[] = Array.from({ length: 28 }, (_, i) => {
  const seed = (i * 37 + 13) % 100;
  return {
    id: i,
    left: `${(i * 3.6 + (seed % 5)) % 98}%`,
    size: 3 + (seed % 5),
    duration: `${10 + (seed % 11)}s`,
    delay: `${-((seed % 15) * 0.9)}s`,
    opacity: 0.35 + ((seed % 45) / 100),
    drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (seed % 34))}px`,
  };
});

export function WinterSnowfall() {
  const { pathname } = useLocation();
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("gotripo_winter_snow");
    if (saved === "off") setEnabled(false);
  }, []);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const toggleSnow = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem("gotripo_winter_snow", next ? "on" : "off");
  };

  return (
    <>
      {enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[55] overflow-hidden print:hidden"
        >
          {FLAKES.map((flake) => (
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

      <button
        type="button"
        onClick={toggleSnow}
        title={enabled ? "Pause snowfall" : "Enable winter snowfall"}
        className="fixed bottom-4 left-4 z-40 print:hidden inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-card/80 backdrop-blur-md px-3 py-1.5 text-[11px] font-bold text-foreground shadow-lg hover:border-sky-400/60 transition"
      >
        <Snowflake className={`size-3.5 text-sky-400 ${enabled ? "animate-spin [animation-duration:10s]" : "opacity-50"}`} />
        <span>{enabled ? "Snow On" : "Snow Off"}</span>
      </button>
    </>
  );
}

