import type { ComponentType, ReactNode } from "react";
import type { Permission } from "@models/permissions";
import type { DashboardPeriod, Range, WidgetSize } from "../services/dashboardService";

export type WidgetModule =
  | "general"
  | "appointments"
  | "patients"
  | "clinical"
  | "lab"
  | "billing"
  | "staff"
  | "files"
  | "activity";

// What a chart is, shown in the widget gallery
export type ChartKind =
  | "kpi"
  | "area"
  | "line"
  | "bar"
  | "stacked"
  | "donut"
  | "gauge"
  | "heatmap"
  | "calendar"
  | "funnel"
  | "treemap"
  | "radar"
  | "pyramid"
  | "ranking"
  | "list"
  | "histogram";

export interface WidgetProps {
  range: Range;
  period: DashboardPeriod;
  size: WidgetSize;
}

export interface WidgetDef {
  id: string; // "module.name" — stored in the user's layout, never rename
  module: WidgetModule;
  icon: ReactNode;
  kind: ChartKind;
  // any of these (none = everyone)
  permission?: Permission | Permission[];
  sizes: WidgetSize[];
  defaultSize: WidgetSize;
  defaultHidden?: boolean;
  // follows the dashboard period (otherwise it shows "now")
  usesPeriod: boolean;
  link?: string; // "open the module" arrow in the header
  Component: ComponentType<WidgetProps>;
}

export interface PlacedWidget {
  def: WidgetDef;
  size: WidgetSize;
  hidden: boolean;
}
