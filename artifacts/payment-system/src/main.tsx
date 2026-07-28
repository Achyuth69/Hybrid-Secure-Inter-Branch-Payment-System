import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setBaseUrl } from "@workspace/api-client-react";

// When VITE_API_URL is set (split deploy: Vercel frontend + Render backend),
// all API calls are prefixed with that URL.
// When not set (full-stack Docker deploy), requests stay relative (nginx proxies them).
const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
if (apiUrl) {
  setBaseUrl(apiUrl);
}

createRoot(document.getElementById("root")!).render(<App />);
