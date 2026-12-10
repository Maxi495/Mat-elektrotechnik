import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Eigene App im Repo der MAT-Seite: nur diesen Ordner als Wurzel nehmen.
  turbopack: { root: __dirname },
};

export default nextConfig;
