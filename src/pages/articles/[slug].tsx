import Header from '../../components/Header'
import {
  getDatabase,
  sanitizeForUrl,
  getPageTitle,
  getBlocks,
  isPublishDate,
  getPageDate,
  type NotionPage,
  ExtendNotionBlock
} from '../../components/Notion'
import { renderBlock } from '../../components/utils/renderNotionBlock'
import getOgpData from '../../components/utils/getOgpData'
import saveImageIfNeeded from '../../components/utils/saveImageIfNeeded'
import { getTweetId } from '../../components/TweetEmbed'
import { databaseId } from './index'
import styles from '../../styles/articles/post.module.css'
import Footer from '../../components/Footer'

import { Fragment, useState } from 'react'
import { InferGetStaticPropsType, GetStaticPropsContext } from 'next'

const isAmazonUrl = (url: string): boolean =>
  url.includes('amazon.co.jp') || url.includes('amzn.to')
import { ParsedUrlQuery } from 'querystring'
import Lightbox from '../../components/Lightbox'

export default function Post({ title, blocks, tableOfContentsBlocks, publishDate, imageSizeMap }: Props) {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  return (
    <div>
      <Header titlePre={title} />
      <article className={styles.container}>
        <h1 className={styles.name}>{title}</h1>
        <time className={styles.date} dateTime={publishDate}>
          {new Date(publishDate).toLocaleDateString()}
        </time>
        <section>
          {blocks.map((block) => (
            <Fragment key={block.id}>{renderBlock({ block: block, tableOfContents: tableOfContentsBlocks, imageSizeMap: imageSizeMap, onImageClick: (src, alt) => setLightbox({ src, alt }) })}</Fragment>
          ))}
        </section>
      </article>
      <Footer />
      {lightbox && (
        <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      )}
    </div>
  )
}

// Notionのレート制限で再試行を待つことがあるので、既定の10秒より長くする
export const config = { maxDuration: 60 }

/// 記事ページを作り直す最短の間隔。1回ごとにOGPと画像も取得するので、一覧より長くしている
const revalidateSeconds = 60

export const getStaticPaths = async () => {
  const pages = await getDatabase(databaseId)

  const paths = pages
    .filter(
      (page) => 'properties' in page && isPublishDate(page) && getPageTitle(page) !== ''
    )
    .map((page) => {
      const title = getPageTitle(page as NotionPage)
      const slug = sanitizeForUrl(title)
      return {
        params: {
          slug: slug,
        },
      }
    })

  return {
    paths: paths,
    // ビルド後に公開された記事は、最初に開かれたときに生成する
    fallback: 'blocking' as const,
  }
}

type Props = InferGetStaticPropsType<typeof getStaticProps>
interface IParams extends ParsedUrlQuery {
  slug: string
}

export const getStaticProps = async (context: GetStaticPropsContext) => {
  const { slug } = context.params as IParams
  const database = await getDatabase(databaseId)
  const page = database.find(
    (page) =>
      'properties' in page &&
      isPublishDate(page) &&
      getPageTitle(page) !== '' &&
      sanitizeForUrl(getPageTitle(page)) === slug
  )
  if (!page) {
    return { notFound: true as const, revalidate: revalidateSeconds }
  }
  const id = page.id
  const title = getPageTitle(page as NotionPage)
  const blocks = await getBlocks(id)
  const imageSizeMap = await saveImageIfNeeded(blocks)

  const publishDate = getPageDate(page as NotionPage).toISOString()
  const blocksWithOGP: ExtendNotionBlock[] = []
  const tableOfContentsBlocks: ExtendNotionBlock[] = []
  
  await Promise.all(
    blocks.map(async (block, index) => {
      /// 目次用のブロックを抽出
      if (['heading_1', 'heading_2', 'heading_3'].includes(block.type)) {
        tableOfContentsBlocks.push(block)
      }
      
      /// OG情報を取得する
      if (block.type === 'paragraph'
          && block.paragraph.rich_text.length == 1
          && block.paragraph.rich_text[0].type === 'text'
          && block.paragraph.rich_text[0].text.link?.url
          ) {
          const richText = block.paragraph.rich_text[0] as { type: 'text'; text: { link: { url: string } } }
          const url = richText.text.link.url
          if (isAmazonUrl(url)) {
            block.isAmazon = true
            block.amazonUrl = url
          } else {
            block.ogpData = await getOgpData(url)
          }
      } else if (block.type === 'bookmark') {
        if (isAmazonUrl(block.bookmark.url)) {
          block.isAmazon = true
          block.amazonUrl = block.bookmark.url
        } else {
          block.ogpData = await getOgpData(block.bookmark.url)
        }
      } else if (block.type === 'embed') {
        // ツイートはそのまま埋め込むので、リンクカードにしない
        if (!getTweetId(block.embed.url)) {
          block.ogpData = await getOgpData(block.embed.url)
        }
      } else if (block.type === 'link_preview') {
        if (isAmazonUrl(block.link_preview.url)) {
          block.isAmazon = true
          block.amazonUrl = block.link_preview.url
        } else {
          block.ogpData = await getOgpData(block.link_preview.url)
        }
      }
  
      blocksWithOGP[index] = block
    })
  )

  return {
    props: {
      title,
      blocks: blocksWithOGP,
      tableOfContentsBlocks: tableOfContentsBlocks,
      publishDate,
      imageSizeMap,
    },
    revalidate: revalidateSeconds,
  }
}
