"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { GA_MEASUREMENT_ID, gaEnabled, pageview } from "../lib/gtag.js";

// Loads the Google tag (gtag.js) for GA4 and sends a page_view on every
// client-side route change. The initial page_view is sent automatically by
// gtag('config', ...), so the effect skips its first run to avoid a double
// count on the landing page. Renders nothing until the Measurement ID is set.
export default function Analytics() {
  const pathname = usePathname();
  const isFirst = useRef(true);

  useEffect(() => {
    if (!gaEnabled()) return;
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    // Reading the query string here (instead of useSearchParams) keeps this a
    // plain client effect and avoids forcing a Suspense boundary on the tree.
    pageview(pathname + (window.location.search || ""));
  }, [pathname]);

  if (!gaEnabled()) return null;

  return (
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
  );
}
