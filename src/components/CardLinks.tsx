import Apple from '../svgs/apple'
import GitHub from '../svgs/github'
import Globe from '../svgs/globe'
import styles from '../styles/home/card-grid.module.css'

const linkTypes = {
  appStore: { Svg: Apple, label: 'App Store' },
  web: { Svg: Globe, label: 'Web' },
  github: { Svg: GitHub, label: 'GitHub' },
}

export type CardLink = {
  type: keyof typeof linkTypes
  url: string
}

type Props = {
  title: string
  links: CardLink[]
}

/// ストアやGitHubなど、行き先ごとの小さいリンクボタン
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
