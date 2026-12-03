import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  async redirects() {
    return [
      {
        source: "/veni-bible/:path*",
        destination: "/venibible/:path*",
        permanent: true,
      },
      // The old Bible Tracker and Revelation study now live in Veni.
      { source: "/dashboard/:path*", destination: "/bible", permanent: true },
      { source: "/bible-tracker", destination: "/bible", permanent: true },
      {
        source: "/Revelation/:path*",
        destination: "/bible/plans/revelation-study",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
