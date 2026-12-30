import Image from 'next/image'
import CardDescription from './CardDescription'
import CardLinks, { type CardLink } from './CardLinks'
import styles from '../styles/home/card-grid.module.css'

export type CardItem = {
  title: string
  year: string
  description: string
  link: string
  /// カードの下に並べるリンクボタン
  links?: CardLink[]
  image: string
  alt: string
}

type Props = {
  items: CardItem[]
  /// icon: 正方形のアプリアイコン / banner: 横長の画像
  imageType: 'icon' | 'banner'
}

export default function CardGrid({ items, imageType }: Props) {
  return (
    <ul className={styles.grid}>
      {items.map(({ title, year, description, link, links, image, alt }) => (
        <li key={link}>
          <div className={styles.card}>
            <Image
              src={image}
              alt={alt}
              width={imageType === 'icon' ? 72 : 320}
              height={imageType === 'icon' ? 72 : 168}
              className={`${styles.image} ${styles[imageType]}`}
            />
            <h3 className={styles.title}>
              <a href={link} className={styles.link}>
                {title}
              </a>
            </h3>
            <p className={styles.year}>{year}</p>
            <CardDescription title={title} description={description} />
            {links && <CardLinks title={title} links={links} />}
          </div>
        </li>
      ))}
    </ul>
  )
}
