
"use client";

import { Analytics } from "@vercel/analytics/next";

export default function SafeAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);

        if (
          /^\/(success|checkout|purchase|download|api|admin|dashboard)(\/|$)/i.test(url.pathname)
        ) {
          return null;
        }

        url.search = "";
        url.hash = "";

        return {
          ...event,
          url: url.toString(),
        };
      }}
    />
  );
}
