import CardGrid, { type CardItem } from './CardGrid'

const activities: CardItem[] = [
  {
    title: 'iOS開発の教科書',
    year: '2026',
    description:
      'Zennで「iOS開発の教科書」という電子本を公開しました',
    links: [
      { type: 'zennBook', url: 'https://zenn.dev/st43/books/bb5ea67aa3de15' },
    ],
    image: '/ios_textbook.png',
    alt: 'iOS開発の教科書',
  },
  {
    title: 'iOSDC 2024登壇',
    year: '2024',
    description:
      '「StoreKit 2によるモダンなアプリ内課金」というタイトルで登壇しました',
    links: [
      { type: 'talk', url: 'https://fortee.jp/iosdc-japan-2024/proposal/370206f7-82a4-4f7d-800e-995dc58178a6' },
      { type: 'slides', url: 'https://speakerdeck.com/0si43/storekit-2niyorumodannaapurinei-ke-jin' },
      { type: 'article', url: 'https://note.com/st43/n/n864ddbc000b3' },
    ],
    image: '/iosdc2024.png',
    alt: 'iOSDC 2024',
  },
  {
    title: 'iOSDC 2023登壇',
    year: '2023',
    description:
      '「watchOS開発最前線」というタイトルで登壇しました',
    links: [
      { type: 'talk', url: 'https://fortee.jp/iosdc-japan-2023/proposal/251cd59e-46f8-4445-a8a5-df43bc8a2add' },
      { type: 'slides', url: 'https://speakerdeck.com/0si43/watchoskai-fa-zui-qian-xian' },
      { type: 'article', url: 'https://note.com/st43/n/n87359f250ea3' },
    ],
    image: '/iosdc2023.png',
    alt: 'iOSDC 2023',
  },
  {
    title: 'iOSDC 2020登壇',
    year: '2020',
    description:
      '「Apple pencil対応の勘所を話します」というタイトルで登壇しました',
    links: [
      { type: 'talk', url: 'https://fortee.jp/iosdc-japan-2020/proposal/348c2d74-7855-4d8b-8457-db9df25f9a7c' },
      { type: 'slides', url: 'https://speakerdeck.com/0si43/apple-pencildui-ying-falsekan-suo-wohua-simasu' },
    ],
    image: '/iosdc2020.png',
    alt: 'iOSDC 2020',
  },
  {
    title: '四十三庵',
    year: '2009 - 2020',
    description:
      '学生時代から11年間、四十三庵という名前の雑記ブログを公開していました。過去の記事の内容のアップデートが追いつかなくなったのを感じて、非公開にしました',
    links: [
      { type: 'article', url: 'https://www.shetommy.com/articles/11%E5%B9%B4%E6%9B%B8%E3%81%8D%E7%B6%9A%E3%81%91%E3%81%9F%E3%81%AF%E3%81%A6%E3%81%AA%E3%83%96%E3%83%AD%E3%82%B0%E5%9B%9B%E5%8D%81%E4%B8%89%E5%BA%B5%E3%82%92%E9%9D%9E%E5%85%AC%E9%96%8B%E3%81%AB%E3%81%97%E3%81%9F%E3%81%AE%E3%81%A7%E6%80%9D%E3%81%84%E5%87%BA%E3%81%A8%E3%81%9D%E3%81%93%E3%81%8B%E3%82%89%E5%AD%A6%E3%82%93%E3%81%A0%E3%81%93%E3%81%A8%E3%82%92%E6%9B%B8%E3%81%8D%E3%81%BE%E3%81%99' },
    ],
    image: '/hatena.svg',
    alt: 'Hatena',
  },
]

export default function Activities() {
  return <CardGrid items={activities} imageType="banner" />
}
