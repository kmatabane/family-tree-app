import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import TreeView from './pages/TreeView'
import MemberProfile from './pages/MemberProfile'
import NotFound from './pages/NotFound'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import ConfirmSignUp from './pages/ConfirmSignUp'
import Layout from './components/Layout'
import AuthGuard from './components/AuthGuard'
import './App.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public auth routes — no layout chrome */}
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/confirm-sign-up" element={<ConfirmSignUp />} />

        {/* Tree — full-screen, no layout chrome */}
        <Route path="/tree" element={<AuthGuard><TreeView /></AuthGuard>} />

        {/* Everything else keeps the header/nav */}
        <Route
          path="/"
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route index element={<Home />} />
          <Route path="member/:id" element={<MemberProfile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
