import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAsyncList } from '../../hooks/useAsyncList'
import { CardPicture, CardShelf } from './CardShelf'
import { inOrder, upperFirst } from './cardText'

/** The films Home shows, chosen by hand: Joker, Interstellar, The Matrix, The Train Station */
const FEATURED = [4, 3, 2, 1]

async function fetchProjects() {
  const { data, error } = await supabase.from('projects').select('id, title, genre, location, poster_url').in('id', FEATURED)
  if (error) throw error
  return inOrder(data, FEATURED)
}

function FeaturedProjects() {
  const projects = useAsyncList(fetchProjects)

  return (
    <section className="home-films" aria-labelledby="home-projects">
      <h2 id="home-projects" className="home-heading">Featured Projects</h2>
      <Link to="/explore" className="home-all">View all projects</Link>
      <CardShelf
        list={projects}
        label="featured projects"
        failure="We couldn’t load the projects"
        empty={{
          title: 'Find a film to work on',
          text: 'See every project on FrameWork and the people it is looking for.',
          to: '/explore',
          action: 'Explore Projects',
        }}
        renderCard={(project) => {
          const title = project.title || 'Untitled Project'
          return (
            <Link to={`/project/${project.id}`} className="home-card">
              <CardPicture src={project.poster_url} placeholder={title} />
              <strong>{title}</strong>
              <span className="home-card-dim">
                {[project.genre || 'Film', upperFirst(project.location) || 'Remote'].join(', ')}
              </span>
            </Link>
          )
        }}
      />
    </section>
  )
}

export default FeaturedProjects
