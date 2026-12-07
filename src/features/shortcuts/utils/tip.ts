// The one-time "use the keyboard" tip: shown until the user dismisses it or
// opens the palette / the shortcuts window on their own.
const KEY = "medflow-shortcuts-tip-seen";

export const isTipSeen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};

export const markTipSeen = () => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // private mode: the tip just shows again next time
  }
  window.dispatchEvent(new Event(KEY));
};

export const TIP_EVENT = KEY;
