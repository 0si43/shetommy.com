import { InferGetStaticPropsType } from 'next'

import Header from '../components/Header'
import Profile from '../components/Profile'
import Works from '../components/Works'
import Activities from '../components/Activities'
import LatestArticles from '../components/LatestArticles'
import Skills from '../components/Skills'
import Career from '../components/Career'
import Footer from '../components/Footer'
import { getLatestArticles } from '../components/Notion'
import { databaseId } from './articles/index'
import styles from '../styles/home/home.module.css'

type Props = InferGetStaticPropsType<typeof getStaticProps>

export const getStaticProps = async () => {
  return {
    props: {
      latestArticles: await getLatestArticles(databaseId, 3),
    },
    revalidate: 60,
  }
}

export default function Home({ latestArticles }: Props) {
  return (
    <>
      <Header titlePre="Home" />
      <main className={styles.main}>
        <Profile />
        <section>
          <h2>Works</h2>
          <Works />
        </section>
        <section>
          <h2>Activities</h2>
          <Activities />
        </section>
        <section>
          <h2>最新記事</h2>
          <LatestArticles articles={latestArticles} />
        </section>
        <section>
          <h2>Skill Set</h2>
          <p>現在はFlutter開発がメイン。iOS開発メインからクロスプラットフォーム開発、Web開発に越境しています</p>
          <Skills />
        </section>
        <section>
          <h2>Career</h2>
          <p>
            2014年に新卒で金融系の会社に就職、
            <a href="https://www.shetommy.com/articles/%E3%83%A1%E3%82%A4%E3%83%B3%E3%83%95%E3%83%AC%E3%83%BC%E3%83%A05%E5%B9%B4%E3%81%AE%E7%B5%8C%E9%A8%93%E3%81%97%E3%81%8B%E3%81%AA%E3%81%84%E9%87%91%E8%9E%8D%E7%B3%BBSE%E3%81%8CiOS%E3%82%A8%E3%83%B3%E3%82%B8%E3%83%8B%E3%82%A2%E3%81%A8%E3%81%97%E3%81%A6%E8%BB%A2%E8%81%B7%E3%81%97%E3%81%9F%E8%A9%B1">2019年にiOSエンジニアとしてキャリアチェンジ</a>
            しました
          </p>
          <Career />
        </section>
      </main>
      <Footer />
    </>
  )
}
