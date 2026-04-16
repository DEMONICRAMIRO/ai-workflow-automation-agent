/**
 * Frontend configuration.
 *
 * All API base URLs are defined here — never hardcode URLs in components.
 */

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";
