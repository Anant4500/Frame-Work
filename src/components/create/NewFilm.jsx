import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAfterPress } from '../../hooks/useAfterPress'
import { useIsHere } from '../../hooks/useIsHere'
import { usePicture } from '../../hooks/usePicture'
import { addTypedTag } from '../project/creator/editDraft'
import { DetailsScreen } from './DetailsScreen'
import { findProblems, NO_FILM, problemSummary } from './filmDraft'
import { OpeningScreen } from './OpeningScreen'
import { publishFilm } from './publishFilm'
import { PublishScreen } from './PublishScreen'
import { RolesScreen } from './RolesScreen'

const SCREENS = { 'film-title': 'opening', 'film-logline': 'opening', 'film-description': 'opening', 'film-find-role': 'roles' }
const screenOf = (problem) => SCREENS[problem.field] || 'details'

/** Goes there at once: what opens beside a field looks for its place right away */
function showProblem({ field }) {
  const control = document.getElementById(field)
  control.closest('.film-screen').scrollIntoView({ behavior: 'instant', block: 'start' })
  control.focus({ preventScroll: true })
  control.scrollIntoView({ behavior: 'instant', block: 'nearest' })
}

/** The whole form. What is typed only leaves this page with "Publish Project". */
export function NewFilm() {
  const navigate = useNavigate()
  const [film, setFilm] = useState(NO_FILM)
  // Nothing is called missing before somebody tries to publish. From then on this is the film as it was when a field
  // was last left: the lines about it come and go only then, and not under the hands of somebody who is typing.
  const [checked, setChecked] = useState(null)
  const [publishing, setPublishing] = useState(false)
  const [failure, setFailure] = useState('')
  const picture = usePicture(film.posterFile)
  const afterPress = useAfterPress()

  const isHere = useIsHere()
  const latest = useRef(film)
  useEffect(() => {
    latest.current = film
  }, [film])

  /** @param change - the parts that change, or a function that makes them out of the current film */
  const update = useCallback((change) => {
    setFilm((current) => ({ ...current, ...(typeof change === 'function' ? change(current) : change) }))
  }, [])

  const problems = findProblems(film).filter((problem) => checked || !problem.missing)
  const toFix = checked ? findProblems(checked) : []
  const bannerOf = (screen) => (toFix.length > 1 && screenOf(toFix[0]) === screen ? problemSummary(toFix) : '')

  const publish = async () => {
    if (publishing) return
    setFailure('')
    const [first] = findProblems(film)
    if (first) {
      flushSync(() => setChecked(film))
      showProblem(first)
      return
    }
    setPublishing(true)
    // A tag may still be in its field: pressing the button comes before the field has added it
    const result = await publishFilm(addTypedTag(film).draft)
    if (!isHere.current) return // somebody went on to another page in the meantime
    if (result.ok) {
      navigate('/my-projects', { state: { note: 'Project published successfully!' } })
      return
    }
    setPublishing(false)
    setFailure(result.message)
  }

  return (
    <div onBlur={() => checked && afterPress(() => setChecked(latest.current))}>
      <div inert={publishing}>
        <OpeningScreen
          film={film}
          picture={picture}
          problems={problems}
          banner={bannerOf('opening')}
          onChange={update}
        />
        <DetailsScreen
          film={film}
          problems={problems.filter((problem) => screenOf(problem) === 'details')}
          banner={bannerOf('details')}
          afterPress={afterPress}
          onChange={update}
        />
        <RolesScreen
          film={film}
          problem={problems.find((problem) => screenOf(problem) === 'roles')?.message}
          banner={bannerOf('roles')}
          onChange={update}
        />
      </div>
      <PublishScreen
        film={film}
        picture={picture}
        reminder={checked && problems.length > 0 && (problems.length > 1 ? problemSummary(problems) : problems[0].message)}
        failure={failure}
        publishing={publishing}
        onChange={update}
        onPublish={publish}
      />
    </div>
  )
}
