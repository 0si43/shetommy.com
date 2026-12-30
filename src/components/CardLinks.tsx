import Apple from '../svgs/apple'
import Article from '../svgs/article'
import GitHub from '../svgs/github'
import Globe from '../svgs/globe'
import Microphone from '../svgs/microphone'
import Slides from '../svgs/slides'
import Zenn from '../svgs/zenn'
import styles from '../styles/home/card-grid.module.css'

const linkTypes = {
  appStore: { Svg: Apple, label: 'App Store' },
  web: { Svg: Globe, label: 'Web' },
  github: { Svg: GitHub, label: 'GitHub' },
  talk: { Svg: Microphone, label: '登壇ページ' },
  slides: { Svg: Slides, label: 'スライド' },
  article: { Svg: Article, label: 'ブログ記事' },
  zennBook: { Svg: Zenn, label: 'Zennの本' },
}

export type CardLink = {
  type: keyof typeof linkTypes
  url: string
}

type Props = {
  title: string
  links: CardLink[]
}

/// ストアやスライドなど、行き先ごとの小さいリンクボタン
export default function CardLinks({ title, links }: Props) {
  return (
    <div className={styles.links}>
      {links.map(({ type, url }) => {
        const { Svg, label } = linkTypes[type]
        return (
          <a key={type} href={url} aria-label={`${label}（${title}）`} className={styles.linkButton}>
            <Svg />
            {label}
          </a>
        )
      })}
    </div>
  )
}
