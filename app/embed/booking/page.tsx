"use client";

import { useEffect, useRef } from "react";
import HeroSection from "@/components/hero";

export default function SenuCabsBooking() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = root.current?.querySelector(".booking-form-card");
    const panel = card?.parentElement;
    if (!panel) return;
    function report() {
      if (!panel || window.parent === window) return;
      const height = Math.ceil(panel.getBoundingClientRect().height);
      const summary = !!panel.querySelector("#trip-summary-section > div");
      for (const origin of ["https://senucabs.com","https://www.senucabs.com"]) {
        window.parent.postMessage({type:"senu:height", height, summary},origin);
      }
    }
    const resize = new ResizeObserver(report);
    resize.observe(panel);
    const changes = new MutationObserver(report);
    changes.observe(panel, {childList:true, subtree:true});
    report();
    return () => { resize.disconnect(); changes.disconnect(); };
  }, []);

  return <div id="sc-book" ref={root}>
    <meta name="robots" content="noindex,nofollow" />
    <HeroSection />
    <style>{`
      html,body,main {background:transparent!important;padding:0!important;margin:0!important;min-height:0!important}
      body > :is(header,nav,footer),body > a[href*="wa.me"],body > div:has(> a[href*="wa.me"]),body > .fixed:not(.MuiModal-root):not(:has([role="dialog"])) {display:none!important}
      #sc-book .hero-container {width:100%!important;min-height:0!important;height:auto!important;background:transparent!important;padding:0!important;overflow:visible!important}
      #sc-book .hero-container > .absolute,#sc-book .max-w-4xl > :first-child:not(.flex) {display:none!important}
      #sc-book .hero-container > .flex-grow,#sc-book .max-w-4xl {padding:0!important;overflow:visible!important;opacity:1!important;transition:none!important}
      #sc-book .max-w-4xl {max-width:480px!important}
      #sc-book .max-w-4xl > .flex {margin:0!important;padding:5px;animation:none!important;display:flex;flex-direction:column;gap:6px}
      #sc-book .booking-form-card {background:rgba(255,255,255,.90)!important;color:#191919;border:1px solid #fff!important;border-radius:17px;max-width:none;padding:18px;box-shadow:0 2px 7px #0002}
      #sc-book h3 {font:700 21px/1.3 Arial,sans-serif!important}
      #sc-book .booking-form-card p.hidden {display:block;font-size:12px!important}
      #sc-book label {color:#242424!important;font-weight:600!important}
      #sc-book .text-center button {color:#934800!important;text-decoration:underline}
      #sc-book .booking-form-card input,#sc-book .grid > button,#sc-book .grid-cols-1 button,#sc-book .mb-4 .flex button {background:white!important;border:1px solid #dedede!important;color:#151515!important;box-shadow:0 2px 4px #0001!important}
      #sc-book .booking-form-card input:focus {outline:2px solid #e39100!important}
      #sc-book .booking-form-card .mb-4 button[style*="background: rgb(13, 148, 136)"],#sc-book .booking-form-card .mb-4 button[style*="background:rgba(13,148,136"] {background:#ffa600!important;color:#141414!important;border-color:#f3a000!important}
      #sc-book .booking-form-card div[style*="border-radius: 50%"][style*="width: 20px"],#sc-book .booking-form-card div[style*="border-radius:50%"][style*="width:20px"],#sc-book button[title="Add Stop"] {background:#f69f00!important;color:#151515!important}
      #sc-book .booking-form-card svg {color:#b96800!important}
      #sc-book .booking-form-card .grid-cols-4 > button:has(div[style*="position: absolute"]),#sc-book .grid-cols-4 > button:has(div[style*="position:absolute"]),#sc-book .grid-cols-4 > button:hover {border:2px solid #ee9900!important;background:#fff2d7!important}
      #sc-book .grid-cols-1 {grid-template-columns:1.55fr 1fr}
      #sc-book #trip-summary-section:empty {display:none}
      #sc-book #trip-summary-section {width:100%;background:#fff;border-radius:14px}
      @media(min-width:610px){
        #sc-book .max-w-4xl:has(#trip-summary-section > div){max-width:980px!important}
        #sc-book .max-w-4xl > .flex:has(#trip-summary-section > div){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
        #sc-book #trip-summary-section > div{max-width:none;padding:14px}
        #sc-book .booking-form-card:has(+ #trip-summary-section > div){padding:14px}
        #sc-book .booking-form-card > .mt-4:has(button){display:none}
      }
      @media(max-width:370px){#sc-book .booking-form-card{padding:12px}#sc-book .grid-cols-1{grid-template-columns:1fr}}
    `}</style>
  </div>;
}
