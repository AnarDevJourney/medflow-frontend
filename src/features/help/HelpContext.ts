import { createContext, useContext } from "react";
import type { HelpSectionId, HelpTopicId, HelpTourId } from "./topics";

export interface HelpTarget {
  topic: HelpTopicId;
  section?: HelpSectionId;
}

// What the panel shows: the topic list, or one topic (scrolled to a section)
export type HelpView =
  | { kind: "home" }
  | { kind: "topic"; topic: HelpTopicId; section?: HelpSectionId; nonce: number };

export interface HelpApi {
  open: boolean;
  view: HelpView;
  pageTopic: HelpTopicId | undefined; // the topic of the current page
  visibleTopics: HelpTopicId[]; // allowed for the user's permissions
  // No target = the current page's topic
  openHelp: (target?: HelpTarget) => void;
  showHome: () => void;
  toggleHelp: () => void;
  closeHelp: () => void;
  // Guided tour of the current page (phase 3)
  tour: HelpTourId | null;
  startTour: (id: HelpTourId) => void;
  endTour: () => void;
}

export const HelpContext = createContext<HelpApi>({
  open: false,
  view: { kind: "home" },
  pageTopic: undefined,
  visibleTopics: [],
  openHelp: () => {},
  showHome: () => {},
  toggleHelp: () => {},
  closeHelp: () => {},
  tour: null,
  startTour: () => {},
  endTour: () => {},
});

// Open the help panel from anywhere: useHelp().openHelp({ topic, section })
export const useHelp = () => useContext(HelpContext);
