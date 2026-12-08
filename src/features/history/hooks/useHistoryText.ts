import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatPeriod } from "@features/schedules/utils/timeOff";
import { formatDateTime } from "@lib/dayjs";
import type { HistoryEntry } from "../services/historyService";

// History rows in the reader's language. The backend stores a key + data
// params (names, role codes, field names); the sentence is built here from
// historyEvents.<key>. Rows written before keys existed keep the stored
// English summary.
export function useHistoryText() {
  const { t } = useTranslation();

  return useMemo(() => {
    const eventLabel = (eventType: string) =>
      t(`history.eventTypes.${eventType}`, { defaultValue: eventType });

    // 'users.read' → "View staff accounts"
    const permissionLabel = (code: unknown) =>
      t(`permissionCatalog.${String(code)}.label`, { defaultValue: String(code) });
    const list = (value: unknown, prefix = "") =>
      Array.isArray(value) ? value.map((code) => prefix + permissionLabel(code)) : [];

    const summary = (
      entry: Pick<HistoryEntry, "summary" | "summaryKey" | "summaryParams">,
    ) => {
      if (!entry.summaryKey) return entry.summary;
      const p = entry.summaryParams;
      return t(`historyEvents.${entry.summaryKey}`, {
        ...p,
        actor: typeof p.actor === "string" ? p.actor : t("history.system"),
        role:
          typeof p.role === "string"
            ? t(`roles.${p.role}`, { defaultValue: p.role })
            : "",
        fields: Array.isArray(p.fields)
          ? p.fields
              .map((field) =>
                t(`history.fields.${field}`, { defaultValue: String(field) }),
              )
              .join(", ")
          : "",
        // weekly schedule: ISO weekday numbers → "Mon, Wed"
        days: Array.isArray(p.days)
          ? p.days.map((day) => t(`weekdays.short.${String(day)}`)).join(", ")
          : "",
        // time off: type code → its name, dates → "15 Jul 2026 – 29 Jul 2026"
        type:
          typeof p.type === "string"
            ? t(`timeOff.types.${p.type}`, { defaultValue: p.type })
            : "",
        period:
          typeof p.start === "string" && typeof p.end === "string"
            ? formatPeriod(p.start, p.end)
            : "",
        // appointments: the visit time in clinic time
        startsAt: typeof p.startsAt === "string" ? formatDateTime(p.startsAt) : "",
        previousStartsAt:
          typeof p.previousStartsAt === "string"
            ? formatDateTime(p.previousStartsAt)
            : "",
        // permission changes: "+View patients, −Book appointments"
        changes: [...list(p.added, "+"), ...list(p.removed, "−")].join(", "),
        // exports: the table's name in the reader's language
        resource:
          typeof p.resource === "string"
            ? t(`exports.resources.${p.resource}`, { defaultValue: p.resource })
            : "",
        // a key this build doesn't know yet → the stored sentence
        defaultValue: entry.summary,
      });
    };

    return { eventLabel, summary, permissionLabel };
  }, [t]);
}
