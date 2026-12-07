import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@features/billing/utils/money";
import { formatBytes } from "@features/files";
import dayjs from "@lib/dayjs";

// Number formats of the dashboard in the viewer's language
export function useFmt() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  return useMemo(() => {
    const nf = new Intl.NumberFormat(lang);
    const nf1 = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
    return {
      n: (v: number) => nf.format(v),
      pct: (v: number | null) => (v === null ? "—" : `${nf1.format(v)}%`),
      money: (v: string | number) => formatMoney(v, lang),
      // money without cents for axes: "1,2k ₼"
      moneyShort: (v: number) =>
        `${new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(v)} ₼`,
      compact: (v: number) =>
        new Intl.NumberFormat(lang, {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(v),
      minutes: (v: number | null) => {
        if (v === null) return "—";
        if (v < 60) return t("dashboard.units.minutes", { count: v });
        const h = Math.floor(v / 60);
        const m = v % 60;
        return m
          ? t("dashboard.units.hoursMinutes", { h, m })
          : t("dashboard.units.hours", { count: h });
      },
      days: (v: number | null) =>
        v === null ? "—" : t("dashboard.units.days", { count: v, value: nf1.format(v) }),
      bytes: (v: number) => formatBytes(v, lang),
      day: (ymd: string) => dayjs(ymd).format("D MMM"),
      dayLong: (ymd: string) => dayjs(ymd).format("dd, D MMMM YYYY"),
      month: (ym: string) => dayjs(`${ym}-01`).format("MMM"),
      monthLong: (ym: string) => dayjs(`${ym}-01`).format("MMMM YYYY"),
    };
  }, [lang, t]);
}

// Localized catalog names: { name, nameAz, nameRu }
export function useLocalName() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  return (n: { name: string; nameAz: string | null; nameRu: string | null }) =>
    lang.startsWith("az")
      ? (n.nameAz ?? n.name)
      : lang.startsWith("ru")
        ? (n.nameRu ?? n.name)
        : n.name;
}
