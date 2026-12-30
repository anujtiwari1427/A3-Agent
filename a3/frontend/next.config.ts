import type { NextConfig } from "next";

const backend = process.env.BACKEND_API_URL?.replace(/\/$/, "");
const embedded = process.env.VERCEL === "1" && !backend;
const config: NextConfig = {
  env: { NEXT_PUBLIC_A3_ENGINE: embedded ? "embedded" : "external" },
  poweredByHeader:false,
  async headers(){
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"},
    ]}];
  },
  async rewrites() {
    return embedded ? [] : [{
      source: "/api/v1/:path*",
      destination: `${backend || "http://127.0.0.1:8000"}/api/v1/:path*`,
    }];
  },
};
export default config;
