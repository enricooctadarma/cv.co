import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import Feedback from './components/Feedback'
import Layout from './components/Layout'
import RouteLoader, { PageLoader } from './components/PageLoader'
import RequireAuth from './components/RequireAuth'
import { Dashboard, Welcome } from './pages/Home'
import { usePrefs } from './store/usePrefs'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'

const EditorPage = lazy(() => import('./pages/EditorPage'))
const LetterPage = lazy(() => import('./pages/LetterPage'))
const TopUpPage = lazy(() => import('./pages/TopUpPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const ReportPage = lazy(() => import('./pages/ReportPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))

const load = (page: ReactNode) => (
  <Suspense fallback={<PageLoader />}>{page}</Suspense>
)

export default function App() {
  const theme = usePrefs((s) => s.theme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <BrowserRouter>
      <Routes>
        <Route index element={<Welcome />} />
        <Route path="privasi" element={<PrivacyPage />} />
        <Route path="syarat" element={<TermsPage />} />
        <Route path="admin" element={<RequireAuth>{load(<AdminPage />)}</RequireAuth>} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="cv/:id" element={load(<EditorPage />)} />
          <Route path="surat/:id" element={load(<LetterPage />)} />
          <Route path="token" element={load(<TopUpPage />)} />
          <Route path="lapor" element={load(<ReportPage />)} />
          <Route path="akun" element={load(<AccountPage />)} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
      <RouteLoader />
      <Feedback />
    </BrowserRouter>
  )
}