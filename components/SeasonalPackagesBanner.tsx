"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, X, ChevronLeft, Mountain, CheckCircle2 } from "lucide-react";

export default function SeasonalPackagesBanner() {
  const [visible, setVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={
        !collapsed
          ? "fixed inset-x-0 sm:inset-x-auto sm:right-0 top-1/2 -translate-y-1/2 z-40 pointer-events-none flex justify-center sm:block px-4 sm:px-0"
          : "fixed right-0 top-1/2 -translate-y-1/2 z-40 pointer-events-none"
      }
    >
      <AnimatePresence mode="wait">
        {!collapsed ? (
          <motion.div
            key="expanded-seasonal-banner"
            initial={{ x: "110%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "110%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="pointer-events-auto relative w-full max-w-[350px] sm:w-[400px] md:w-[430px] sm:max-w-[92vw] flex flex-col rounded-2xl sm:rounded-r-none overflow-hidden shadow-2xl border sm:border-r-0 border-amber-300/45"
            style={{
              background:
                "linear-gradient(160deg, rgba(6, 78, 59, 0.97) 0%, rgba(15, 23, 42, 0.98) 100%)",
              backdropFilter: "blur(12px)",
            }}
          >
            {/* Top gold accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400" />

            {/* Adam's Peak Featured Image */}
            <div className="relative w-full h-[175px] sm:h-[205px] overflow-hidden">
              <Image
                src="/offers/adams-peak-seasonal.jpg"
                alt="Sri Padaya (Adam's Peak) Special Seasonal Packages"
                fill
                priority
                sizes="(max-width: 640px) 350px, 430px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#062c28] via-black/25 to-black/30" />

              {/* Seasonal badge */}
              <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-amber-300/50 text-amber-200 text-[11px] font-extrabold tracking-wider uppercase shadow">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Seasonal Packages
              </div>

              {/* Close / Minimize button */}
              <button
                type="button"
                aria-label="Hide seasonal packages banner"
                onClick={() => setCollapsed(true)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/55 hover:bg-black/75 text-white/90 hover:text-white border border-white/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Title overlay at bottom of image */}
              <div className="absolute bottom-2.5 left-4 right-4 text-left">
                <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold tracking-wide uppercase">
                  <Mountain className="w-3.5 h-3.5" />
                  Sri Pada Season Special
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-tight drop-shadow">
                  Sri Padaya (Adam&apos;s Peak) Special Packages
                </h3>
              </div>
            </div>

            {/* Content & CTA */}
            <div className="p-4 sm:p-5 text-left space-y-3.5">
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                Plan your sacred Sri Pada pilgrimage &amp; sunrise journey with safe, comfortable private transport.
              </p>

              <ul className="space-y-1.5 text-xs sm:text-[13px] text-emerald-50/90 font-medium">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>A/C Cars, Vans &amp; Buses with experienced drivers</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Flexible Nallathanniya &amp; Hatton drop/return trips</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Special seasonal rates with 24/7 support</span>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => {
                  const section = document.getElementById("seasonal-packages");
                  if (section) {
                    section.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                  setCollapsed(true);
                }}
                className="mt-2 inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg transition-all duration-200 active:scale-95 cursor-pointer"
              >
                Explore Packages
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="collapsed-seasonal-tab"
            type="button"
            aria-label="Show seasonal packages banner"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            onClick={() => setCollapsed(false)}
            className="pointer-events-auto flex items-center gap-1.5 py-3 px-2.5 rounded-l-xl shadow-xl border border-r-0 border-amber-300/40 text-white cursor-pointer hover:brightness-110 transition-all"
            style={{
              background:
                "linear-gradient(180deg, rgba(6, 78, 59, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)",
              writingMode: "vertical-rl",
              textOrientation: "mixed",
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-xs font-bold tracking-wide text-amber-200">
              Sri Padaya (Adam&apos;s Peak) Packages
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
