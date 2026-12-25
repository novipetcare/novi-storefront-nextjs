"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  GA_MEASUREMENT_ID,
  META_PIXEL_ID,
  gaEnabled,
  metaEnabled,
  analyticsEnabled,
  pageview,
} from "../lib/gtag.js";

// Loads the Google tag (GA4) and/or the Meta Pixel and sends a page_view on
// every client-side route change. The first view is sent automatically by the
// GA config and the Pixel's base init, so the effect skips its first run to
// avoid a double count on the landing page. Each provider loads only when its
// ID is set; renders nothing when neither is configured.
export default function Analytics() {
  const pathname = usePathname();
  const isFirst = useRef(true);

  useEffect(() => {
    if (!analyticsEnabled()) return;
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    // Reading the query string here (instead of useSearchParams) keeps this a
    // plain client effect and avoids forcing a Suspense boundary on the tree.
    pageview(pathname + (window.location.search || ""));
  }, [pathname]);

  if (!analyticsEnabled()) return null;

  return (
    <>
      {gaEnabled() && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
            `}
          </Script>
        </>
      )}

      {metaEnabled() && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
            n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
    </>
  );
}
