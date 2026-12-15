"use client";

import { Analytics } from "@vercel/analytics/next";

// The owner's own browsers are never counted. Opening NOVÉA Management
// (/admin) while signed in as the owner marks this browser as the owner's. Visit any page with
// ?count-me=1 to undo it.
const OWNER_KEY = "novea-owner-browser";
function ownerBrowser(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("count-me") === "1") {
      localStorage.removeItem(OWNER_KEY);
      localStorage.removeItem("va-disable");
      return false;
    }
    return localStorage.getItem(OWNER_KEY) === "1";
  } catch {
    return false;
  }
}

export default function SafeAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        if (ownerBrowser()) return null;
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
