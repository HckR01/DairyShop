const LOCAL_API_URL = "http://localhost:5000";

function normalizeApiUrl(url: string): string {
  const normalized = url.trim().replace(/\/+$/, "");
  if (!normalized) return `${LOCAL_API_URL}/api`;
  const origin = normalized.replace(/(?:\/api)+$/i, "");
  return `${origin}/api`;
}

export function getApiUrl(): string {
  return normalizeApiUrl(
    process.env.NEXT_PUBLIC_API_URL || LOCAL_API_URL,
  );
}
