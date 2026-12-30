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

import { useState } from 'react'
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
  const [loading, setLoading] = useState(false)

  const loadMoreArticles = async () => {
    if (loading || !hasMore) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/articles/more?cursor=${nextCursor || ''}`)
      const data = await response.json()
      
      if (data.articles) {
        setArticles(prev => [...prev, ...data.articles])
        setHasMore(data.hasMore)
        setNextCursor(data.nextCursor)
      }
    } catch (error) {
      console.error('Error loading more articles:', error)
    } finally {
      setLoading(false)
    }
  }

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
        
        {/* もっと読むボタン */}
        {hasMore && (
          <div className={styles.loadMore}>
            <button 
              onClick={loadMoreArticles}
              disabled={loading}
              className={styles.loadMoreButton}
            >
              {loading ? '読み込み中' : 'もっと読む'}
            </button>
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
