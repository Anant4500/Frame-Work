import { Link } from 'react-router-dom'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { usePageTitle } from '../hooks/usePageTitle'
import './MarketplacePage.css'

/** In the order in which they stand in the picture. x - where in it, for the windows that show each on its own */
const KINDS = [
  { name: 'Cameras', text: 'Cinema, mirrorless and digital cameras.', x: '5.4%' },
  { name: 'Lenses', text: 'Prime, zoom, anamorphic and specialty.', x: '23.8%' },
  { name: 'Lighting', text: 'LED lights, softboxes, panels and batteries.', x: '41.2%' },
  { name: 'Audio', text: 'Boom mics, wireless mics and field recorders.', x: '58.8%' },
  { name: 'Grip and support', text: 'Tripods, gimbals, sliders and rigging.', x: '76.3%' },
  { name: 'Monitors', text: 'Monitors, wireless video and follow focus.', x: '93.7%' },
]

/** Says what is coming, until the marketplace opens */
function MarketplacePage() {
  usePageTitle('Equipment Marketplace | FrameWork')

  return (
    <div className="site market">
      <SiteHeader />
      <main>
        <section className="market-hero" aria-labelledby="market-title">
          <picture>
            <source media="(max-width: 640px) and (max-aspect-ratio: 9/10)" srcSet="/images/stills/gear-tall.webp" />
            <img src="/images/stills/gear-wide.webp" alt="Film gear under spotlights on a dark stage" fetchPriority="high" />
          </picture>
          <div className="market-words">
            <p className="market-soon">Coming soon</p>
            <h1 id="market-title">Equipment<br /> marketplace</h1>
            <p className="market-lead">Rent filmmaking equipment from other people in the FrameWork community.</p>
            <Link to="/explore" className="site-button">Explore Projects</Link>
          </div>
        </section>

        <section className="market-rent" aria-labelledby="market-rent">
          <h2 id="market-rent">What you’ll be able to rent</h2>
          <div className="market-row">
            <img src="/images/stills/gear-row.webp" width="2880" height="1080" alt="" loading="lazy" />
          </div>
          <ul className="market-kinds">
            {KINDS.map(({ name, text, x }) => (
              <li key={name}>
                <div className="market-picture" style={{ '--x': x }} />
                <h3>{name}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default MarketplacePage
