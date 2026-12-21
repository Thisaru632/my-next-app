'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Footer from '@/components/footer';
import { ArrowRight, Calendar, Clock, Gauge, MapPin, Mountain, Sparkles } from 'lucide-react';

export default function PackagesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 flex flex-col justify-between pt-28 sm:pt-32">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16 flex-1 flex flex-col items-center">
        {/* Header Section */}
        <div className="text-center max-w-2xl mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mb-3 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Curated Sri Lanka Journeys</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Tour Packages
          </h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Explore our specially crafted private tour packages across Sri Lanka with comfortable A/C vehicles and experienced drivers.
          </p>
        </div>

        {/* Packages Grid */}
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-100 overflow-hidden group flex flex-col">
            {/* Package Image */}
            <Link href="/packages/adams-peak" className="block relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
              <Image
                src="/offers/adams-peak-seasonal.jpg"
                alt="Sri Padaya (Adam's Peak) Tour Package"
                fill
                priority
                sizes="(max-width: 640px) 100vw, 448px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/90 text-slate-950 text-[11px] font-extrabold uppercase tracking-wider shadow">
                <Mountain className="w-3.5 h-3.5" />
                Sri Pada Season Special
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-white">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/20">
                  <Calendar className="w-3.5 h-3.5 text-amber-300" />
                  December – May
                </span>
                <span className="text-xs font-bold bg-emerald-600/90 px-2.5 py-1 rounded-lg shadow">
                  From Rs. 23,000/=
                </span>
              </div>
            </Link>

            {/* Package Content */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                  Sri Padaya (Adam&apos;s Peak) Tour Package
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Plan your sacred Sri Pada pilgrimage &amp; sunrise journey with private A/C cars and vans, courteous hill-country drivers, and fuel included.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    Colombo → Sri Pada (Hatton)
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                    <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                    300km
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    43hrs
                  </span>
                </div>
              </div>

              {/* Explore Button */}
              <Link
                href="/packages/adams-peak"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold text-base rounded-2xl shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/35 transition-all duration-200"
              >
                <span>Explore</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
