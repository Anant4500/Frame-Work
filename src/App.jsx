import { useEffect } from 'react'
import { BrowserRouter, matchPath, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import { usePageTitle } from './hooks/usePageTitle'
import { AccountProblem } from './components/auth/AccountProblem'
import HomePage from './pages/HomePage'
import ExploreProjects from './pages/ExploreProjects'
import MarketplacePage from './pages/MarketplacePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import TeamChatPage from './pages/TeamChatPage'
import CreateProjectPage from './pages/CreateProjectPage'
import ProfilePage from './pages/ProfilePage'
import PublicProfilePage from './pages/PublicProfilePage'
import MyProjectsPage from './pages/MyProjectsPage'
import NotificationsPage from './pages/NotificationsPage'
import NotFoundPage from './pages/NotFoundPage'
import ErrorBoundary from './components/ErrorBoundary'

/**
 * The page at an address. Each brings its own header, <main> and footer.
 * Like the router, ignores letter case and a closing slash ("/Explore/" opens Explore).
 */
function pageAt(pathname) {
  switch (pathname.toLowerCase().replace(/\/+$/, '') || '/') {
    case '/':
      return <HomePage />
    case '/explore':
      return <ExploreProjects />
    case '/my-projects':
      return <MyProjectsPage />
    case '/create-project':
      return <CreateProjectPage />
    case '/profile':
      return <ProfilePage />
    case '/notifications':
      return <NotificationsPage />
    case '/login':
      return <LoginPage />
    case '/register':
      return <RegisterPage />
    case '/forgot-password':
      return <ForgotPasswordPage />
    case '/reset-password':
      return <ResetPasswordPage />
    case '/marketplace':
      return <MarketplacePage />
  }
  const chat = matchPath('/project/:id/team-chat', pathname)
  if (chat) return <TeamChatPage id={chat.params.id} />
  const project = matchPath('/project/:id', pathname)
  if (project) return <ProjectDetailPage id={project.params.id} />
  const person = matchPath('/profile/:id', pathname)
  if (person) return <PublicProfilePage id={person.params.id} />
  return <NotFoundPage />
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function AppContent() {
  const location = useLocation()
  const { loading, authStatus, passwordRecovery } = useAuth()

  usePageTitle(loading ? 'Loading | FrameWork' : null)

  // 1. Show loading screen while restoring Supabase session or retrying profile
  if (loading) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-4">
          <svg className="w-8 h-8 animate-spin text-white/60 motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
          </svg>
          <span className="sr-only">Loading FrameWork...</span>
        </div>
      </div>
    )
  }

  // 2. Logged in, but the profile could not be loaded or is not there
  if (authStatus === 'profile-error' || authStatus === 'profile-missing') return <AccountProblem status={authStatus} />

  // 3. A reset link only gives access to the new password form, whichever page it opened
  if (passwordRecovery && authStatus === 'authenticated') return <ResetPasswordPage />

  // 4. The page itself
  return (
    <>
      <ScrollToTop />
      {pageAt(location.pathname)}
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
