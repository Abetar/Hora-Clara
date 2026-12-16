import type { NextConfig } from "next";
const config: NextConfig = {
 poweredByHeader: false,
 logging: { serverFunctions: false },
 experimental: { serverActions: { bodySizeLimit: "24mb" } },
 async headers() { return [{ source: "/(.*)", headers: [
  { key: "X-Content-Type-Options", value: "nosniff" },
  ...(process.env.NODE_ENV === "production" ? [{key:"Strict-Transport-Security",value:"max-age=31536000"}] : []),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
 ] }]; }
};
export default config;
