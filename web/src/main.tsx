import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { initLocale } from "./i18n";
import { getState, saveLocale } from "./store";
import "./styles.css";
import "./theme-gba.css";

const locale = initLocale(getState().settings.locale);
saveLocale(locale);
createRoot(document.getElementById("root")!).render(<App />);
