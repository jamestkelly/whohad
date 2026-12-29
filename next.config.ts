import type { NextConfig } from "next";

const config: NextConfig = {
  async headers() {
    return ["/account", "/bills", "/split", "/claim"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  async rewrites() {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!project || process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1") return [];

    // Keep the OAuth callback and Firebase iframe in the same browser storage partition.
    return ["handler", "iframe", "handler.js", "iframe.js", "experiments.js"].map((file) => ({
      source: `/__/auth/${file}`,
      destination: `https://${project}.firebaseapp.com/__/auth/${file}`,
    }));
  },
};

export default config;
