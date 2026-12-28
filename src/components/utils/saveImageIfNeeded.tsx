import { createHash } from 'crypto'
import fs from 'fs'
import sizeOf from 'image-size'
import type { ExtendNotionBlock } from '../Notion'

const imagesPath = 'public/blogImages'

export type ImageInfo = { width: number; height: number; src: string }
export type ImageSizeMap = Record<string, ImageInfo>

/// Notion内の画像は一時ファイル扱いなので、サイト側のURL（/blogImages/...）で配信できるようにする
/// ビルド中はpublic/blogImagesに保存する。デプロイ後はファイルを書き込めないので保存せず、
/// ファイルがない画像は /api/blogImages/[name] がNotionから取得して返す（next.config.mjsのrewrites）
const saveImageIfNeeded = async (blocks: ExtendNotionBlock[]): Promise<ImageSizeMap> => {
  const imageSizeMap: ImageSizeMap = {}

  await Promise.all(
    blocks.map(async (block) => {
      if (block.type === 'image' && block.image.type === 'file') {
        imageSizeMap[block.id] = await getImageInfo(block.id, block.image.file.url)
      }
      Object.assign(imageSizeMap, await saveImageIfNeeded(block.children ?? []))
    })
  )

  return imageSizeMap
}

const getImageInfo = async (blockId: string, url: string): Promise<ImageInfo> => {
  const response = await fetch(url)
  if (!response.ok) {
    // ここで失敗させると、再生成時は前回のページがそのまま残る
    throw new Error(`Failed to fetch image ${blockId}: ${response.status}`)
  }

  const image = Buffer.from(await response.arrayBuffer())
  const extension = (response.headers.get('content-type') ?? 'image/png').replace('image/', '')
  const fileName = `${blockId}-${getImageVersion(url)}.${extension}`

  if (process.env.NEXT_PHASE === 'phase-production-build') {
    fs.mkdirSync(imagesPath, { recursive: true })
    fs.writeFileSync(`${imagesPath}/${fileName}`, image)
  }

  return { ...getDimensions(image), src: `/blogImages/${fileName}` }
}

/// 画像が差し替えられたらURLも変わるように、ファイルごとに決まる値を返す
/// クエリは署名で毎回変わるので含めない
export const getImageVersion = (url: string) =>
  createHash('sha256').update(new URL(url).pathname).digest('hex').slice(0, 12)

const getDimensions = (image: Uint8Array) => {
  try {
    const { width, height } = sizeOf(image)
    if (width && height) {
      return { width, height }
    }
  } catch (error) {
    console.error('Error reading image size:', error)
  }
  return { width: 480, height: 360 }
}

export default saveImageIfNeeded
