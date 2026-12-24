import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { useAsyncList } from '../hooks/useAsyncList'
import { supabase } from '../lib/supabaseClient'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import { ProjectCard, ProjectCardWaiting } from '../components/explore/ProjectCard'
import { FilterMenus } from '../components/explore/FilterMenus'
import { FilterSheet } from '../components/explore/FilterSheet'
import { OptionList, PickedCount, RoleOptions, StatusOptions } from '../components/explore/FilterOptions'
import { DirectorsChair } from '../components/explore/DirectorsChair'
import {
  NO_FILTERS,
  PAGE_SIZE,
  STATUSES,
  countText,
  locationOptions,
  matchesFilters,
  pickedFilters,
  roleGroups,
  toProject,
} from '../components/explore/exploreFilters'
import { GENRES } from '../utils/projectDetailsFormatters'
import './ExploreProjects.css'

const PROJECT_FIELDS =
  'id, title, logline, genre, location, poster_url, status, created_at, creator:profiles(name, profile_photo_url), roles:project_roles(role)'

async function fetchProjects() {
  const { data, error } = await supabase.from('projects').select(PROJECT_FIELDS).order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(toProject)
}

const WAITING_CARDS = [1, 2, 3, 4, 5, 6]

/** A card is never more than this many times taller than it is wide; past that, two rows share a screen */
const TALLEST_CARD = 2.4

/**
 * Picks how many rows of cards fill one screen, so a screen always ends where a row ends.
 * Writes it to --r on the page and returns how many cards one screen holds.
 */
function useRowsPerScreen(pageRef, ...remeasureWhen) {
  const [perScreen, setPerScreen] = useState(3)

  useLayoutEffect(() => {
    const page = pageRef.current
    const probe = page?.querySelector('.explore-probe')
    if (!probe) return
    const measure = () => {
      const free = probe.offsetHeight
      const column = probe.offsetWidth
      const gap = parseFloat(getComputedStyle(probe).marginTop) || 0
      const columns = parseInt(getComputedStyle(page).getPropertyValue('--c'), 10) || 1
      const rows = Math.min(3, Math.max(1, Math.ceil((free + gap) / (column * TALLEST_CARD + gap))))
      page.style.setProperty('--r', String(rows))
      setPerScreen(columns * rows)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageRef, ...remeasureWhen])

  return perScreen
}

function ExploreProjects() {
  usePageTitle('Explore Projects | FrameWork')
  const { user } = useAuth()
  const list = useAsyncList(fetchProjects)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [roleQuery, setRoleQuery] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [openMenu, setOpenMenu] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const pageRef = useRef(null)
  const searchRef = useRef(null)

  const projects = list.items
  const ready = list.status === 'ready'
  const found = useMemo(() => projects.filter((project) => matchesFilters(project, filters)), [projects, filters])
  const picked = pickedFilters(filters)
  const locations = useMemo(() => locationOptions(projects), [projects])
  const anyRoles = useMemo(() => roleGroups(projects).length > 0, [projects])
  const groups = useMemo(() => roleGroups(projects, roleQuery), [projects, roleQuery])
  const perScreen = useRowsPerScreen(pageRef, picked.length > 0, list.status)

  // Any change of search or filters starts the list again from the first six
  const update = (change) => {
    setFilters(change)
    setLimit(PAGE_SIZE)
  }
  const toggle = (key, value) =>
    update((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }))
  const clearAll = () => update(NO_FILTERS)
  const closeSheet = useCallback(() => setSheetOpen(false), [])

  const bodies = {
    loc: <OptionList names={locations} picked={filters.loc} onToggle={(v) => toggle('loc', v)} />,
    genre: <OptionList names={GENRES} picked={filters.genre} onToggle={(v) => toggle('genre', v)} />,
    role: (
      <RoleOptions
        groups={groups}
        anyRoles={anyRoles}
        query={roleQuery}
        onQuery={setRoleQuery}
        picked={filters.role}
        onToggle={(v) => toggle('role', v)}
      />
    ),
    status: (
      <StatusOptions
        names={STATUSES}
        picked={filters.status}
        onToggle={(v) => toggle('status', v)}
        onAll={() => update((f) => ({ ...f, status: [] }))}
      />
    ),
  }
  const sections = [
    { key: 'loc', label: 'Location', wide: '', columns: true, startOpen: true },
    { key: 'genre', label: 'Genre', wide: 'two', columns: true, startOpen: true },
    { key: 'role', label: 'Roles Needed', wide: 'big', columns: false, startOpen: false },
    { key: 'status', label: 'Status', wide: '', columns: true, startOpen: false },
  ].map((section) => ({ ...section, count: filters[section.key].length, body: bodies[section.key] }))

  const startPath = user ? '/create-project' : '/register'
  let note = null
  if (list.status === 'error') {
    note = {
      title: 'Unable to Load Projects',
      text: 'We couldn’t retrieve projects right now. Please check your connection and try again.',
      action: <button type="button" className="site-button" onClick={list.reload}>Try Again</button>,
    }
  } else if (ready && projects.length === 0) {
    note = {
      title: 'No Projects Yet',
      text: 'Be the first to bring a film idea to FrameWork.',
      action: <Link to={startPath} className="site-button">Start a Project</Link>,
    }
  } else if (ready && found.length === 0) {
    note = {
      title: 'No projects match your filters.',
      text: 'Try adjusting your filters or search query.',
      action: <button type="button" className="site-button" onClick={clearAll}>Clear Filters</button>,
    }
  }

  const countLabel = ready && projects.length > 0 ? `${countText(found.length)} found` : ''
  const pageClass = ['explore-page', ready && found.length > perScreen && 'is-many'].filter(Boolean).join(' ')

  return (
    <div className={picked.length > 0 ? 'site explore has-chips' : 'site explore'} ref={pageRef}>
      <SiteHeader />
      <main className={pageClass}>
        <div className="explore-probe" aria-hidden="true" />

        <div className="explore-head">
          <h1>Explore Projects</h1>
          <div className="explore-head-side">
            <p>Discover film projects looking for talented collaborators like you.</p>
            {user?.role === 'creator' && <Link to="/create-project" className="site-button">Create Project</Link>}
          </div>
        </div>

        {openMenu && <div className="explore-shut" onClick={() => setOpenMenu(null)} />}
        <div className="explore-tools">
          <div className="explore-search">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#B4BABA" strokeWidth="2">
              <circle cx="7.5" cy="7.5" r="5.5" />
              <path d="M11.8 11.8L17 17" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              aria-label="Search projects"
              placeholder="Search by title, role, genre, or location..."
              value={filters.q}
              onChange={(e) => update((f) => ({ ...f, q: e.target.value }))}
            />
            {filters.q && (
              <button
                type="button"
                className="explore-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  update((f) => ({ ...f, q: '' }))
                  searchRef.current?.focus()
                }}
              >
                ×
              </button>
            )}
          </div>
          <button
            type="button"
            className="site-button site-button--line explore-filters-button"
            aria-haspopup="dialog"
            onClick={() => {
              setOpenMenu(null)
              setSheetOpen(true)
            }}
          >
            Filters
            <PickedCount n={picked.length} />
          </button>
          <FilterMenus sections={sections} open={openMenu} onOpen={setOpenMenu} />
          <span className="explore-count" aria-hidden="true">{countLabel}</span>
        </div>

        <div className="explore-chips">
          <span className="explore-count" aria-hidden="true">{countLabel}</span>
          {picked.map(({ key, name }) => (
            <button key={key + name} type="button" className="explore-chip" aria-label={`Remove ${name} filter`} onClick={() => toggle(key, name)}>
              {name}
              <b aria-hidden="true">×</b>
            </button>
          ))}
          {picked.length > 0 && (
            <button type="button" className="explore-clear" onClick={clearAll}>Clear All Filters</button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">{countLabel}</p>

        {list.status === 'loading' && (
          <ul className="explore-list" aria-busy="true" aria-label="Loading projects">
            {WAITING_CARDS.map((i) => (
              <li key={i}><ProjectCardWaiting /></li>
            ))}
          </ul>
        )}

        {ready && found.length > 0 && (
          <ul className={found.length < 3 ? 'explore-list is-few' : 'explore-list'}>
            {found.slice(0, limit).map((project, i) => (
              <li key={project.id}><ProjectCard project={project} eager={i < 3} /></li>
            ))}
          </ul>
        )}

        {ready && found.length > limit && (
          <div className="explore-more">
            <button type="button" className="site-button site-button--line" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              Load More Projects
            </button>
          </div>
        )}

        {note && (
          <div className="explore-note" role={list.status === 'error' ? 'alert' : 'status'}>
            <DirectorsChair />
            <div>
              <h2>{note.title}</h2>
              <p>{note.text}</p>
              {note.action}
            </div>
          </div>
        )}
      </main>
      <SiteFooter />

      {sheetOpen && (
        <FilterSheet
          sections={sections}
          viewText={`View ${countText(found.length, 'Project')}`}
          onClose={closeSheet}
          onClearAll={clearAll}
        />
      )}
    </div>
  )
}

export default ExploreProjects
