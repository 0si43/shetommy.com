/** @type {import('next').NextConfig} */
const nextConfig = {
  // public/blogImagesにファイルがあればそちらが優先され、ない画像だけAPIに渡る
  rewrites: async () => [
    { source: '/blogImages/:name', destination: '/api/blogImages/:name' },
  ],
}

export default nextConfig
