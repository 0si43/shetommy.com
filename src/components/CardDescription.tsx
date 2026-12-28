import { useEffect, useRef, useState } from 'react'
import styles from '../styles/home/card-grid.module.css'

type Props = {
  title: string
  description: string
}

/// 3行を超える説明文を折りたたみ、ボタンで開閉できるようにする
export default function CardDescription({ title, description }: Props) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isOverflowing, setIsOverflowing] = useState(false)

  // 行数はカードの幅で変わるので、折りたたみ中は幅が変わるたびに測り直す
  useEffect(() => {
    const element = ref.current
    if (!element || isExpanded) return

    const observer = new ResizeObserver(() => {
      setIsOverflowing(element.scrollHeight > element.clientHeight)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [isExpanded])

  const label = isExpanded ? '閉じる' : '続きを読む'

  return (
    <div className={styles.body}>
      <p ref={ref} className={`${styles.description} ${isExpanded ? '' : styles.collapsed}`}>
        {description}
      </p>
      {isOverflowing && (
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isExpanded}
          aria-label={`${label}（${title}）`}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {label}
        </button>
      )}
    </div>
  )
}
