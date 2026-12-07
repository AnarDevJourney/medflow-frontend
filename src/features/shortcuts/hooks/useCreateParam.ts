import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

// ?new=1 (sent by the command palette's "Register patient" etc.): open the
// page's create dialog once, then drop the parameter so a refresh or the
// back button does not reopen it.
export function useCreateParam(open: () => void, enabled = true) {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("new") === "1";
  useEffect(() => {
    if (!wanted) return;
    if (enabled) open();
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("new");
        return next;
      },
      { replace: true },
    );
    // `open` is a fresh closure every render; only the parameter matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, enabled, setParams]);
}
