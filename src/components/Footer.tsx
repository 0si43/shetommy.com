import Link from 'next/link'
import styles from '../styles/footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <span>Copyright © Shetommy All Rights Reserved.</span>
      <Link href="/dev" className={styles.link}>
        実験場
      </Link>
    </footer>
  )
}
