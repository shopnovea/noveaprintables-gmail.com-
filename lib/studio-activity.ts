"use client";

import { track } from "@vercel/analytics";

/**
 * Privacy-first, event-name-only Creative Studio analytics.
 * Never send artwork, colors, titles, customer identifiers, email,
 * filenames, or saved-design IDs. Vercel requires a plan that supports
 * custom events to show these counts in its Analytics dashboard.
 */
export type StudioActivity =
  | "coloring-started"
  | "design-started"
  | "artwork-downloaded"
  | "design-saved"
  | "artwork-to-product";

const EVENT_NAMES: Record<StudioActivity, string> = {
  "coloring-started": "NOVÉA Coloring Started",
  "design-started": "NOVÉA Design Started",
  "artwork-downloaded": "NOVÉA Artwork Downloaded",
  "design-saved": "NOVÉA Design Saved",
  "artwork-to-product": "NOVÉA Artwork Used for Product",
};

export const STUDIO_OWNER_OPTOUT_KEY = "novea-owner-activity-optout-v1";

export function trackStudioActivity(action: StudioActivity, oncePerTab = false): void {
  if (typeof window === "undefined" ||
      !["noveaodelis.com", "www.noveaodelis.com"].includes(window.location.hostname)) return;
  try {
    if (window.localStorage.getItem(STUDIO_OWNER_OPTOUT_KEY) === "1") return;
    // Creation/coloring "started" is one count per browser tab session,
    // not one count per brush stroke, pixel, or page refresh.
    if (oncePerTab) {
      const key = "novea-studio-activity:" + action;
      if (window.sessionStorage.getItem(key) === "1") return;
      window.sessionStorage.setItem(key, "1");
    }
    track(EVENT_NAMES[action]);
  } catch {
    // Missing analytics, blocked storage or ad blockers must never block
    // editing, downloading, saving or purchasing.
  }
}
