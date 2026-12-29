import { useEffect, useRef, useState } from 'react'

type Widgets = {
  createTweet: (
    id: string,
    container: HTMLElement,
    options: { theme: 'light' | 'dark'; align: 'center'; dnt: boolean }
  ) => Promise<HTMLElement | undefined>
}

declare global {
  interface Window {
    twttr?: { widgets?: Widgets }
  }
}

const widgetsUrl = 'https://platform.twitter.com/widgets.js'

let widgetsPromise: Promise<Widgets | undefined> | undefined

/// X公式の埋め込み用スクリプトを読み込む。ツイートがある記事でだけ、1度だけ読み込む
const loadWidgets = () => {
  widgetsPromise ??= new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = widgetsUrl
    script.async = true
    script.onload = () => resolve(window.twttr?.widgets)
    script.onerror = () => resolve(undefined)
    document.head.appendChild(script)
  })
  return widgetsPromise
}

const isDarkMode = () => {
  const appearance = document.documentElement.getAttribute('site-appearance')
  if (appearance === 'dark' || appearance === 'light') {
    return appearance === 'dark'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/// ツイートのURLからIDを取り出す。ツイートのURLでなければundefinedを返す
export const getTweetId = (url: string) =>
  url.match(/^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/\w+\/status(?:es)?\/(\d+)/)?.[1]

/// ツイートを埋め込む。削除済みなどで表示できないときは、リンクを残す
const TweetEmbed = ({ id, url }: { id: string; url: string }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isEmbedded, setIsEmbedded] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    let isCancelled = false

    const embed = async () => {
      const widgets = await loadWidgets()
      if (!container || !widgets || isCancelled) return
      const tweet = await widgets.createTweet(id, container, {
        theme: isDarkMode() ? 'dark' : 'light',
        align: 'center',
        dnt: true,
      })
      if (isCancelled) {
        tweet?.remove()
        return
      }
      setIsEmbedded(tweet !== undefined)
    }
    embed()

    return () => {
      isCancelled = true
      container?.replaceChildren()
    }
  }, [id])

  return (
    <div>
      <div ref={containerRef} />
      {!isEmbedded && (
        <p>
          <a href={url} target="_blank" rel="noopener noreferrer">
            {url}
          </a>
        </p>
      )}
    </div>
  )
}

export default TweetEmbed
