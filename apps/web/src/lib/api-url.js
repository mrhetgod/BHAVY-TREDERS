const fallbackApiBaseUrl = "/api/v1";

function getApiBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  return (configuredUrl || fallbackApiBaseUrl).replace(/\/$/, "");
}

function apiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

export {
  apiUrl,
  getApiBaseUrl
};
