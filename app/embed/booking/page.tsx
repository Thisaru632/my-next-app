"use client";

import { useEffect, useRef } from "react";
import EmbedHeroSection from "@/components/embed/EmbedHeroSection";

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
    <EmbedHeroSection />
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
      /* Senu Cabs only. Keep the same booking components, dialogs and pricing. */
      html {font-size:115%!important}
      #sc-book .max-w-4xl {max-width:550px!important}
      #sc-book .max-w-4xl:has(#trip-summary-section > div){max-width:1128px!important}
      #sc-book #trip-summary-section {background:transparent}
      #sc-book .booking-form-card,#sc-book #trip-summary-section > div {
        background:rgba(255,255,255,.86)!important;backdrop-filter:blur(18px)!important;
        border:1px solid #ffffffdc!important;border-radius:17px!important;min-width:0;box-shadow:0 3px 10px #0001!important
      }
      #sc-book .booking-form-card h3{font-size:24px!important}
      #sc-book .booking-form-card p.hidden{font-size:14px!important}
      #sc-book button,#sc-book .text-center button,.MuiDialog-root button {text-decoration:none!important}
      #sc-book .booking-form-card label{font-size:13px!important;font-weight:700!important}
      #sc-book .booking-form-card input{font-size:15px!important;min-height:43px;padding-right:34px!important}
      #sc-book .booking-form-card .mb-4 button{font-size:15px!important;min-height:45px}
      #sc-book .grid-cols-4 > button {min-height:73px}
      #sc-book .grid-cols-4 > button > div:not([style*="absolute"]){font-size:13px!important}
      #sc-book .grid-cols-4 img{width:34px!important;height:28px!important;object-fit:contain}
      #sc-book .booking-form-card .grid-cols-1 > div > div{background:white!important;border-radius:10px}
      #sc-book .booking-form-card .mt-4 button,#sc-book #trip-summary-section button:not(.MuiIconButton-root){border-color:#e49812!important;background:#fffaf0!important;color:#201a11!important;box-shadow:none!important}
      #sc-book .booking-form-card .mt-4 button{font-size:14px!important}
      #trip-summary-section > div > div:first-child > div:first-child {background:#ffa600!important;color:black!important}
      #trip-summary-section :is(div,span,p):not([role=alert]){color:#191919!important}
      #trip-summary-section :is(span,div)[style*="font-size:0.6"] {font-size:13px!important}
      #trip-summary-section svg {color:#a95b00!important}
      #trip-summary-section #booking-summary-rate-area {background:#fff0d5!important;border:1px solid #ffcc74!important;border-radius:13px!important;padding:15px!important}
      #booking-summary-rate-area span[style*="1.3"] {font-size:clamp(24px,6vw,31px)!important;line-height:1.2!important;color:#111!important;font-weight:800!important}
      #sc-book #trip-summary-section button.inline-flex.uppercase {background:#ffa600!important;color:#111!important;min-height:49px;border:none!important;font-size:16px!important;font-weight:800!important;box-shadow:0 3px 6px #0001!important}
      #sc-book #trip-summary-section button.inline-flex.uppercase:hover {background:#ffb627!important}
      #sc-book .booking-form-card button:focus-visible,body button:focus-visible {outline:2px solid #995b00;outline-offset:2px}
      body .MuiDialog-paper {background:#fffefa;color:#171717;border-radius:16px}
      body .MuiDialog-paper :is(.MuiButton-contained,.Mui-selected,.MuiPickersDay-root.Mui-selected),body .MuiDialog-paper [aria-pressed=true] {background:#ffa600!important;color:#111!important}
      body .MuiDialog-paper :is(.MuiButton-text,.MuiButton-outlined,.MuiIconButton-root,.MuiSvgIcon-root):not(.Mui-error) {color:#924c00!important}
      body .MuiDialog-paper :is(.Mui-focused fieldset,.MuiButton-outlined){border-color:#e89400!important}
      body .MuiDialog-paper .MuiInputLabel-root.Mui-focused {color:#955300}
      body .MuiDialog-paper .MuiButtonBase-root {text-transform:none}
      @media(max-width:400px){#sc-book .booking-form-card{padding:12px}#sc-book .booking-form-card .mb-4 button{font-size:14px!important;padding:9px 3px!important}#sc-book .booking-form-card label{font-size:12px!important}#sc-book .grid-cols-4 > button{padding-inline:2px!important}}
      body :where(#sc-book,.MuiModal-root,[role=dialog]) :is([style*="color:#0d9488" i],[style*="color: #0d9488" i],[style*="color:#0f766e" i],[style*="color: #0f766e" i],[style*="color:#3b82f6" i],[style*="color: #3b82f6" i],[style*="color:#2563eb" i],[style*="color: #2563eb" i],[style*="color:#14b8a6" i],[style*="color: #14b8a6" i],[style*="color:#0891b2" i],[style*="color: #0891b2" i],[style*="color:#0284c7" i],[style*="color: #0284c7" i],[style*="color:#1e40af" i],[style*="color: #1e40af" i],[style*="color:#1976d2" i],[style*="color: #1976d2" i],[style*="color:#0ea5e9" i],[style*="color: #0ea5e9" i],[style*="color:#06b6d4" i],[style*="color: #06b6d4" i],[style*="color:#0369a1" i],[style*="color: #0369a1" i],[style*="color:#059669" i],[style*="color: #059669" i],[style*="color:#115e59" i],[style*="color: #115e59" i],[style*="color:rgb(13, 148, 136)" i],[style*="color: rgb(13, 148, 136)" i],[style*="color:rgb(15, 118, 110)" i],[style*="color: rgb(15, 118, 110)" i],[style*="color:rgb(59, 130, 246)" i],[style*="color: rgb(59, 130, 246)" i],[style*="color:rgb(37, 99, 235)" i],[style*="color: rgb(37, 99, 235)" i],[style*="color:rgb(20, 184, 166)" i],[style*="color: rgb(20, 184, 166)" i],[style*="color:rgb(8, 145, 178)" i],[style*="color: rgb(8, 145, 178)" i],[style*="color:rgb(2, 132, 199)" i],[style*="color: rgb(2, 132, 199)" i],[style*="color:rgb(30, 64, 175)" i],[style*="color: rgb(30, 64, 175)" i],[style*="color:rgb(25, 118, 210)" i],[style*="color: rgb(25, 118, 210)" i],[style*="color:rgb(14, 165, 233)" i],[style*="color: rgb(14, 165, 233)" i],[style*="color:rgb(6, 182, 212)" i],[style*="color: rgb(6, 182, 212)" i],[style*="color:rgb(3, 105, 161)" i],[style*="color: rgb(3, 105, 161)" i],[style*="color:rgb(5, 150, 105)" i],[style*="color: rgb(5, 150, 105)" i],[style*="color:rgb(17, 94, 89)" i],[style*="color: rgb(17, 94, 89)" i]){color:#25211d!important}
      body :where(#sc-book,.MuiModal-root,[role=dialog]) :is([style*="background:#0d9488" i],[style*="background: #0d9488" i],[style*="background:#0f766e" i],[style*="background: #0f766e" i],[style*="background:#3b82f6" i],[style*="background: #3b82f6" i],[style*="background:#2563eb" i],[style*="background: #2563eb" i],[style*="background:#14b8a6" i],[style*="background: #14b8a6" i],[style*="background:#0891b2" i],[style*="background: #0891b2" i],[style*="background:#0284c7" i],[style*="background: #0284c7" i],[style*="background:#1e40af" i],[style*="background: #1e40af" i],[style*="background:#1976d2" i],[style*="background: #1976d2" i],[style*="background:#0ea5e9" i],[style*="background: #0ea5e9" i],[style*="background:#06b6d4" i],[style*="background: #06b6d4" i],[style*="background:#0369a1" i],[style*="background: #0369a1" i],[style*="background:#059669" i],[style*="background: #059669" i],[style*="background:#115e59" i],[style*="background: #115e59" i],[style*="background:rgb(13, 148, 136)" i],[style*="background: rgb(13, 148, 136)" i],[style*="background:rgb(15, 118, 110)" i],[style*="background: rgb(15, 118, 110)" i],[style*="background:rgb(59, 130, 246)" i],[style*="background: rgb(59, 130, 246)" i],[style*="background:rgb(37, 99, 235)" i],[style*="background: rgb(37, 99, 235)" i],[style*="background:rgb(20, 184, 166)" i],[style*="background: rgb(20, 184, 166)" i],[style*="background:rgb(8, 145, 178)" i],[style*="background: rgb(8, 145, 178)" i],[style*="background:rgb(2, 132, 199)" i],[style*="background: rgb(2, 132, 199)" i],[style*="background:rgb(30, 64, 175)" i],[style*="background: rgb(30, 64, 175)" i],[style*="background:rgb(25, 118, 210)" i],[style*="background: rgb(25, 118, 210)" i],[style*="background:rgb(14, 165, 233)" i],[style*="background: rgb(14, 165, 233)" i],[style*="background:rgb(6, 182, 212)" i],[style*="background: rgb(6, 182, 212)" i],[style*="background:rgb(3, 105, 161)" i],[style*="background: rgb(3, 105, 161)" i],[style*="background:rgb(5, 150, 105)" i],[style*="background: rgb(5, 150, 105)" i],[style*="background:rgb(17, 94, 89)" i],[style*="background: rgb(17, 94, 89)" i]){background:#ffa600!important;color:#111!important}
      body :where(#sc-book,.MuiModal-root,[role=dialog]) :is([style*="background:rgba(13,148,136,0." i],[style*="background: rgba(13,148,136,0." i],[style*="background:rgba(59,130,246,0." i],[style*="background: rgba(59,130,246,0." i],[style*="background:rgba(13, 148, 136, 0." i],[style*="background: rgba(13, 148, 136, 0." i],[style*="background:rgba(59, 130, 246, 0." i],[style*="background: rgba(59, 130, 246, 0." i],[style*="background:rgba(20,184,166,0." i],[style*="background: rgba(20,184,166,0." i],[style*="background:rgba(37,99,235,0." i],[style*="background: rgba(37,99,235,0." i]){background:#fffaf0!important;border-color:#ffd28a!important;color:#24201b!important}
      body :where(#sc-book,.MuiModal-root,[role=dialog]) [style*="linear-gradient"]:is([style*="#0d9488"],[style*="#3b82f6"],[style*="13, 148, 136"],[style*="59, 130, 246"]){background:#ffa600!important;color:#111!important;box-shadow:none!important}
      body .MuiDialog-paper > .MuiBox-root:first-child {background:#fff2d8!important;border-color:#ffd48a!important}
      body .MuiDialog-paper .MuiBox-root .MuiTypography-root:not(.Mui-error) {color:#201d17!important}
      body .MuiDialog-paper .MuiDialogContent-root .MuiBox-root:has(> .MuiTypography-root:only-child),
      body .MuiDialog-paper .MuiDialogContent-root .MuiBox-root:has(> svg + .MuiTypography-root:last-child) {background:#ffefd0!important;border-color:#ffca66!important;color:#171717!important}
      body .MuiDialog-paper .MuiDialogContent-root .MuiBox-root > .MuiBox-root:hover {border-color:#e69b00!important}
      body .MuiDialog-paper .MuiDialogContent-root .MuiBox-root > .MuiTypography-root {font-size:max(.77rem,13px)}
      body .MuiDialog-paper .MuiButton-contained:hover,body .MuiDialog-paper button[style*="linear-gradient"] {background:#ffa600!important;color:#161616!important;box-shadow:none!important}
      body .MuiDialog-paper .MuiDialogTitle-root {background:#fff1d6!important;color:#171717}
      body .MuiDialog-paper button:disabled {opacity:.62}
      #sc-book #booking-summary-rate-area div[style*="background: rgb(239, 68, 68)"],#sc-book #booking-summary-rate-area div[style*="background:#ef4444"] {background:#ffca60!important;color:#171717!important}
      #sc-book #trip-summary-section div[style*="border: 1px solid rgba(13, 148"],#sc-book #trip-summary-section div[style*="border:1px solid rgba(13,148"] {border-color:#ffcf85!important}
      #sc-book #trip-summary-section div[style*="font-size: 0.6"],#sc-book #trip-summary-section span[style*="font-size: 0.6"] {font-size:13px!important}
      #sc-book .booking-form-card [style*="background: linear-gradient"][style*="34, 197"],#sc-book .booking-form-card [style*="background:linear-gradient"][style*="22c55e"] {background:#ffa600!important}
      #sc-book .booking-form-card .grid-cols-4 > button > div:last-child {font-size:13px!important}
      #sc-book .booking-form-card button[title="Add Stop"]{color:#191919!important}
      @media(max-width:400px){#sc-book .booking-form-card input{font-size:16px!important}#sc-book .grid-cols-4{gap:5px}#sc-book .booking-form-card .grid-cols-4 > button{min-width:0}}
    `}</style>
  </div>;
}
