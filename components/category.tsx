"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

/* ─── Types ─── */
interface ServiceData {
  id: string;
  title: string;
  desc: string;
  passion: string;
  bgImage: string;
  icon: React.FC<{ className?: string }>;
}

/* ─── SVG Icons ─── */
const PlaneIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path d="M6.428 1.151C6.708.591 7.213 0 8 0s1.292.592 1.572 1.151C9.861 1.73 10 2.431 10 3v3.691l5.17 2.585a1.5 1.5 0 0 1 .83 1.342V12a.5.5 0 0 1-.582.493l-5.507-.918-.375 2.253 1.318 1.318A.5.5 0 0 1 10.5 16h-5a.5.5 0 0 1-.354-.854l1.319-1.318-.376-2.253-5.507.918A.5.5 0 0 1 0 12v-1.382a1.5 1.5 0 0 1 .83-1.342L6 6.691V3c0-.568.14-1.271.428-1.849" />
  </svg>
);
const BuildingIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path d="M4 2.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3 0a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM4 5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM7.5 5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zm2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM4.5 8a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zm2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
    <path d="M2 1a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zm11 0H3v14h3v-2.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5V15h3z" />
  </svg>
);
const CompassIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path fillRule="evenodd" d="M8 .5a.5.5 0 0 1 .5.5v.518A7 7 0 0 1 14.74 7.5h.518a.5.5 0 0 1 0 1h-.518A7 7 0 0 1 8.5 14.982v.518a.5.5 0 0 1-1 0v-.518A7 7 0 0 1 1.258 8.5H.74a.5.5 0 0 1 0-1h.518A7 7 0 0 1 7.5 1.518V1a.5.5 0 0 1 .5-.5M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11" />
    <path d="M8 4a.5.5 0 0 1 .5.5v1.61a4.5 4.5 0 0 1 2.97 1.42l1.138-1.137a.5.5 0 0 1 .707.707L12.177 8.24a4.5 4.5 0 0 1-1.42 2.97H12.5a.5.5 0 0 1 0 1H8.5v1.75a.5.5 0 0 1-1 0V12.5H5.75a.5.5 0 0 1 0-1h1.743a4.5 4.5 0 0 1-1.42-2.97L4.935 9.668a.5.5 0 1 1-.707-.707l1.138-1.138A4.5 4.5 0 0 1 8.336 6.11V4.5A.5.5 0 0 1 8 4" />
  </svg>
);
const BriefcaseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path d="M6.5 1A1.5 1.5 0 0 0 5 2.5V3H1.5A1.5 1.5 0 0 0 0 4.5v8A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 3H11v-.5A1.5 1.5 0 0 0 9.5 1zm0 1h3a.5.5 0 0 1 .5.5V3H6v-.5a.5.5 0 0 1 .5-.5m1.886 6.914L15 7.151V12.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5V7.15l6.614 1.764a1.5 1.5 0 0 0 .772 0M1.5 4h13a.5.5 0 0 1 .5.5v1.616L8.129 7.948a.5.5 0 0 1-.258 0L1 6.116V4.5a.5.5 0 0 1 .5-.5" />
  </svg>
);
const HeartIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path fillRule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314" />
  </svg>
);
const MapPinIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
    <path fillRule="evenodd" d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
  </svg>
);

/* ─── Service Data (Generated custom Sri Lanka journey images) ─── */
const SERVICES: ServiceData[] = [
  {
    id: "1",
    title: "Airport Transfers",
    desc: "Seamless door-to-airport journeys with comfort and punctuality. Our professional drivers ensure you never miss a flight, with real-time tracking and immaculate vehicles standing by.",
    passion: "Seamless",
    bgImage: "/service/journey-airport.jpg",
    icon: PlaneIcon,
  },
  {
    id: "2",
    title: "City Tours",
    desc: "Discover the vibrant heart of the city with expert local guides. From ancient temples to bustling markets, immerse yourself in the culture, history and hidden gems of Sri Lanka's finest cities.",
    passion: "Vibrant",
    bgImage: "/service/journey-city.jpg",
    icon: BuildingIcon,
  },
  {
    id: "3",
    title: "Island Tours",
    desc: "Enchanting escapes across breathtaking islands and hidden beaches. Explore pristine coastlines, turquoise lagoons, and secluded coves found only with a trusted local guide by your side.",
    passion: "Enchanting",
    bgImage: "/service/journey-island.jpg",
    icon: CompassIcon,
  },
  {
    id: "4",
    title: "Corporate Travel",
    desc: "Professional, efficient, and tailored business travel solutions. From executive airport transfers to full conference logistics, we handle every detail so your team can focus on what matters.",
    passion: "Professional",
    bgImage: "/service/journey-corporate.jpg",
    icon: BriefcaseIcon,
  },
  {
    id: "5",
    title: "Wedding & Events",
    desc: "Magical moments crafted with elegance and unforgettable detail. Let us curate luxurious transportation and bespoke event travel that makes your special day truly extraordinary.",
    passion: "Magical",
    bgImage: "/service/journey-wedding.jpg",
    icon: HeartIcon,
  },
  {
    id: "6",
    title: "Long Distance",
    desc: "Exploring far horizons with comfort, safety, and style. Whether crossing the island or journeying to remote highland retreats, our long-distance service keeps you relaxed every mile of the way.",
    passion: "Exploring",
    bgImage: "/service/journey-long-distance.jpg",
    icon: MapPinIcon,
  },
];

/* ─── Main Component ─── */
export default function ServicesSection() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hasPreloaded, setHasPreloaded] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const autoRef = useRef<NodeJS.Timeout | null>(null);
  const total = SERVICES.length;

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % total);
  }, [total]);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || hasPreloaded) return;

    const triggerPreload = () => {
      setHasPreloaded(true);
      SERVICES.forEach((svc) => {
        const img = new window.Image();
        img.src = svc.bgImage;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      triggerPreload();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerPreload();
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasPreloaded]);

  useEffect(() => {
    if (paused) return;
    autoRef.current = setInterval(next, 5000);
    return () => {
      if (autoRef.current) clearInterval(autoRef.current);
    };
  }, [next, paused]);

  const selectIndex = (idx: number) => {
    setCurrent(idx);
  };

  const activeService = SERVICES[current];
  const ActiveIcon = activeService.icon;

  // Ordered upcoming cards for the stepped right-side carousel (matches 1.mp4)
  const carouselCards = Array.from({ length: total - 1 }, (_, offset) => {
    const idx = (current + 1 + offset) % total;
    return { service: SERVICES[idx], index: idx, offset };
  });

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[680px] sm:min-h-[720px] lg:min-h-[760px] overflow-hidden bg-[#0a1419] flex flex-col justify-between"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style>{`
        @keyframes journeyBgZoom {
          0% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        @keyframes journeyTextReveal {
          0% { opacity: 0; transform: translateY(18px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes journeyCardSlide {
          0% { opacity: 0.7; transform: translateX(28px); }
          100% { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {/* Full-Bleed Animated Background Stack (Covers entire section including header) */}
      {SERVICES.map((svc, idx) => {
        const isCurrent = idx === current;
        return (
          <div
            key={svc.id}
            className="absolute inset-0 overflow-hidden"
            style={{
              opacity: isCurrent ? 1 : 0,
              zIndex: isCurrent ? 1 : 0,
              transition: "opacity 0.95s cubic-bezier(0.22, 1, 0.36, 1)",
              willChange: "opacity",
            }}
          >
            <img
              src={svc.bgImage}
              alt={svc.title}
              loading={hasPreloaded ? "eager" : "lazy"}
              decoding="async"
              className="w-full h-full object-cover"
              style={{
                transform: isCurrent ? "scale(1.06)" : "scale(1)",
                transition: isCurrent
                  ? "transform 6s cubic-bezier(0.22, 1, 0.36, 1)"
                  : "transform 1.1s ease-out",
                willChange: "transform",
              }}
            />
          </div>
        );
      })}

      {/* Cinematic Dark Gradient Scrims (Left + Top/Bottom for crisp readability) */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(6, 15, 22, 0.84) 0%, rgba(6, 15, 22, 0.52) 48%, rgba(6, 15, 22, 0.24) 100%)",
        }}
      />
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(6, 15, 22, 0.68) 0%, rgba(6, 15, 22, 0.14) 34%, rgba(6, 15, 22, 0.14) 65%, rgba(6, 15, 22, 0.78) 100%)",
        }}
      />

      {/* Top Section Header (Overlayed cleanly over the full-bleed background) */}
      <div className="relative z-10 text-center px-4 pt-12 sm:pt-14 pb-4">
        <span
          className="block uppercase text-xs sm:text-[13px] font-semibold tracking-[3px] text-[#5eead4] mb-2.5 drop-shadow"
          style={{ fontFamily: "'Raleway', sans-serif" }}
        >
          The paths are many &middot; You choose
        </span>
        <h2
          className="font-bold text-white leading-tight mb-1.5 drop-shadow-md"
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(28px, 4.5vw, 44px)",
          }}
        >
          What&apos;s your journey?
        </h2>
        <p
          className="italic text-white/85 m-0 drop-shadow-sm"
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(15px, 2vw, 19px)",
          }}
        >
          Your adventure. Your way.
        </p>
        <span className="block w-12 h-[2px] bg-[#2dd4bf] mx-auto mt-3.5" />
      </div>

      {/* Main Content Grid: Left Active Info + Right Stepped Card Carousel */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 pt-6 sm:pt-8 pb-24 flex-1 flex flex-col lg:flex-row items-start lg:items-center gap-10 lg:gap-8">
          {/* Left Side: Active Service Title, Description & Explore Button */}
          <div
            key={`text-${activeService.id}`}
            className="w-full lg:w-[44%] text-left"
            style={{ animation: "journeyTextReveal 0.55s ease-out forwards" }}
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold tracking-[2px] uppercase mb-4">
              <ActiveIcon className="w-3.5 h-3.5 text-[#2dd4bf]" />
              <span>
                {String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} &middot; {activeService.passion}
              </span>
            </div>

            <h3
              className="text-white font-extrabold tracking-tight leading-[1.08] mb-4 drop-shadow-md"
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "clamp(34px, 4.8vw, 60px)",
              }}
            >
              {activeService.title}
            </h3>

            <p
              className="text-white/90 text-sm sm:text-base leading-relaxed max-w-lg mb-7"
              style={{ fontFamily: "'Raleway', sans-serif" }}
            >
              {activeService.desc}
            </p>

            <Link
              href="/all_packages"
              className="inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs sm:text-sm font-bold tracking-[1.8px] uppercase shadow-lg shadow-black/30 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
            >
              <span>Explore</span>
              <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                <path d="M1 8a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11A.5.5 0 0 1 1 8" />
                <path fillRule="evenodd" d="M7.5 5.5a.5.5 0 0 1 .707 0l3 3a.5.5 0 0 1 0 .707l-3 3a.5.5 0 0 1-.707-.707L9.793 8.5 7.5 6.207a.5.5 0 0 1 0-.707" />
              </svg>
            </Link>
          </div>

          {/* Right Side: Stepped Horizontal Vertical-Card Carousel (Smooth GPU layout glide) */}
          <div className="w-full lg:w-[56%] overflow-hidden">
            <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 no-scrollbar">
              <AnimatePresence mode="popLayout" initial={false}>
                {carouselCards.slice(0, 4).map(({ service: cardSvc, index: cardIdx, offset }) => {
                  const CardIcon = cardSvc.icon;
                  const isLeadCard = offset === 0;
                  return (
                    <motion.button
                      key={cardSvc.id}
                      layout
                      initial={{ opacity: 0, x: 60, scale: 0.92 }}
                      animate={{ opacity: isLeadCard ? 1 : 0.92, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -40, scale: 0.92 }}
                      transition={{
                        layout: { type: "spring", stiffness: 220, damping: 28, mass: 0.9 },
                        opacity: { duration: 0.4, ease: "easeOut" },
                        x: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                      }}
                      type="button"
                      onClick={() => selectIndex(cardIdx)}
                      aria-label={`View ${cardSvc.title}`}
                      className={`group relative flex-shrink-0 rounded-2xl overflow-hidden text-left cursor-pointer border ${
                        isLeadCard
                          ? "w-[210px] sm:w-[235px] lg:w-[245px] h-[300px] sm:h-[360px] lg:h-[400px] border-white/40 shadow-2xl shadow-black/60"
                          : "w-[175px] sm:w-[195px] lg:w-[205px] h-[255px] sm:h-[300px] lg:h-[330px] border-white/20 shadow-xl shadow-black/45 hover:opacity-100 hover:-translate-y-1.5"
                      }`}
                    >
                      <img
                        src={cardSvc.bgImage}
                        alt={cardSvc.title}
                        loading={hasPreloaded ? "eager" : "lazy"}
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.22) 50%, rgba(5,12,18,0.88) 100%)",
                        }}
                      />

                      {/* Card Bottom Content */}
                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex flex-col justify-end">
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[1.8px] text-[#5eead4] mb-1">
                          <CardIcon className="w-3 h-3" />
                          <span>{cardSvc.passion}</span>
                        </div>
                        <div
                          className="text-white font-bold text-base sm:text-lg leading-snug drop-shadow"
                          style={{ fontFamily: "'Playfair Display', serif" }}
                        >
                          {cardSvc.title}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom Center Circular Navigation Controls (Exact 1.mp4 Style) */}
        <div className="absolute bottom-6 sm:bottom-8 inset-x-0 z-20 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous journey"
            className="w-11 h-11 rounded-full bg-black/55 hover:bg-black/75 border border-white/30 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next journey"
            className="w-11 h-11 rounded-full bg-white hover:bg-[#0d9488] text-slate-900 hover:text-white flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
    </section>
  );
}
