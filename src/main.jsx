import "./instrument.js";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App.jsx";

import { ThemeContextProvider } from "./context/ThemeContext.jsx";
import AppErrorFallback from "./components/AppErrorFallback.jsx";

import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <ThemeContextProvider>
    <Sentry.ErrorBoundary
      fallback={({ resetError }) => (
        <AppErrorFallback resetError={resetError} />
      )}
    >
      <App />
    </Sentry.ErrorBoundary>
  </ThemeContextProvider>
);
