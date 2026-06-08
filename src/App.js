import React, { createContext, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import './index.css'

import Nav from './components/Nav'
import Toast from './components/Toast'
import AuthPage from './pages/AuthPage'
import WardrobePage from './pages/WardrobePage'
import OutfitsPage from './pages/OutfitsPage'
import CommunityPage from './pages/CommunityPage'
import WishlistPage from './pages/WishlistPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import UserProfilePage from './pages/UserProfilePage'
import LikedOutfitsPage from './pages/LikedOutfitsPage'
import MessagesPage from './pages/MessagesPage'
import NotificationsPage from './pages/NotificationsPage'

export const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)
export const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

function App() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) loadProfile(session.user.id)
      else setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) loadProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function loadProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
  }

  function showToast(message, type = 'info') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  if (loading) return <div className="loading">A carregar...</div>

  return (
    <AuthContext.Provider value={{ user, supabase, profile, reloadProfile: () => loadProfile(user.id) }}>
      <ToastContext.Provider value={{ showToast }}>
        <BrowserRouter>
          {!user ? (
            <AuthPage />
          ) : (
            <div className="app-layout">
              <Nav />
              <main className="page-content">
                <Routes>
                  <Route path="/" element={<Navigate to="/comunidade" replace />} />
                  <Route path="/armario" element={<WardrobePage />} />
                  <Route path="/outfits" element={<OutfitsPage />} />
                  <Route path="/comunidade" element={<CommunityPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/perfil" element={<ProfilePage />} />
                  <Route path="/definicoes" element={<SettingsPage />} />
                  <Route path="/likes" element={<LikedOutfitsPage />} />
                  <Route path="/mensagens" element={<MessagesPage />} />
                  <Route path="/notificacoes" element={<NotificationsPage />} />
                  <Route path="/utilizador/:username" element={<UserProfilePage />} />
                  <Route path="*" element={<Navigate to="/comunidade" replace />} />
                </Routes>
              </main>
              {toast && <Toast message={toast.message} type={toast.type} />}
            </div>
          )}
        </BrowserRouter>
      </ToastContext.Provider>
    </AuthContext.Provider>
  )
}

export default App
