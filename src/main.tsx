import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { isolateHomePreviewScripts } from "./lib/homePreviewTraffic";
isolateHomePreviewScripts();
import { initAccountSync } from "./lib/accountSync";
initAccountSync();
import { initNumberInputUx } from "./lib/numberInputUx";
initNumberInputUx();

const root = document.getElementById("root");
if (root) createRoot(root).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
