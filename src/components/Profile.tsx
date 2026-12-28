import Image from 'next/image'
import OtherSites from './OtherSites'
import styles from '../styles/home/profile.module.css'

export default function Profile() {
  return (
    <div className={styles.profile}>
      <Image
        src="/profile.png"
        alt="Tsubakuro icon"
        width={88}
        height={88}
        className={styles.image}
      />
      <div>
        <h1 className={styles.name}>蔀（しとみ）</h1>
        <p className={styles.introduction}>
          Flutter / iOSのモバイルエンジニア。個人でもアプリとWebサービスを作っています。
        </p>
        <OtherSites />
      </div>
    </div>
  )
}
