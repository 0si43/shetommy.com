import Link from 'next/link'
import { sanitizeForUrl, type LatestArticle } from './Notion'
import styles from '../styles/home/latest-articles.module.css'

export default function LatestArticles({ articles }: { articles: LatestArticle[] }) {
  return (
    <>
      <ul className={styles.articles}>
        {articles.map(({ id, title, date }) => (
          <li key={id}>
            <Link href={`/articles/${sanitizeForUrl(title)}`} className={styles.article}>
              <span className={styles.date}>{date}</span>
              <span>{title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/articles" className={styles.more}>
        ブログの記事をすべて見る
      </Link>
    </>
  )
}
