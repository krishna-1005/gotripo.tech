import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Snowflake, Sparkles, X, Compass, Tag } from "lucide-react";

const SNOWMAN_LINES = [
  {
    text: "Brr! Fresh snowfall in Manali, Gulmarg & Shimla. Ready to explore?",
    ctaLabel: "Winter Plans",
    ctaTo: "/explore-india",
  },
  {
    text: "Psst! Grab 30% OFF Pro & Elite plans with code WINTER30!",
    ctaLabel: "Claim 30% Off",
    ctaTo: "/pricing",
  },
  {
    text: "Drag me anywhere on the screen or tap me for a snow flurry!",
    ctaLabel: "Plan a Trip",
    ctaTo: "/trip-type",
  },
  {
    text: "Pro tip: Check live weather on our newly generated Winter Escapes!",
    ctaLabel: "See New Plans",
    ctaTo: "/explore-india",
  },
];

export function WinterSnowCharacter({
  snowEnabled,
  onToggleSnow,
  onBlizzardBurst,
}: {
  snowEnabled: boolean;
  onToggleSnow: () => void;
  onBlizzardBurst: () => void;
}) {
  const [minimized, setMinimized] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [jumpKey, setJumpKey] = useState(0);
  const [isWaving, setIsWaving] = useState(false);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const mascotRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  // Subtle eye tracking following cursor
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!mascotRef.current || minimized) return;
      const rect = mascotRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 2.2;
      setEyeOffset({
        x: (dx / dist) * Math.min(maxOffset, dist / 60),
        y: (dy / dist) * Math.min(maxOffset, dist / 60),
      });
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [minimized]);

  const handleTapSnowman = () => {
    if (draggingRef.current) return;
    setJumpKey((k) => k + 1);
    setIsWaving(true);
    setBubbleOpen(true);
    setLineIndex((prev) => (prev + 1) % SNOWMAN_LINES.length);
    onBlizzardBurst();
    setTimeout(() => setIsWaving(false), 1200);
  };

  if (minimized) {
    return (
      <div className="fixed bottom-20 left-3 lg:bottom-4 lg:left-4 z-50 print:hidden flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-card/90 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-foreground shadow-lg hover:border-sky-400 hover:scale-105 transition"
          title="Summon Frosty the Snow Buddy"
        >
          <span className="text-base leading-none">⛄</span>
          <span>Frosty</span>
        </button>
        <button
          type="button"
          onClick={onToggleSnow}
          className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-card/85 backdrop-blur-md px-3 py-2 text-[11px] font-bold text-foreground shadow-lg hover:border-sky-400/60 transition"
          title={snowEnabled ? "Pause snowfall" : "Enable snowfall"}
        >
          <Snowflake className={`size-3.5 text-sky-400 ${snowEnabled ? "animate-spin [animation-duration:10s]" : "opacity-50"}`} />
          <span>{snowEnabled ? "On" : "Off"}</span>
        </button>
      </div>
    );
  }

  const activeLine = SNOWMAN_LINES[lineIndex];

  return (
    <motion.div
      ref={mascotRef}
      drag
      dragMomentum={false}
      onDragStart={() => {
        draggingRef.current = true;
      }}
      onDragEnd={() => {
        setTimeout(() => {
          draggingRef.current = false;
        }, 120);
      }}
      className="fixed bottom-20 left-3 lg:bottom-4 lg:left-4 z-50 print:hidden select-none touch-none flex flex-col items-start scale-90 sm:scale-100 origin-bottom-left"
    >
      {/* Interactive Speech Bubble */}
      <AnimatePresence>
        {bubbleOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.92 }}
            transition={{ duration: 0.2 }}
            className="mb-2.5 w-64 rounded-2xl border border-sky-400/35 bg-card/95 backdrop-blur-xl p-3.5 shadow-2xl text-foreground"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-500 dark:text-sky-300">
                <Sparkles className="size-3" /> Frosty • Winter Guide
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBubbleOpen(false);
                }}
                className="text-muted-foreground hover:text-foreground p-0.5 rounded"
                aria-label="Close Frosty speech bubble"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mb-3">{activeLine.text}</p>
            <div className="flex items-center gap-2">
              <Link
                to={activeLine.ctaTo}
                onClick={() => setBubbleOpen(false)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 text-[11px] font-bold hover:opacity-95 transition"
              >
                {activeLine.ctaTo === "/pricing" ? <Tag className="size-3" /> : <Compass className="size-3" />}
                {activeLine.ctaLabel}
              </Link>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSnow();
                }}
                className="h-8 px-2.5 rounded-xl bg-secondary border border-border text-[11px] font-semibold hover:bg-secondary/80 transition inline-flex items-center gap-1"
                title={snowEnabled ? "Pause snowfall" : "Enable snowfall"}
              >
                <Snowflake className={`size-3 text-sky-400 ${snowEnabled ? "animate-spin [animation-duration:8s]" : "opacity-40"}`} />
                {snowEnabled ? "On" : "Off"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Draggable / Clickable Snowman Character */}
      <div className="relative group flex items-end gap-1.5">
        <motion.button
          key={jumpKey}
          type="button"
          onClick={handleTapSnowman}
          initial={{ y: 0, rotate: 0, scale: 1 }}
          animate={
            jumpKey > 0
              ? { y: [0, -18, 0, -8, 0], rotate: [0, -6, 6, -3, 0], scale: [1, 1.08, 0.96, 1.03, 1] }
              : { y: [0, -4, 0] }
          }
          transition={
            jumpKey > 0
              ? { duration: 0.65, ease: "easeOut" }
              : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
          }
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          className="relative cursor-grab active:cursor-grabbing focus:outline-none drop-shadow-[0_10px_20px_rgba(56,189,248,0.3)]"
          title="Click Frosty for winter tips & snow burst! Drag to move."
        >
          {/* SVG Interactive Snowman */}
          <svg
            width="84"
            height="96"
            viewBox="0 0 100 115"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="overflow-visible"
          >
            {/* Ground snow shadow */}
            <ellipse cx="50" cy="108" rx="28" ry="5" fill="rgba(56,189,248,0.28)" />

            {/* Left twig arm (waves on tap) */}
            <motion.g
              animate={isWaving ? { rotate: [-12, 28, -12, 24, 0] } : { rotate: [0, -5, 0] }}
              transition={{ duration: isWaving ? 0.9 : 3, repeat: isWaving ? 0 : Infinity }}
              style={{ originX: "30px", originY: "68px" }}
            >
              <path d="M30 68 L11 54 M17 59 L13 49 M17 59 L8 60" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
            </motion.g>

            {/* Right twig arm */}
            <motion.g
              animate={isWaving ? { rotate: [10, -25, 10, -20, 0] } : { rotate: [0, 5, 0] }}
              transition={{ duration: isWaving ? 0.9 : 3, repeat: isWaving ? 0 : Infinity }}
              style={{ originX: "70px", originY: "68px" }}
            >
              <path d="M70 68 L89 54 M83 59 L87 49 M83 59 L92 60" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
            </motion.g>

            {/* Bottom snowball */}
            <circle cx="50" cy="83" r="24" fill="url(#snowGrad)" stroke="#bae6fd" strokeWidth="1.5" />

            {/* Coal buttons */}
            <circle cx="50" cy="76" r="2.6" fill="#0f172a" />
            <circle cx="50" cy="85" r="2.6" fill="#0f172a" />
            <circle cx="50" cy="94" r="2.6" fill="#0f172a" />

            {/* Head snowball */}
            <circle cx="50" cy="46" r="18" fill="url(#snowGrad)" stroke="#bae6fd" strokeWidth="1.5" />

            {/* Cozy Winter Scarf */}
            <path d="M34 59 Q50 66 66 59 L64 65 Q50 71 36 65 Z" fill="#0284c7" />
            <path d="M56 61 L63 79 L55 81 L50 64 Z" fill="#38bdf8" />
            <path d="M37 61 L63 61" stroke="#7dd3fc" strokeWidth="1.2" strokeDasharray="3 3" />

            {/* Rosy winter cheeks */}
            <ellipse cx="40" cy="49" rx="3.2" ry="2" fill="#fda4af" opacity="0.7" />
            <ellipse cx="60" cy="49" rx="3.2" ry="2" fill="#fda4af" opacity="0.7" />

            {/* Cursor-tracking Eyes */}
            <circle cx={43.5 + eyeOffset.x} cy={43 + eyeOffset.y} r="2.4" fill="#0f172a" />
            <circle cx={56.5 + eyeOffset.x} cy={43 + eyeOffset.y} r="2.4" fill="#0f172a" />
            <circle cx={44.2 + eyeOffset.x} cy={42.2 + eyeOffset.y} r="0.8" fill="#ffffff" />
            <circle cx={57.2 + eyeOffset.x} cy={42.2 + eyeOffset.y} r="0.8" fill="#ffffff" />

            {/* Carrot Nose */}
            <path d="M50 46 L61 48.5 L50 51 Z" fill="#f97316" />

            {/* Happy Smile */}
            <path d="M43 53 Q50 57.5 57 53" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Winter Beanie Hat */}
            <path d="M33 34 C34 19, 66 19, 67 34 Z" fill="#0369a1" />
            <rect x="31" y="31" width="38" height="6" rx="3" fill="#38bdf8" />
            <circle cx="50" cy="17" r="4.5" fill="#f8fafc" stroke="#bae6fd" strokeWidth="1" />

            <defs>
              <radialGradient id="snowGrad" cx="38%" cy="32%" r="70%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="70%" stopColor="#f0f9ff" />
                <stop offset="100%" stopColor="#dbeafe" />
              </radialGradient>
            </defs>
          </svg>
        </motion.button>

        {/* Tiny control pill beside Frosty */}
        <div className="mb-2 flex flex-col gap-1 opacity-85 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            className="size-6 rounded-full bg-card/85 border border-border text-muted-foreground hover:text-foreground flex items-center justify-center shadow-sm"
            title="Minimize Frosty"
            aria-label="Minimize snowman"
          >
            <X className="size-3" />
          </button>
          <button
            type="button"
            onClick={onToggleSnow}
            className="size-6 rounded-full bg-card/85 border border-border text-sky-400 hover:border-sky-400 flex items-center justify-center shadow-sm"
            title={snowEnabled ? "Pause snowfall" : "Enable snowfall"}
            aria-label="Toggle snow"
          >
            <Snowflake className={`size-3 ${snowEnabled ? "" : "opacity-40"}`} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

