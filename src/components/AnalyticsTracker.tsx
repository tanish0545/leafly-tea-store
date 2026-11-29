import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackPageView } from "../lib/analytics";

/**
 * Listens to React Router navigation changes and dispatches GA4 page_view events.
 * The initial landing page view is automatically recorded by the Google tag config in index.html.
 * This tracker captures all subsequent client-side route transitions without duplicates.
 */
export default function AnalyticsTracker() {
  const location = useLocation();
  const isInitialMount = useRef(true);
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    const fullPath = location.pathname + location.search;

    // Skip the initial mount so the initial landing pageview is not double-counted
    if (isInitialMount.current) {
      isInitialMount.current = false;
      lastTrackedPathRef.current = fullPath;
      return;
    }

    if (lastTrackedPathRef.current === fullPath) {
      return;
    }

    lastTrackedPathRef.current = fullPath;

    // Allow 50ms for React Helmet to update document.title
    const timer = setTimeout(() => {
      trackPageView(fullPath, document.title);
    }, 50);

    return () => clearTimeout(timer);
  }, [location.pathname, location.search]);

  return null;
}
