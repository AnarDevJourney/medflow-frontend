import type { BodyPlace, BodyPoint, FindingSeverity, FindingType } from "../model/regions";

export type BodyView = "front" | "back";

// A mark to draw (3D or 2D). point = where on the model; without one it
// sits in the middle of its region.
export interface BodyPin {
  id: string;
  place: BodyPlace;
  point: BodyPoint | null;
  type: FindingType;
  severity: FindingSeverity;
  selected: boolean;
}
