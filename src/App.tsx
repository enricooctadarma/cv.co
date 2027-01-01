import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import { Dashboard, Welcome } from './pages/Home'

const EditorPage = lazy(() => import('./pages/EditorPage'))
const LetterPage = lazy(() => import('./pages/LetterPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))

const load = (page: ReactNode) => (
  <Suspense fallback={<p className="p-10 text-center text-sm text-slate-500">Memuat...</p>}>{page}</Suspense>
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route index element={<Welcome />} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="cv" element={load(<EditorPage />)} />
          <Route path="surat" element={load(<LetterPage />)} />
          <Route path="akun" element={load(<AccountPage />)} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}