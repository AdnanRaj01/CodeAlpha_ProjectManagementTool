import { Component } from 'react';

// Catches unexpected rendering errors, so one bug never leaves the user with a blank white page
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected UI error:', error, info?.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="max-w-md text-slate-500 dark:text-slate-400">
          An unexpected error happened. Your data is safe. Please reload the page.
        </p>
        <div className="flex gap-3">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
          <a href="/" className="btn-secondary">Go to home</a>
        </div>
      </div>
    );
  }
}