/** @type {import('next').NextConfig} */
const nextConfig = {
  // Vercelの実行環境はESMのrequireに対応しておらず、react-syntax-highlighter（内部でrefractorをrequireする）の
  // 読み込みに失敗して記事ページを再生成できない。依存パッケージもバンドルに含めて避ける
  bundlePagesRouterDependencies: true,
  // public/blogImagesにファイルがあればそちらが優先され、ない画像だけAPIに渡る
  rewrites: async () => [
    { source: '/blogImages/:name', destination: '/api/blogImages/:name' },
  ],
}

export default nextConfig
