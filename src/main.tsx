import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@lib/dayjs";
import "@lib/i18n";
import "@styles/global.css";
import { pruneDrafts } from "@lib/drafts/draftStore";

pruneDrafts(); // expired form drafts

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
