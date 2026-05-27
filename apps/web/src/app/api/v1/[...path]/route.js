const internalApiBaseUrl =
  process.env.API_INTERNAL_URL?.replace(/\/$/, "") ?? "http://localhost:4000/api/v1";
const requestHopHeaders = new Set(["host", "connection", "content-length", "accept-encoding", "expect"]);
const responseHopHeaders = new Set(["transfer-encoding", "content-encoding", "content-length"]);

export const dynamic = "force-dynamic";

async function proxyRequest(request, context) {
  const params = await context.params;
  const path = params.path ?? [];
  const requestUrl = new URL(request.url);
  const targetUrl = new URL(`${internalApiBaseUrl}/${path.map(encodeURIComponent).join("/")}`);
  targetUrl.search = requestUrl.search;

  const headers = new Headers(request.headers);
  requestHopHeaders.forEach((header) => {
    headers.delete(header);
  });

  const init = {
    method: request.method,
    headers,
    cache: "no-store",
    redirect: "manual"
  };

  let requestBody = null;
  if (!["GET", "HEAD"].includes(request.method)) {
    requestBody = await request.arrayBuffer();
    init.body = requestBody;
  }

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(targetUrl, init);
  } catch {
    return Response.json(
      { message: "The service is temporarily unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  const responseHeaders = copyResponseHeaders(upstreamResponse.headers);

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders
  });
}

function copyResponseHeaders(upstreamHeaders) {
  const responseHeaders = new Headers();

  upstreamHeaders.forEach((value, key) => {
    const normalizedKey = key.toLowerCase();
    if (responseHopHeaders.has(normalizedKey) || normalizedKey === "set-cookie") {
      return;
    }

    responseHeaders.set(key, value);
  });

  const setCookies =
    typeof upstreamHeaders.getSetCookie === "function"
      ? upstreamHeaders.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    setCookies.forEach((cookie) => responseHeaders.append("set-cookie", cookie));
    return responseHeaders;
  }

  const singleSetCookie = upstreamHeaders.get("set-cookie");
  if (singleSetCookie) {
    responseHeaders.append("set-cookie", singleSetCookie);
  }

  return responseHeaders;
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
