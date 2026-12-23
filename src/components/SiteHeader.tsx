"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MORE_NAV, PRIMARY_NAV } from "@/lib/routes";
import type { Locale } from "@/lib/i18n/config";
import { localePath } from "@/lib/i18n/paths";
import { SiteMark } from "./SiteMark";

/**
 * The header and its overflow menu.
 *
 * The menu is NOT a descendant of the nav. The nav is a horizontal scroller
 * (`overflow-x-auto`) so the primary links fit on a phone; an overflow ancestor
 * clips absolutely-positioned descendants, so a dropdown inside the nav would
 * be cut off. It is rendered as a sibling of <nav>, inside <header>, and
 * positioned from the trigger's measured rectangle.
 */
export function SiteHeader({
  locale,
  labels,
  navLabel,
  languageLabel,
  currentPath,
  shortName,
  moreLabel,
}: {
  locale: Locale;
  labels: Record<string, string>;
  navLabel: string;
  languageLabel: string;
  currentPath: string;
  shortName: string;
  moreLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const childActive = MORE_NAV.some((href) => href === currentPath);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    const header = headerRef.current;
    if (!trigger || !menu || !header) return;
    const triggerRect = trigger.getBoundingClientRect();
    const headerRect = header.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 184;
    let left = triggerRect.right - headerRect.left - menuWidth;
    const maxLeft = headerRect.width - menuWidth - 8;
    left = Math.max(8, Math.min(left, maxLeft));
    setPos({ top: triggerRect.bottom - headerRect.top + 2, left });
  }, []);

  /** Keep the current page's nav link visible inside the phone scroller. */
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) return;
    const pad = 8;
    const navRect = nav.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    if (aRect.left < navRect.left + pad) {
      nav.scrollLeft += aRect.left - navRect.left - pad;
    } else if (aRect.right > navRect.right - pad) {
      nav.scrollLeft += aRect.right - navRect.right + pad;
    }
  }, [currentPath]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const reposition = () => place();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (headerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header
      ref={headerRef}
      className="site-header border-b border-line/70 bg-base/92 backdrop-blur-md max-sm:relative sm:sticky sm:top-0"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 px-4 md:px-6 sm:flex sm:items-center sm:gap-3 sm:py-2">
        <div className="flex items-center justify-between gap-3 sm:contents">
          <Link
            href={localePath(locale, "/")}
            className="flex min-h-11 shrink-0 items-center gap-3 py-2 sm:py-0"
          >
            <SiteMark className="h-9 w-9" />
            <span className="font-display text-base font-bold uppercase tracking-wide text-foam sm:text-lg">
              {shortName}
            </span>
          </Link>
          <div className="shrink-0 sm:order-3">
            <LanguageSwitcher locale={locale} basePath={currentPath} label={languageLabel} />
          </div>
        </div>
        <nav
          ref={navRef}
          className="no-scrollbar col-span-full -mx-4 flex flex-nowrap items-center overflow-x-auto px-4 sm:mx-0 sm:flex-1 sm:justify-end-safe sm:px-0"
          aria-label={navLabel}
        >
          {PRIMARY_NAV.map((href) => {
            const active = currentPath === href;
            return (
              <Link
                key={href}
                href={localePath(locale, href)}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {labels[href] ?? href}
              </Link>
            );
          })}
          {MORE_NAV.length > 1 ? (
            <div className="nav-more">
              <button
                ref={triggerRef}
                type="button"
                className={`nav-link nav-more__trigger ${childActive || open ? "nav-link-active" : ""}`}
                aria-expanded={open}
                aria-controls="nav-more-menu"
                aria-haspopup="menu"
                onClick={() => setOpen((value) => !value)}
              >
                {moreLabel}
              </button>
            </div>
          ) : null}
        </nav>
        {/* The menu is a SIBLING of <nav>, not a child: that is what keeps the
            nav's horizontal scroller from clipping it. */}
        {MORE_NAV.length > 1 ? (
          <ul
            ref={menuRef}
            id="nav-more-menu"
            role="menu"
            className="nav-more__menu"
            hidden={!open}
            style={pos ? { top: `${pos.top}px`, left: `${pos.left}px` } : undefined}
          >
            {MORE_NAV.map((href) => {
              const active = currentPath === href;
              return (
                <li key={href} role="none">
                  <Link
                    role="menuitem"
                    href={localePath(locale, href)}
                    className={`nav-more__item ${active ? "nav-more__item-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setOpen(false)}
                  >
                    {labels[href] ?? href}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </header>
  );
}
