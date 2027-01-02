import { Component, type ReactNode } from 'react'
import { usePrefs } from '../store/usePrefs'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })

  render() {
    if (!this.state.failed) return this.props.children
    const id = usePrefs.getState().lang === 'id'
    return (
      <div role="alert" className="grid min-h-screen place-items-center bg-slate-100 p-6 text-center text-slate-800">
        <div className="space-y-3">
          <h1 className="text-xl font-bold">{id ? 'Halaman gagal dimuat' : 'This page failed to load'}</h1>
          <p className="text-sm text-slate-500">{id ? 'Muat ulang untuk mengambil versi terbaru.' : 'Reload to get the latest version.'}</p>
          <button type="button" onClick={() => location.reload()} className="rounded-xl bg-teal-700 px-6 py-3 font-medium text-white">{id ? 'Muat ulang' : 'Reload'}</button>
        </div>
      </div>
    )
  }
}