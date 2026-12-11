/** @type {import('next').NextConfig} */
module.exports = {
  // libSQL ships native bindings; keep it out of the server bundle
  experimental: { serverComponentsExternalPackages: ["@libsql/client", "libsql"] },
};
