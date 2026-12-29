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
        <p lang="ja" className={styles.lead}>
          アプリやWebサービスを、ひたすら作っています。
        </p>
        <p className={styles.introduction}>
          累計10万ダウンロードのノートアプリ「Pieces of Paper」などを公開中。2009年からブログも書いています。作ったもの、書いたもの、話したことをここにまとめています。
        </p>
        <OtherSites />
      </div>
    </div>
  )
}
