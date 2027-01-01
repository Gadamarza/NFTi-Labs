/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  trailingSlash: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
      },
      {
        source: "/css/:path*",
        headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }]
      },
      {
        source: "/js/:path*",
        headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }]
      },
      {
        source: "/",
        headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }]
      },
      {
        source: "/:path*/",
        headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }]
      },
      {
        source: "/:path*.html",
        headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }]
      }
    ];
  },
  async rewrites() {
    return [
      { source: "/", destination: "/index.html" },
      { source: "/:path+/", destination: "/:path+/index.html" }
    ];
  }
};

export default nextConfig;
