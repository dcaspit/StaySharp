import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  failed: boolean
}

/** Last line of defence: a crash shows a way out instead of a blank page. Stats live in storage and are untouched. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MorningDiff crashed', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-start justify-center gap-4 px-5 sm:px-8">
        <p className="text-sm font-medium text-faint">MorningDiff</p>
        <h1 className="font-serif text-3xl leading-snug font-medium tracking-tight text-ink">Something broke on this page.</h1>
        <p className="text-base leading-relaxed text-muted">
          Your streak and answers are saved. Reloading usually fixes it; if not, start again from Today.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn btn-secondary" href="/">
            Go to Today
          </a>
        </div>
      </main>
    )
  }
}
