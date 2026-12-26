import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import FeaturedProjects from '../components/home/FeaturedProjects'
import MeetTheTalent from '../components/home/MeetTheTalent'
import { FilmCamera, ScriptAndClapper } from '../components/home/JoinArt'
import './HomePage.css'

const STEPS = [
  { title: 'Post your story', text: 'Share your project and define the roles you need.' },
  { title: 'Build your crew', text: 'Discover filmmakers and find the right people for each role.' },
  { title: 'Make the film', text: 'Collaborate, create, and turn the idea into a finished film.' },
]

function HomePage() {
  usePageTitle('FrameWork | Build Films Together')
  const { user } = useAuth()
  const nextRef = useRef(null)
  const startPath = user ? '/create-project' : '/register'

  const scrollDown = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    nextRef.current?.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' })
  }

  return (
    <div className="site home">
      <SiteHeader />
      <main>
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-picture">
            <img
              src="/images/home/film-set-2200.webp"
              srcSet="/images/home/film-set-1400.webp 1400w, /images/home/film-set-2200.webp 2200w"
              sizes="max(100vw, 200vh)"
              width="2200"
              height="1100"
              fetchPriority="high"
              alt="A film crew builds a room set in a dark studio: two people carry in a wall, one works on a ladder, others handle the light and the sound pole"
            />
          </div>
          <div className="home-hero-words">
            <h1 id="home-title">Build films<br /> together.</h1>
            <p>An open film collaboration platform for independent filmmakers.</p>
          </div>
          <button type="button" className="home-down" onClick={scrollDown} aria-label="Scroll down">
            <svg viewBox="0 0 18 20" aria-hidden="true"><path d="M9 2v15M2.5 11L9 17.500 15.500 11" /></svg>
          </button>
        </section>

        <div className="home-start" ref={nextRef}>
          <section className="home-idea" aria-labelledby="home-idea">
            <h2 id="home-idea" className="home-heading">From idea to film.</h2>
            <p className="home-idea-lead">
              FrameWork helps stories find the right people, from posting a project to building a crew and making the film.
            </p>
            <ol className="home-steps">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="home-step-number" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="home-join-side home-join-side--creator" aria-labelledby="home-join-creator">
            <ScriptAndClapper />
            <h2 id="home-join-creator">Build the crew your film needs.</h2>
            <p>Post your project, define open roles, and find collaborators who can bring your story to life.</p>
            <Link to={startPath} className="site-button">Join as Creator</Link>
          </section>
          <section className="home-join-side home-join-side--collaborator" aria-labelledby="home-join-collaborator">
            <FilmCamera />
            <h2 id="home-join-collaborator">Find a film worth joining.</h2>
            <p>Explore projects, apply for roles, and build your filmmaking credits through real collaborations.</p>
            <Link to={user ? '/explore' : '/register'} className="site-button">Join as Collaborator</Link>
          </section>
        </div>

        <div className="home-show">
          <FeaturedProjects />
          <MeetTheTalent />
        </div>

        <section className="home-end" aria-labelledby="home-end">
          <div className="home-end-sheet">
            <h2 id="home-end">Ready to make your film?</h2>
            <p>Start your next project today and connect with a community of passionate filmmakers.</p>
            <Link to={startPath} className="site-button site-button--dark">Start your project</Link>
          </div>
          <div className="home-end-crowd" />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default HomePage
