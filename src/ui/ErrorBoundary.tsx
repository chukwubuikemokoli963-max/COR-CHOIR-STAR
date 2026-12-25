import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <div role="alert" className="notice">
        <h1>Something went wrong</h1>
        <a href="/">Reload home</a>
      </div>
    }
    return this.props.children
  }
}
