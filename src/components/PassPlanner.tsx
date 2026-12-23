"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatCount, getPassesForSale, type GamePass } from "@/lib/data";

const STORAGE_KEY = "buildanai.passPlanner.v1";

type Labels = Record<string, string>;

function storageGet(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Pass budget planner. Runs entirely in the browser: it reads the official
 * pass rows bundled at build time and stores the selection in localStorage.
 * No request leaves the page.
 */
export function PassPlanner({ labels }: { labels: Labels }) {
  const passes = useMemo(() => getPassesForSale(), []);
  const [selected, setSelected] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const liveRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const saved = storageGet();
    const valid = saved.filter((name) => passes.some((p) => p.name === name));
    setSelected(valid);
    setReady(true);
  }, [passes]);

  const persist = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode or full storage: the planner still works this session */
    }
  }, []);

  const toggle = (name: string) => {
    setSelected((prev) => {
      const next = prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name];
      persist(next);
      return next;
    });
  };

  const reset = () => {
    setSelected([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const chosen: GamePass[] = passes.filter((p) => selected.includes(p.name));
  const total = chosen.reduce((sum, p) => sum + (p.price_robux ?? 0), 0);
  const currency = labels.currency ?? "R$";

  return (
    <div className="pass-planner" data-tool="pass-planner">
      <p className="pass-planner__note">{labels.fanMade}</p>
      <fieldset className="pass-planner__fieldset">
        <legend className="pass-planner__legend">{labels.legend}</legend>
        <ul className="pass-planner__list">
          {passes.map((pass) => {
            const checked = selected.includes(pass.name);
            const inputId = `planner-${pass.id}`;
            return (
              <li key={pass.id} className="pass-planner__item">
                <label htmlFor={inputId} className="pass-planner__label">
                  <input
                    id={inputId}
                    type="checkbox"
                    className="pass-planner__checkbox"
                    checked={checked}
                    onChange={() => toggle(pass.name)}
                  />
                  <span className="pass-planner__body">
                    <span className="pass-planner__name">
                      {pass.name}
                      <span className="pass-planner__price">
                        {formatCount(pass.price_robux ?? 0)} {currency}
                      </span>
                    </span>
                    <span className="pass-planner__desc">
                      {pass.displayDescription.startsWith("#")
                        ? labels.descriptionHidden
                        : pass.displayDescription}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <p className="pass-planner__hint">{labels.note}</p>

      <div className="pass-planner__result" aria-live="polite">
        <p className="pass-planner__total" data-planner-total>
          <span>{labels.totalLabel}</span>{" "}
          <strong>
            {chosen.length
              ? `${formatCount(total)} ${currency}`
              : labels.totalEmpty}
          </strong>
        </p>
        {chosen.length ? (
          <p className="pass-planner__count" ref={liveRef}>
            {labels.countLabel.replace("{count}", String(chosen.length))}
          </p>
        ) : null}
        {chosen.length ? (
          <ul className="pass-planner__chosen">
            {chosen.map((pass) => (
              <li key={pass.id}>
                <strong>{pass.name}</strong>: {pass.displayDescription}
              </li>
            ))}
          </ul>
        ) : (
          <p className="pass-planner__empty">{labels.empty}</p>
        )}
        <div className="pass-planner__actions">
          <button
            type="button"
            className="pass-planner__reset"
            onClick={reset}
            disabled={!ready || chosen.length === 0}
          >
            {labels.reset}
          </button>
        </div>
      </div>
      <p className="pass-planner__hint">{labels.localNote}</p>
    </div>
  );
}
