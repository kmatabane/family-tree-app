import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import TreeView from './pages/TreeView'
import MemberProfile from './pages/MemberProfile'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'
import './App.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="tree" element={<TreeView />} />
          <Route path="member/:id" element={<MemberProfile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
