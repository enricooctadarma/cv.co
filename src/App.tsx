import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import EditorPage from './pages/EditorPage'
import LetterPage from './pages/LetterPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<EditorPage />} />
          <Route path="surat" element={<LetterPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}