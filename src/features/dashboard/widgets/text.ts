import type { TFunction } from "i18next";

// "appointments.heatmap" → dashboard.widgets.appointments.heatmap.{title,desc}
export const widgetText = (t: TFunction, id: string) => ({
  title: t(`dashboard.widgets.${id}.title`),
  desc: t(`dashboard.widgets.${id}.desc`),
});
