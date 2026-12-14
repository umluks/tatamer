"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Sincroniza uma aba ativa com o parâmetro de query da URL (?tab=...)
 * para que atualizar a página (F5) mantenha o usuário na mesma seção.
 */
export function usePersistedTab<T extends string>(
  defaultTab: T,
  validTabs: readonly T[],
  paramName = "tab"
): [T, (nextTab: T) => void] {
  const [tab, setTabState] = useState<T>(defaultTab);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get(paramName) as T | null;
    if (urlTab && validTabs.includes(urlTab)) {
      setTabState(urlTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTab = useCallback(
    (nextTab: T) => {
      setTabState(nextTab);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (nextTab === defaultTab) {
          url.searchParams.delete(paramName);
        } else {
          url.searchParams.set(paramName, nextTab);
        }
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
    },
    [defaultTab, paramName]
  );

  return [tab, setTab];
}
