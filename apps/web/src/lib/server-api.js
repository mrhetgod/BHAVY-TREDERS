const fallbackInternalApiBaseUrl = "http://localhost:4000/api/v1";

function getServerApiBaseUrl() {
  return (
    process.env.API_INTERNAL_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    fallbackInternalApiBaseUrl
  ).replace(/\/$/, "");
}

async function fetchPublicJson(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  try {
    const response = await fetch(`${getServerApiBaseUrl()}${normalizedPath}`, {
      cache: "no-store"
    });

    if (response.status === 404) {
      return { available: true, data: null, status: response.status };
    }

    if (!response.ok) {
      return { available: false, data: null, status: response.status };
    }

    return {
      available: true,
      data: await response.json(),
      status: response.status
    };
  } catch {
    return { available: false, data: null, status: 0 };
  }
}

export {
  fetchPublicJson,
  getServerApiBaseUrl
};
