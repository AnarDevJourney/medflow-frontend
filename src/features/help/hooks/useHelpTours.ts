import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { HelpTours } from "../topics";

// Tour texts, one small chunk per language, loaded when a tour starts
const LOADERS: Record<string, () => Promise<{ default: HelpTours }>> = {
  az: () => import("../tours/az"),
  en: () => import("../tours/en"),
  ru: () => import("../tours/ru"),
};

export function useHelpTours(enabled: boolean) {
  const { i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage ?? i18n.language).slice(0, 2);
  const key = lang in LOADERS ? lang : "en";
  return useQuery({
    queryKey: ["help-tours", key],
    queryFn: async () => (await LOADERS[key]()).default,
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
