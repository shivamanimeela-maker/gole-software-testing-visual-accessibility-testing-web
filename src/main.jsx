import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./App.css";

const params = new URLSearchParams(window.location.search);
const buildMode = params.get("build") === "pua" ? "pua" : "ligature";

// Load ONLY one font build stylesheet per page load as required by Gole documentation.
async function mount() {
  if (buildMode === "pua") {
    await import("@gole-number-system/react-gole/styles-pua.css");
  } else {
    await import("@gole-number-system/react-gole/styles.css");
  }

  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App buildMode={buildMode} />
    </React.StrictMode>
  );
}

mount();
