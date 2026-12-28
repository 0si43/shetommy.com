import { APIErrorCode, APIResponseError, Client } from '@notionhq/client'
import { type OgObject } from 'open-graph-scraper/dist/lib/types.d'
import type {
  QueryDatabaseResponse,
  ListBlockChildrenResponse,
} from '@notionhq/client/build/src/api-endpoints.d'

const Notion = new Client({
  auth: process.env.NOTION_TOKEN,
})

const maxRetries = 5

/// Notion APIのレート制限に当たったら、Retry-Afterの秒数だけ待って再試行する
const withRetry = async <T,>(request: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request()
    } catch (error: unknown) {
      const isRateLimited =
        APIResponseError.isAPIResponseError(error) && error.code === APIErrorCode.RateLimited
      if (!isRateLimited || attempt >= maxRetries) {
        throw error
      }
      const headers = error.headers as { get(name: string): string | null }
      const waitSeconds = Number(headers.get('retry-after')) || 2 ** attempt
      // 並列に走るリクエストの再試行が同時に集中しないようにずらす
      const jitter = Math.random() * 1000
      await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000 + jitter))
    }
  }
}

export declare type NotionPage = Extract<QueryDatabaseResponse['results'][number], { properties: Record<string, unknown> }>
type NotionBlock = Extract<ListBlockChildrenResponse['results'][number], { type: string }>
export type ExtendNotionBlock = NotionBlock & {
  // 番号付きリストの1階層目要素
  numberedListBlocks?: ExtendNotionBlock[],
  children?: ExtendNotionBlock[],
  ogpData?: OgObject,
  isAmazon?: boolean,
  amazonUrl?: string,
}

export type PaginatedDatabaseResponse = {
  results: NotionPage[]
  hasMore: boolean
  nextCursor: string | null
}

const queryDatabase = async (databaseId: string) => {
  const response = await withRetry(() =>
    Notion.databases.query({
      database_id: databaseId,
    })
  )
  return response.results
}

let databaseCache: ReturnType<typeof queryDatabase> | undefined

/// Blog記事のデータベースを取得する
/// ビルド中は全記事ページから呼ばれるので、1度取得した結果を使い回す
export const getDatabase = async (databaseId: string) => {
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    return queryDatabase(databaseId)
  }
  databaseCache ??= queryDatabase(databaseId)
  return databaseCache
}

/// ページング対応でBlog記事のデータベースを取得する
export const getDatabaseWithPagination = async (databaseId: string, startCursor?: string, pageSize: number = 100): Promise<PaginatedDatabaseResponse> => {
  const response = await withRetry(() =>
    Notion.databases.query({
      database_id: databaseId,
      start_cursor: startCursor,
      page_size: pageSize,
      sorts: [
        {
          property: 'publish date',
          direction: 'descending',
        },
      ],
    })
  )
  return {
    results: response.results as NotionPage[],
    hasMore: response.has_more,
    nextCursor: response.next_cursor,
  }
}

export type LatestArticle = {
  id: string
  title: string
  date: string
}

/// 公開済みの記事を新しい順にcount件返す
export const getLatestArticles = async (databaseId: string, count: number): Promise<LatestArticle[]> => {
  // タイトルのない記事を除いてもcount件に足りるように、多めに取得する
  const { results } = await getDatabaseWithPagination(databaseId, undefined, count + 7)
  return results
    .filter((page) => isPublishDate(page) && getPageTitle(page) !== '')
    .slice(0, count)
    .map((page) => ({
      id: page.id,
      title: getPageTitle(page),
      date: getPageDate(page).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
    }))
}

/// publish dateが設定されていないページをfilterする
export const filterPages = (pages: NotionPage[]) => {
  return pages.filter((page) => page.properties['publish date'] !== null)
}

export const sanitizeForUrl = (title: string): string => {
  return title.replace(/[?#/&%]/g, '')
};

export const getPageTitle = (page: NotionPage) => {
  if (page.properties == undefined) {
    return ''
  }

  if (page.properties.Name.type === 'title' && page.properties.Name.title[0]) {
    return page.properties.Name.title[0].plain_text
  }
  return ''
}

/// 「publish date」で指定された日時を返す。存在しない場合はページの作成日時を返す
export const getPageDate = (page: NotionPage) => {
  let dateString = page.last_edited_time
  if (
    page.properties['publish date'].type == 'date' &&
    page.properties['publish date'].date !== null
  ) {
    dateString = page.properties['publish date'].date.start
  }
  return new Date(dateString)
}

/// 「publish date」が存在するかどうかを返す
export const isPublishDate = (page: NotionPage) => {
  if (
    page.properties['publish date'].type == 'date' &&
    page.properties['publish date'].date !== null
  ) {
    return true
  }
  return false
}

export const getPage = async (pageId: string) => {
  const response = await withRetry(() => Notion.pages.retrieve({ page_id: pageId }))
  return response
}

/// 画像ブロックの一時URLを返す。Notionにアップロードされた画像でなければnullを返す
export const getImageUrl = async (blockId: string) => {
  try {
    const block = await withRetry(() => Notion.blocks.retrieve({ block_id: blockId }))
    if ('type' in block && block.type === 'image' && block.image.type === 'file') {
      return block.image.file.url
    }
    return null
  } catch (error: unknown) {
    if (APIResponseError.isAPIResponseError(error) && error.code === APIErrorCode.ObjectNotFound) {
      return null
    }
    throw error
  }
}

/// 冒頭140字を返す。存在しなかったらnullを返す
export const getOpeningSentence = async (blockId: string) => {
  let openingSentence = ''
  let cursor: undefined | string = undefined

  while (true) {
    const block = await withRetry(() =>
      Notion.blocks.children.list({
        start_cursor: cursor,
        block_id: blockId,
        page_size: 10,
      })
    )

    for (const result of block.results) {
      if ('type' in result && result.type === 'paragraph') {
        result.paragraph.text.forEach((textObject) => {
          openingSentence += textObject.plain_text
        })
      }
      if (openingSentence.length >= 140) break
    }

    const next_cursor = block.next_cursor as string | null
    if (openingSentence.length >= 140 || !next_cursor) {
      break
    }
    cursor = next_cursor
  }
  return openingSentence.substring(0, 140)
}

/// 指定されたページ（ここではブロックID = ページID）のブロックをすべて返す
export const getBlocks = async (blockId: string) => {
  const blocks: ExtendNotionBlock[] = []
  let cursor: undefined | string = undefined

  while (true) {
    const blocksList = await withRetry(() =>
      Notion.blocks.children.list({
        start_cursor: cursor,
        block_id: blockId,
      })
    )
    const extendNotionBlock = await Promise.all(
      blocksList.results.filter(
        (block): block is ExtendNotionBlock => {
          return 'type' in block
        }
      )
      .map(
        (block) => {
          return appendChildren(block)
        }
      )
    )

    blocks.push(...extendNotionBlock)

    const next_cursor = blocksList.next_cursor as string | null
    if (!next_cursor) {
      break
    }
    cursor = next_cursor
  }
  // 番号付きリストの順序性を保つためにリスト1ブロック目に全てのブロックを保持させる
  let numberedListItems: ExtendNotionBlock[] = []
  blocks.forEach((block, index) => {
    if (block.type == 'numbered_list_item') {
      numberedListItems.push(block)
      if (blocks[index + 1]?.type != 'numbered_list_item') {
        blocks[index - numberedListItems.length + 1] = {
          ...blocks[index - numberedListItems.length + 1],
          numberedListBlocks: numberedListItems
        }
        numberedListItems = []
      }
    }
  })

  return blocks
}

/// ブロックに子ブロックがあれば付与する（リストブロック・トグルブロック）
const appendChildren = async (block: ExtendNotionBlock): Promise<ExtendNotionBlock> => {
  if (block.has_children) {
    const childBlocks = await getBlocks(block.id)
    const childrenWithNestedBlocks = await Promise.all(
      childBlocks.map(childBlock => 
        appendChildren(childBlock)
      )
    )
    
    return {
      ...block,
      children: childrenWithNestedBlocks
    }
  }
  return block 
}