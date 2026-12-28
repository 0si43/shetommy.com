import CardGrid, { type CardItem } from './CardGrid'

const works: CardItem[] = [
  {
    title: 'Talking Dogs',
    year: '2026',
    description: '話題ベースでラフに交流するWebサービス',
    link: 'https://talkingdogs.dev',
    image: '/talking_dogs.png',
    alt: "Talking Dogs' icon",
  },
  {
    title: 'M-1 Timer',
    year: '2023',
    description: '時計を見れないとき用のApple Watchタイマー',
    link: 'https://apps.apple.com/app/m-1-timer/id6474502299',
    image: '/m1_timer.png',
    alt: "M-1 Timer's app icon",
  },
  {
    title: 'WristCounter',
    year: '2023',
    description: 'Apple Watchのカウンターアプリ',
    link: 'https://apps.apple.com/app/wristcounter-watch-app/id6448880587',
    image: '/wrist_counter.png',
    alt: "WristCounter's app icon",
  },
  {
    title: 'shetommy.com',
    year: '2021',
    description: 'このサイト。Next.jsで開発',
    link: 'https://github.com/0si43/shetommy.com',
    image: '/profile.png',
    alt: 'Shetommy.com',
  },
  {
    title: 'Pieces of Paper',
    year: '2020',
    description: '紙に書く感覚を目指したノートアプリ',
    link: 'https://github.com/0si43/PiecesOfPaper',
    image: '/pieces_of_paper.png',
    alt: "Pieces of Paper's app icon",
  },
]

export default function Works() {
  return <CardGrid items={works} imageType="icon" />
}
