import Link from 'next/link'
import Head from 'next/head'
import { useRouter } from 'next/router'
import dynamic from 'next/dynamic'
import styles from '../styles/header.module.css'

const navigationItems: { name: string; path: string }[] = [
  { name: 'ポートフォリオ', path: '/' },
  { name: 'ブログ', path: '/articles' },
]

/// 記事ページ（/articles/[slug]）でも「ブログ」を現在地にする
const isCurrent = (pathname: string, path: string) =>
  pathname === path || (path !== '/' && pathname.startsWith(`${path}/`))

const AppearanceToggleButton = dynamic(() => import('./AppearanceToggleButton'), {
  ssr: false,
  loading: () => <button type="button" aria-label="表示モード">⚙️</button>
});

const Header = ({ titlePre = '' }) => {
  const { pathname } = useRouter()

  return (
    <header className={styles.header}>
      <Head>
        <link rel="icon" href="/profile.png" />
        <title>{`${titlePre}`}</title>
        <meta
          name="description"
          content="Shetommy's portfolio website and personal blog"
        />
        <meta property="og:title" content={titlePre} />
        <meta
          property="og:type"
          content={titlePre == 'Home' ? 'website' : 'article'}
        />
        <meta
          property="og:description"
          content={
            titlePre == 'Home'
              ? '蔀のポートフォリオサイト'
              : titlePre == 'Articles'
              ? '蔀の個人ブログ'
              : 'Written by 蔀'
          }
        />
        <meta
          property="og:image"
          content="https://www.shetommy.com/_next/image?url=%2Fprofile.png&w=640&q=75"
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="Hatena::Bookmark" content="nocomment" />
      </Head>
      <div className={styles.inner}>
        <Link href="/" className={styles.siteName}>
          shetommy.com
        </Link>
        <nav className={styles.navigation}>
          {navigationItems.map(({ name, path }) => (
            <Link
              href={path}
              className={styles.link}
              aria-current={isCurrent(pathname, path) ? 'page' : undefined}
              key={name}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className={styles.appearance}>
          <AppearanceToggleButton />
        </div>
      </div>
    </header>
  )
}

export default Header
