import { Link } from "react-router-dom";
import { Snowflake, ArrowRight, Copy, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function WinterSaleBanner({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText("WINTER30").catch(() => {});
    setCopied(true);
    toast.success("Winter Sale code WINTER30 copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-r from-sky-950/90 via-slate-900/95 to-cyan-950/90 text-white shadow-xl ${
        compact ? "p-5 md:p-6" : "p-6 md:p-10"
      }`}
    >
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-sky-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-emerald-400/15 blur-3xl" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-300 text-[11px] font-bold uppercase tracking-widest">
            <Snowflake className="size-3.5" />
            <span>Winter Wonderland Sale • Limited Time</span>
          </div>
          <h3 className={`font-display font-bold tracking-tight ${compact ? "text-xl md:text-2xl" : "text-2xl md:text-4xl"}`}>
            Save <span className="text-sky-300">30% Off</span> Pro &amp; Elite Travel Plans This Winter
          </h3>
          <p className="text-xs sm:text-sm text-sky-100/80 leading-relaxed">
            Unlock unlimited AI snow-trip itineraries, live weather routing, and collaborative group rooms for Manali, Leh, Gulmarg, Shimla &amp; Auli.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-dashed border-sky-300/50 text-xs font-bold tracking-wider text-sky-100 transition"
          >
            {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5 text-sky-300" />}
            <span>Code: WINTER30</span>
          </button>

          <Link
            to="/pricing"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-bold text-xs sm:text-sm shadow-lg hover:opacity-95 transition"
          >
            <Sparkles className="size-4" /> Claim 30% Off
          </Link>

          <Link
            to="/explore-india"
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs sm:text-sm font-semibold text-white transition"
          >
            Winter Plans <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

