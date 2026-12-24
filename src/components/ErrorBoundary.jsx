import { Component } from 'react'
import { ProblemPage } from './site/ProblemPage'

/** Shows a page with a way out when any other page crashes */
class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught error intercepted by ErrorBoundary:', error, errorInfo)
    document.title = 'Something Went Wrong | FrameWork'
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <ProblemPage title="Something went wrong" text="FrameWork ran into a problem. Loading the page again usually helps.">
        <button type="button" className="site-button" onClick={() => window.location.reload()}>Reload Page</button>
        {/* Not a Link: Home has to start afresh */}
        <a href="/" className="site-button site-button--line">Go Home</a>
      </ProblemPage>
    )
  }
}

export default ErrorBoundary
