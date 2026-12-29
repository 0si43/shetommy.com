import {
  APIErrorCode,
  APIResponseError,
  Client,
  isFullBlock,
  isFullDatabase,
  isFullDataSource,
  isFullPage,
  isFullView,
  type BlockObjectResponse,
  type PageObjectResponse,
  type QueryDataSourceFilter,
  type QueryDataSourceResponse,
  type QueryDataSourceSort,
} from '@notionhq/client'
import { type OgObject } from 'open-graph-scraper/dist/lib/types.d'
import { formatProperty, type DatabaseCell } from './utils/formatProperty'

const Notion = new Client({
  auth: process.env.NOTION_TOKEN,
  // 指定しないと、SDKの既定の古いバージョンが使われる
  notionVersion: '2026-12-01',
  // 再試行はwithRetryで行う
  retry: false,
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

export type NotionPage = PageObjectResponse
export type DatabaseTable = {
  columns: string[]
  rows: { id: string; cells: DatabaseCell[] }[]
}

export type ExtendNotionBlock = BlockObjectResponse & {
  // 番号付きリストの1階層目要素
  numberedListBlocks?: ExtendNotionBlock[],
  children?: ExtendNotionBlock[],
  ogpData?: OgObject,
  databaseTable?: DatabaseTable,
  isAmazon?: boolean,
  amazonUrl?: string,
}

export type PaginatedDatabaseResponse = {
  results: NotionPage[]
  hasMore: boolean
  nextCursor: string | null
}

/// 記事の取得に使うプロパティ。指定しないとタイトルしか返ってこない
const pageProperties = ['Name', 'publish date']

const retrieveDataSourceId = async (databaseId: string) => {
  const database = await withRetry(() => Notion.databases.retrieve({ database_id: databaseId }))
  const dataSource = 'data_sources' in database ? database.data_sources[0] : undefined
  if (!dataSource) {
    throw new Error(`No data source found in database ${databaseId}`)
  }
  return dataSource.id
}

const dataSourceIdCache = new Map<string, Promise<string>>()

/// データベースの中身（データソース）のIDを返す。変わらない値なので、1度取得した結果を使い回す
const getDataSourceId = (databaseId: string) => {
  const cached = dataSourceIdCache.get(databaseId)
  if (cached) {
    return cached
  }
  const dataSourceId = retrieveDataSourceId(databaseId)
  dataSourceIdCache.set(databaseId, dataSourceId)
  // 失敗した結果は使い回さない
  dataSourceId.catch(() => dataSourceIdCache.delete(databaseId))
  return dataSourceId
}

/// 1回の取得は最大100件なので、続きがなくなるまで取得する
const queryDatabase = async (databaseId: string) => {
  const dataSourceId = await getDataSourceId(databaseId)
  const pages: PageObjectResponse[] = []
  let cursor: string | undefined = undefined
  do {
    const response: QueryDataSourceResponse = await withRetry(() =>
      Notion.dataSources.query({
        data_source_id: dataSourceId,
        filter_properties: pageProperties,
        start_cursor: cursor,
      })
    )
    pages.push(...response.results.filter(isFullPage))
    cursor = response.has_more ? response.next_cursor ?? undefined : undefined
  } while (cursor)
  return pages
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
  const dataSourceId = await getDataSourceId(databaseId)
  const response = await withRetry(() =>
    Notion.dataSources.query({
      data_source_id: dataSourceId,
      filter_properties: pageProperties,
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
    results: response.results.filter(isFullPage),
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
        result.paragraph.rich_text.forEach((textObject) => {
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
      blocksList.results.filter(isFullBlock)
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

/// 記事内に置かれたデータベースを、Notionの1つ目のビューと同じ列・並び順の表として返す
/// 表として公開されていないもの（インラインでない、接続に共有されていない）はnullを返す
const getDatabaseTable = async (databaseId: string): Promise<DatabaseTable | null> => {
  const database = await withRetry(() =>
    Notion.databases.retrieve({ database_id: databaseId })
  ).catch((error: unknown) => {
    if (APIResponseError.isAPIResponseError(error) && error.code === APIErrorCode.ObjectNotFound) {
      return null
    }
    throw error
  })
  if (!database || !isFullDatabase(database) || !database.is_inline) {
    return null
  }

  const views = await withRetry(() => Notion.views.list({ database_id: databaseId }))
  const viewId = views.results[0]?.id
  if (!viewId) {
    return null
  }
  const view = await withRetry(() => Notion.views.retrieve({ view_id: viewId }))
  if (!isFullView(view) || !view.data_source_id || view.configuration?.type !== 'table') {
    return null
  }
  const dataSourceId = view.data_source_id
  const dataSource = await withRetry(() =>
    Notion.dataSources.retrieve({ data_source_id: dataSourceId })
  )
  if (!isFullDataSource(dataSource)) {
    return null
  }

  // ビューで隠している列は、ページのデータにも含めない
  const properties = Object.entries(dataSource.properties)
  const columns = (view.configuration.properties ?? [])
    .filter(({ visible }) => visible !== false)
    .flatMap(({ property_id }) => {
      const property = properties.find(
        ([, { id }]) => id === property_id || id === encodeURIComponent(property_id)
      )
      return property ? [{ name: property[0], config: property[1] }] : []
    })
  if (columns.length === 0) {
    return null
  }

  // 手動の並び順はAPIから取れないので、ビューに並び替えがなければ先頭の列の昇順にする
  const sorts = view.sorts?.length
    ? (view.sorts as QueryDataSourceSort[])
    : [{ property: columns[0].name, direction: 'ascending' as const }]

  const pages: PageObjectResponse[] = []
  let cursor: string | undefined = undefined
  do {
    const response: QueryDataSourceResponse = await withRetry(() =>
      Notion.dataSources.query({
        data_source_id: dataSourceId,
        // SDKがデコードするので、名前で指定すると「%」を含む列でエラーになる
        filter_properties: columns.map(({ config }) => config.id),
        filter: (view.filter as QueryDataSourceFilter | null) ?? undefined,
        sorts,
        start_cursor: cursor,
      })
    )
    pages.push(...response.results.filter(isFullPage))
    cursor = response.next_cursor ?? undefined
  } while (cursor)

  return {
    columns: columns.map(({ name }) => name),
    rows: pages.map((page) => ({
      id: page.id,
      cells: columns.map(({ name, config }) => formatProperty(page.properties[name], config)),
    })),
  }
}

/// ブロックに子ブロックがあれば付与する（リストブロック・トグルブロック）
const appendChildren = async (block: ExtendNotionBlock): Promise<ExtendNotionBlock> => {
  if (block.type === 'child_database' && !block.databaseTable) {
    const databaseTable = await getDatabaseTable(block.id)
    return databaseTable ? { ...block, databaseTable } : block
  }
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