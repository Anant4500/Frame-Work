import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAsyncList } from '../../hooks/useAsyncList'
import { CardPicture, CardShelf, SHELF_SIZE } from './CardShelf'
import { summarizeRoles, upperFirst } from './cardText'

async function fetchProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('id, title, genre, location, poster_url, roles:project_roles(role)')
    .eq('status', 'OPEN')
    .order('created_at', { ascending: false })
    .limit(SHELF_SIZE)
  if (error) throw error
  return data
}

function FeaturedProjects({ startPath }) {
  const projects = useAsyncList(fetchProjects)

  return (
    <section className="home-screen home-shelf home-shelf--films" aria-labelledby="home-projects">
      <div className="home-shelf-head">
        <h2 id="home-projects" className="home-heading">Featured<br /> Projects</h2>
        <Link to="/explore" className="home-all">View all projects</Link>
      </div>
      <CardShelf
        list={projects}
        label="featured projects"
        failure="We couldn’t load the projects"
        empty={{
          title: 'No projects yet',
          text: 'Be the first to bring a film idea to FrameWork and find your crew.',
          to: startPath,
          action: 'Start the first project',
        }}
        renderCard={(project) => {
          const title = project.title || 'Untitled Project'
          const roles = summarizeRoles(project.roles)
          return (
            <Link to={`/project/${project.id}`} className="home-card">
              <CardPicture src={project.poster_url} placeholder={title} />
              <strong>{title}</strong>
              <span className="home-card-dim">
                {[project.genre || 'Film', upperFirst(project.location) || 'Remote'].join(', ')}
              </span>
              {roles.shown && (
                <span className="home-card-roles">
                  <span>{roles.shown}</span>
                  {roles.more > 0 && <span>+{roles.more} more</span>}
                </span>
              )}
            </Link>
          )
        }}
      />
    </section>
  )
}

export default FeaturedProjects
