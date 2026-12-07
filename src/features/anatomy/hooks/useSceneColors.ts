import { useMemo, useSyncExternalStore } from "react";
import { useTheme } from "@lib/theme/useTheme";
import { FINDING_COLOR_VAR, FINDING_TYPES, type FindingType } from "../model/regions";

export interface SceneColors {
  skin: string;
  skinMarked: string;
  primary: string;
  stage: string;
  card: string;
  finding: Record<FindingType, string>;
  dark: boolean;
}

// The theme writes its tokens on <html> after rendering (in an effect), so
// watch <html> itself: any change of its attributes = maybe new colors
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true });
  return () => observer.disconnect();
};
const htmlState = () => {
  const el = document.documentElement;
  return `${el.className}|${el.getAttribute("style") ?? ""}|${el.getAttribute("data-theme") ?? ""}`;
};

// three.js needs real colors, not var(--x): read the tokens the theme put
// on <html>, again whenever the theme or the accent changes
export function useSceneColors(): SceneColors {
  const { resolvedTheme } = useTheme();
  const html = useSyncExternalStore(subscribe, htmlState);
  return useMemo(() => {
    void html;
    const css = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) =>
      css.getPropertyValue(name).trim() || fallback;
    return {
      skin: read("--body-skin", "#cfdcde"),
      skinMarked: read("--body-skin-marked", "#b9d3d0"),
      primary: read("--color-primary", "#0f766e"),
      stage: read("--body-stage", "#eaf1f1"),
      card: read("--color-card", "#ffffff"),
      finding: Object.fromEntries(
        FINDING_TYPES.map((t) => [t, read(FINDING_COLOR_VAR[t], "#dc2626")]),
      ) as Record<FindingType, string>,
      dark: resolvedTheme === "dark",
    };
  }, [resolvedTheme, html]);
}
