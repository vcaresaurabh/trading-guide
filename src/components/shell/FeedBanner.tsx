"use client";

import { feed } from "@/lib/market/feed";
import { useFeedStatus, useLastMessageAt, useNow } from "@/lib/market/hooks";

/** Page-wide notice when prices are not live. A stale price is never shown as live. */
export function FeedBanner() {
  const status = useFeedStatus();
  const last = useLastMessageAt();
  const now = useNow(1_000);

  if (status === "live" || status === "connecting") return null;

  if (status === "demo") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-tint px-3.5 py-3 text-[13.5px] text-warn-deep">
        <div>
          <strong>Demo data.</strong> These prices are generated for practice and are not real. Lessons and screens work the same way.
        </div>
        <button type="button" className="btn btn-secondary min-h-10" onClick={() => feed.setDemo(false)}>
          Switch to live Bybit data
        </button>
      </div>
    );
  }

  const age = now && last ? Math.max(0, Math.round((now.getTime() - last) / 1000)) : null;

  if (status === "reconnecting") {
    return (
      <div role="status" className="rounded-xl bg-warn-tint px-3.5 py-3 text-[13.5px] text-warn-deep">
        <strong>Reconnecting to Bybit.</strong> {age !== null ? `Showing prices from ${age} seconds ago.` : "Prices may be out of date."}
      </div>
    );
  }

  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-down-tint px-3.5 py-3 text-[13.5px] text-down-deep">
      <div>
        <strong>No connection to Bybit.</strong> Live charts are paused. The portal keeps trying every few seconds.
      </div>
      <button type="button" className="btn btn-secondary min-h-10 border-[#F7C9D1] text-down" onClick={() => feed.setDemo(true)}>
        Use demo data for now
      </button>
    </div>
  );
}
