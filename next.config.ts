import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

/**
 * Padroes remotos para next/image: liberamos o host do Supabase Storage
 * (derivado de NEXT_PUBLIC_SUPABASE_URL) restrito ao caminho publico do bucket,
 * mais um curinga para projetos Supabase em producao.
 */
function buildRemotePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    {
      protocol: "https",
      hostname: "*.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
  ];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (url) {
    try {
      const parsed = new URL(url);
      patterns.push({
        protocol: parsed.protocol.replace(":", "") as "http" | "https",
        hostname: parsed.hostname,
        port: parsed.port || undefined,
        pathname: "/storage/v1/object/public/**",
      });
    } catch {
      // URL malformada: mantem apenas o curinga acima.
    }
  }

  return patterns;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: buildRemotePatterns(),
  },
};

export default nextConfig;
