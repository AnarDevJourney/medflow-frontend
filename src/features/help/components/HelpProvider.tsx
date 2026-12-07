import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { useCan } from "@features/permissions/hooks/usePermissions";
import {
  HelpContext,
  type HelpApi,
  type HelpTarget,
  type HelpView,
} from "../HelpContext";
import { HELP_TOPICS, type HelpTopicId, type HelpTourId } from "../topics";

const OPEN_KEY = "medflow-help-open";

const readOpen = () => {
  try {
    return sessionStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
};

// State of the help panel, mounted once in AppLayout. The panel follows the
// page: on another page it shows that page's topic again, unless the user
// picks something else there. F1 opens / closes it (and never the browser's
// own help).
export function HelpProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const can = useCan();
  const [open, setOpen] = useState(readOpen);
  // A view the user chose, valid only on the page where it was chosen
  const [chosen, setChosen] = useState<{ view: HelpView; path: string } | null>(null);

  const visibleTopics = useMemo<HelpTopicId[]>(
    () => HELP_TOPICS.filter((t) => can(t.permission)).map((t) => t.id),
    [can],
  );

  const pageTopic = useMemo(
    () =>
      HELP_TOPICS.find(
        (t) =>
          visibleTopics.includes(t.id) &&
          t.routes.some((path) => matchPath({ path, end: true }, pathname)),
      )?.id,
    [pathname, visibleTopics],
  );

  const view = useMemo<HelpView>(
    () =>
      chosen && chosen.path === pathname
        ? chosen.view
        : pageTopic
          ? { kind: "topic", topic: pageTopic, nonce: 0 }
          : { kind: "home" },
    [chosen, pathname, pageTopic],
  );

  useEffect(() => {
    try {
      if (open) sessionStorage.setItem(OPEN_KEY, "1");
      else sessionStorage.removeItem(OPEN_KEY);
    } catch {
      // private mode: the panel just starts closed next time
    }
  }, [open]);

  const openHelp = useCallback(
    (target?: HelpTarget) => {
      setOpen(true);
      if (target) {
        setChosen({
          view: { kind: "topic", ...target, nonce: Date.now() },
          path: pathname,
        });
      }
    },
    [pathname],
  );
  const showHome = useCallback(
    () => setChosen({ view: { kind: "home" }, path: pathname }),
    [pathname],
  );
  const closeHelp = useCallback(() => setOpen(false), []);

  // Tour: a page-level overlay; on a narrow screen the panel (drawn over
  // the page there) closes first so the tour can point at the page
  const [tour, setTour] = useState<HelpTourId | null>(null);
  const startTour = useCallback((id: HelpTourId) => {
    if (window.matchMedia("(max-width: 1199px)").matches) setOpen(false);
    setTour(id);
  }, []);
  const endTour = useCallback(() => setTour(null), []);
  // A tour belongs to its page
  const [tourPath, setTourPath] = useState(pathname);
  if (tourPath !== pathname) {
    setTourPath(pathname);
    if (tour) setTour(null);
  }
  const toggleHelp = useCallback(() => setOpen((value) => !value), []);

  // F1 — a window listener of its own so the browser's help never opens.
  // Works inside dialogs too: the panel is drawn above them (CSS).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "F1") return;
      event.preventDefault();
      if (event.repeat) return;
      setOpen((value) => !value);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const api = useMemo<HelpApi>(
    () => ({
      open,
      view,
      pageTopic,
      visibleTopics,
      openHelp,
      showHome,
      toggleHelp,
      closeHelp,
      tour,
      startTour,
      endTour,
    }),
    [
      open,
      view,
      pageTopic,
      visibleTopics,
      openHelp,
      showHome,
      toggleHelp,
      closeHelp,
      tour,
      startTour,
      endTour,
    ],
  );

  return <HelpContext.Provider value={api}>{children}</HelpContext.Provider>;
}
