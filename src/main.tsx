import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { selawikFontFaces } from "./assets/fonts";

/* Inject the Selawik faces (inlined as data URIs) before first paint. */
const style = document.createElement("style");
style.textContent = selawikFontFaces;
document.head.appendChild(style);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
