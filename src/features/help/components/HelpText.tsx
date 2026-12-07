import { Fragment, type ReactNode } from "react";
import { ShortcutKeys } from "@features/shortcuts";
import { matchRanges } from "../utils/search";

const TOKEN = /(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g;

// A help text with its inline markup: **Button label** → bold (as on the
// screen), [[mod+k]] → keycaps.
export function HelpText({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("[[") && part.endsWith("]]")) {
          return <ShortcutKeys key={i} combo={part.slice(2, -2)} />;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

// Plain text with the query's words marked (search results)
export function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, query);
  if (ranges.length === 0) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([start, end], i) => {
    if (start > at) out.push(text.slice(at, start));
    out.push(<mark key={i}>{text.slice(start, end)}</mark>);
    at = end;
  });
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}
