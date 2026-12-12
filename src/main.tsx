import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

async function start() {
  // Sample data instead of the API. Development only; never in a production build.
  if (import.meta.env.DEV && import.meta.env.VITE_DEMO === "true") {
    const { installDemoApi } = await import("./demo/adapter");
    installDemoApi();
  }
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

start();
