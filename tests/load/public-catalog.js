import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 20,
  duration: "1m",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
  },
};

const baseUrl = __ENV.K6_BASE_URL ?? "http://localhost:4000/api/v1";

export default function () {
  const overview = http.get(`${baseUrl}/public/overview`);
  check(overview, {
    "overview is healthy": (response) => response.status === 200,
  });

  const products = http.get(
    `${baseUrl}/public/products?brand=godrej-aer&tag=air%20care`,
  );
  check(products, {
    "products respond": (response) => response.status === 200,
  });

  sleep(1);
}
