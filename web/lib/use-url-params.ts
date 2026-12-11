"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Params } from "./engine";
import { paramsFromSearch, searchFromParams } from "./url-state";

/**
 * Page state that lives in the query string. Updates apply instantly to local state and are written to the URL
 * after a short debounce, so every view is a shareable link. Only non-default values are written.
 * Pages using this hook must be wrapped in <Suspense> (required by static export).
 */
export function useUrlParams(defaults: Params) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [params, setParams] = React.useState<Params>(() => paramsFromSearch(searchParams, defaults));
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const update = React.useCallback((patch: Params) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "") delete next[k];
      clearTimeout(timer.current);
      timer.current = setTimeout(() => router.replace(`${pathname}${searchFromParams(next, defaults)}`, { scroll: false }), 250);
      return next;
    });
  }, [router, pathname, defaults]);

  const reset = React.useCallback(() => {
    clearTimeout(timer.current);
    setParams({ ...defaults });
    router.replace(pathname, { scroll: false });
  }, [router, pathname, defaults]);

  return { params, update, reset };
}
