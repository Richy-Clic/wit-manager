import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import * as Sentry from "@sentry/react";

export default function SentryRouteTracker() {
  const location = useLocation();

  useEffect(() => {
    Sentry.setTag("route", location.pathname);
  }, [location.pathname]);

  return null;
}
