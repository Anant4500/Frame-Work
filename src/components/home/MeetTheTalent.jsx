import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAsyncList } from '../../hooks/useAsyncList'
import { CardPicture, CardShelf, SHELF_SIZE } from './CardShelf'
import { pickTalent, upperFirst } from './cardText'

async function fetchTalent() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, location, experience_level, profile_photo_url')
    .eq('role', 'CREATOR')
    .order('created_at', { ascending: false })
    .limit(24)
  if (error) throw error
  return pickTalent(data, SHELF_SIZE)
}

function MeetTheTalent() {
  const talent = useAsyncList(fetchTalent)

  return (
    <section className="home-screen home-shelf home-shelf--talent" aria-labelledby="home-talent">
      <div className="home-shelf-head">
        <h2 id="home-talent" className="home-heading">Meet<br /> the talent</h2>
      </div>
      <CardShelf
        list={talent}
        label="filmmakers"
        failure="We couldn’t load the filmmakers"
        empty={{
          title: 'No filmmakers yet',
          text: 'Join FrameWork and be among the first filmmakers to build your profile.',
          to: '/register',
          action: 'Join FrameWork',
        }}
        renderCard={(person) => {
          const name = upperFirst(person.name) || 'Creator'
          return (
            <Link to={`/profile/${person.id}`} className="home-card">
              <CardPicture src={person.profile_photo_url} placeholder={name.charAt(0)} />
              <strong>{name}</strong>
              <span className="home-card-dim">
                {['Filmmaker', upperFirst(person.location)].filter(Boolean).join(', ')}
              </span>
              {person.experience_level && (
                <span className="home-card-dim">{upperFirst(person.experience_level.toLowerCase())} level</span>
              )}
            </Link>
          )
        }}
      />
    </section>
  )
}

export default MeetTheTalent
