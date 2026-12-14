// Vercel supplies this header. Never read or log IP headers.
// Automatic tracking has no verified legal basis for this configuration.
export function policy(country) {
  return { eligible: country === "CA" || country === "US", automatic: false };
}
export default function handler(request, response) {
  const result =
    process.env.VERCEL_ENV === "production" &&
    request.headers.host === "www.isaac-fung.com"
      ? policy(request.headers["x-vercel-ip-country"])
      : policy(undefined);
  response.setHeader("Cache-Control", "private, no-store");
  response.setHeader("Vercel-CDN-Cache-Control", "no-store");
  response.setHeader("Content-Type", "application/json");
  response.status(200).json(result);
}
