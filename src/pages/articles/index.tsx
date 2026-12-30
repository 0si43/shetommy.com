import Header from '../../components/Header'
import {
  getDatabaseWithPagination,
  sanitizeForUrl,
  getPageTitle,
  getPageDate,
  getOpeningSentence,
  isPublishDate,
  type NotionPage
} from '../../components/Notion'
import styles from '../../styles/articles/index.module.css'
import Footer from '../../components/Footer'

import { useCallback, useEffect, useRef, useState } from 'react'
import { InferGetStaticPropsType } from 'next'
import Link from 'next/link'


export const databaseId = process.env.NOTION_DATABASE_ID
  ? process.env.NOTION_DATABASE_ID
  : ''

// Notionのレート制限で再試行を待つことがあるので、既定の10秒より長くする
export const config = { maxDuration: 60 }

type ArticleData = {
  id: string
  title: string
  date: string
  openingSentence: string
}

type Props = InferGetStaticPropsType<typeof getStaticProps>

export const getStaticProps = async () => {
  const pageSize = 10
  
  // ページング対応で記事を取得
  const response = await getDatabaseWithPagination(databaseId, undefined, pageSize)
  
  // フィルタリングとソート
  const filteredDatabase = response.results
    .filter(
      (page) => isPublishDate(page as NotionPage) && getPageTitle(page as NotionPage) !== ''
    )
    .sort(
      (page, page2) =>
        getPageDate(page2 as NotionPage).getTime() - getPageDate(page as NotionPage).getTime()
    )

  const openingSentences = await Promise.all(
    filteredDatabase.map((page) => getOpeningSentence(page.id))
  )

  // 初期記事データを整形
  const initialArticles = filteredDatabase.map((page, index) => ({
    id: page.id,
    title: getPageTitle(page as NotionPage),
    date: getPageDate(page as NotionPage).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }),
    openingSentence: openingSentences[index],
  }))

  return {
    props: {
      initialArticles,
      hasMore: response.hasMore,
      nextCursor: response.nextCursor,
    },
    revalidate: 1,
  }
}

export default function Home({ initialArticles, hasMore: initialHasMore, nextCursor: initialNextCursor }: Props) {
  const [articles, setArticles] = useState<ArticleData[]>(initialArticles)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [nextCursor, setNextCursor] = useState(initialNextCursor)
  const [failed, setFailed] = useState(false)
  const loadingRef = useRef(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const loadMoreArticles = useCallback(async () => {
    if (loadingRef.current) return

    loadingRef.current = true
    setFailed(false)
    try {
      const response = await fetch(`/api/articles/more?cursor=${nextCursor || ''}`)
      if (!response.ok) throw new Error(`Unexpected status: ${response.status}`)
      const data = await response.json()

      setArticles(prev => [...prev, ...data.articles])
      setHasMore(data.hasMore)
      setNextCursor(data.nextCursor)
    } catch (error) {
      console.error('Error loading more articles:', error)
      setFailed(true)
    } finally {
      loadingRef.current = false
    }
  }, [nextCursor])

  // 一覧の末尾が近づいたら続きを読み込む。読み込むたびに監視し直すので、
  // 追加後も末尾が画面の近くにあれば続けて読み込まれる
  useEffect(() => {
    const sentinel = sentinelRef.current
    // 失敗したときは自動で繰り返さず、再読み込みボタンを待つ
    if (!sentinel || !hasMore || failed) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMoreArticles()
      },
      { rootMargin: '0px 0px 800px 0px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, failed, loadMoreArticles])

  return (
    <>
      <Header titlePre="Articles" />
      <main className={styles.container}>   
        {/* h1だとHydration Errorなのでh2 */}
        <h2>All Posts</h2>
        <ol className={styles.posts}>
          {articles
            .filter(article => article.title.length > 0)
            .map((article) => {
            const slug = sanitizeForUrl(article.title)

            return (
              <li key={article.id} className={styles.post}>
                <Link href={`/articles/${slug}`}>
                  <h3 className={styles.postTitle}> 
                    {article.title}
                  </h3>
                  <p className={`${styles.postDescription} ${styles.postDate}`}>
                    {article.date}
                  </p>
                  <p className={`${styles.postDescription} ${styles.openingSentence}`}>
                    {article.openingSentence}
                  </p>
                </Link>
              </li>
            )
          })}
        </ol>
        
        {hasMore && (
          <div ref={sentinelRef} className={styles.loadMore} role="status">
            {failed ? (
              <>
                <p>続きを読み込めませんでした</p>
                <button onClick={loadMoreArticles} className={styles.retryButton}>
                  再読み込み
                </button>
              </>
            ) : (
              <p>読み込み中</p>
            )}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
