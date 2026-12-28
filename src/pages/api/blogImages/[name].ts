import type { NextApiRequest, NextApiResponse } from 'next'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import type { ReadableStream } from 'stream/web'
import { getImageUrl } from '../../../components/Notion'
import { getImageVersion } from '../../../components/utils/saveImageIfNeeded'

// 大きな画像もストリーミングで返すので、レスポンスサイズの警告を無効にする
// Notionのレート制限で再試行を待つことがあるので、既定の10秒より長くする
export const config = { api: { responseLimit: false }, maxDuration: 60 }

/// デプロイ後に追加された記事画像をNotionから取得して返す
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const [, blockId, version] =
    String(req.query.name).match(/^([0-9a-f-]{36})-([0-9a-f]{12})\.[\w.+-]+$/) ?? []
  const url = blockId && (await getImageUrl(blockId))
  if (!url) {
    return res.status(404).end()
  }

  const image = await fetch(url)
  if (!image.ok || !image.body) {
    return res.status(502).end()
  }

  res.setHeader('Content-Type', image.headers.get('content-type') ?? 'image/png')
  // 差し替え前のURLには今の画像を返すが、キャッシュはさせない
  res.setHeader(
    'Cache-Control',
    version === getImageVersion(url) ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'no-store'
  )
  await pipeline(Readable.fromWeb(image.body as ReadableStream), res)
}
