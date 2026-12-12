"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const NAV: NavItem[] = [
  {
    href: "/",
    label: "Today",
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
      </>
    ),
  },
  {
    href: "/chart",
    label: "Live chart",
    icon: (
      <>
        <path d="M7 4v4M7 16v4M17 3v3M17 14v4" />
        <rect x="5" y="8" width="4" height="8" rx="1" />
        <rect x="15" y="6" width="4" height="8" rx="1" />
      </>
    ),
  },
  { href: "/academy", label: "Academy", icon: <path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z" /> },
  {
    href: "/playbooks",
    label: "Playbooks",
    icon: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 9h6M9 13h6M9 17h3" />
      </>
    ),
  },
  {
    href: "/replay",
    label: "Replay",
    icon: (
      <>
        <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />
        <path d="M10 9l5 3-5 3z" />
      </>
    ),
  },
  {
    href: "/paper",
    label: "Paper trading",
    icon: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18M16 15h2" />
      </>
    ),
  },
  {
    href: "/journal",
    label: "Journal",
    icon: (
      <>
        <path d="M5 4h11l3 3v13H5z" />
        <path d="M9 8h3M9 12h6M9 16h4" />
      </>
    ),
  },
  {
    href: "/tools",
    label: "Tools and glossary",
    icon: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" />
      </>
    ),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (
      <>
        <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="10" cy="17" r="2" />
      </>
    ),
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-[1_1_232px] flex-col gap-6 border-line bg-card px-4 py-6 md:max-w-[264px] md:border-r">
      <div className="flex items-center gap-2.5 px-2">
        <svg viewBox="0 0 32 32" aria-hidden="true" className="h-[34px] w-[34px] flex-none">
          <rect width="32" height="32" rx="9" fill="#5B3FD9" />
          <path d="M11 7v4M11 19v5M21 9v3M21 20v4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          <rect x="8.5" y="11" width="5" height="8" rx="1.5" fill="#fff" />
          <rect x="18.5" y="12" width="5" height="8" rx="1.5" fill="#C9BCFF" />
        </svg>
        <div>
          <div className="font-display text-base font-bold leading-tight">Trading Academy</div>
          <div className="text-[11px] text-caption">BTC · ETH · SOL</div>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm ${
                active ? "bg-accent-tint font-semibold text-accent-strong" : "font-medium text-body hover:bg-[#F3F1FB] hover:text-ink"
              }`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px] flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {item.icon}
              </svg>
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="mt-auto hidden flex-col gap-2 rounded-[14px] border border-line bg-panel p-3.5 md:flex">
        <span className="label">Build progress</span>
        <div className="font-semibold">Stage 3 of 6, in progress</div>
        <div className="h-1.5 rounded-full bg-[#E4DFF7]">
          <div className="h-1.5 w-2/6 rounded-full bg-accent" />
        </div>
        <div className="text-xs text-body">Live data, Today, Live chart, Tools and Level 1 of the Academy work. More lessons, playbooks, replay, paper trading and the journal come next.</div>
      </div>
    </nav>
  );
}
