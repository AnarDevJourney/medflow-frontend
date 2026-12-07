import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { HelpContent } from "../topics";

// Each language is its own chunk, fetched the first time the panel opens
const LOADERS: Record<string, () => Promise<{ default: HelpContent }>> = {
  az: () => import("../content/az"),
  en: () => import("../content/en"),
  ru: () => import("../content/ru"),
};

export function useHelpContent() {
  const { i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage ?? i18n.language).slice(0, 2);
  const load = LOADERS[lang] ?? LOADERS.en;
  return useQuery({
    queryKey: ["help-content", lang in LOADERS ? lang : "en"],
    queryFn: async () => (await load()).default,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
