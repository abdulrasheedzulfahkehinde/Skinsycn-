import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const tawkPropertyId = import.meta.env.VITE_TAWK_PROPERTY_ID;
const tawkWidgetKey = import.meta.env.VITE_TAWK_WIDGET_KEY;

if (tawkPropertyId && tawkWidgetKey) {
  const tawkScript = document.createElement("script");
  tawkScript.async = true;
  tawkScript.src = `https://embed.tawk.to/${tawkPropertyId}/${tawkWidgetKey}`;
  tawkScript.charset = "UTF-8";
  tawkScript.setAttribute("crossorigin", "*");
  document.head.appendChild(tawkScript);
}

createRoot(document.getElementById("root")!).render(<App />);
