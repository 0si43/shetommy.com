import CardGrid, { type CardItem } from './CardGrid'

const works: CardItem[] = [
  {
    title: 'Talking Dogs',
    year: '2026',
    description:
      '話題ベースでラフに交流するWebサービス',
    link: 'https://talkingdogs.dev',
    links: [
      { type: 'web', url: 'https://talkingdogs.dev' },
    ],
    image: '/talking_dogs.png',
    alt: "Talking Dogs' icon",
  },
  {
    title: 'M-1 Timer',
    year: '2023',
    description:
      '時計を見れないときのタイムマネジメント用に。Apple Watchのアプリです',
    link: 'https://apps.apple.com/app/m-1-timer/id6474502299',
    links: [
      { type: 'appStore', url: 'https://apps.apple.com/app/m-1-timer/id6474502299' },
      { type: 'github', url: 'https://github.com/0si43/M-1Timer' },
    ],
    image: '/m1_timer.png',
    alt: "M-1 Timer's app icon",
  },
  {
    title: 'WristCounter',
    year: '2023',
    description:
      'Apple Watchのカウンターアプリをつくりました',
    link: 'https://apps.apple.com/app/wristcounter-watch-app/id6448880587',
    links: [
      { type: 'appStore', url: 'https://apps.apple.com/app/wristcounter-watch-app/id6448880587' },
    ],
    image: '/wrist_counter.png',
    alt: "WristCounter's app icon",
  },
  {
    title: 'shetommy.com',
    year: '2021',
    description:
      'このWebサイトそのものです。Next.jsを使って開発しました',
    link: 'https://github.com/0si43/shetommy.com',
    links: [
      { type: 'github', url: 'https://github.com/0si43/shetommy.com' },
    ],
    image: '/profile.png',
    alt: 'Shetommy.com',
  },
  {
    title: 'Pieces of Paper',
    year: '2020',
    description:
      'はじめての個人開発。ノートアプリです。Apple Pencilで「紙にペンで書きこむ感覚」に限りなく近い操作感を目指しました',
    link: 'https://github.com/0si43/PiecesOfPaper',
    links: [
      { type: 'appStore', url: 'https://apps.apple.com/app/pieces-of-paper/id1511690088' },
      { type: 'github', url: 'https://github.com/0si43/PiecesOfPaper' },
    ],
    image: '/pieces_of_paper.png',
    alt: "Pieces of Paper's app icon",
  },
]

export default function Works() {
  return <CardGrid items={works} imageType="icon" />
}
