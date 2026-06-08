import React, { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20s-7-4.35-9.2-8.8C1.15 7.85 3.25 4.5 6.8 4.5c2.05 0 3.42 1.12 4.2 2.1.78-.98 2.15-2.1 4.2-2.1 3.55 0 5.65 3.35 4 6.7C19 15.65 12 20 12 20Z" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4.2c-2.8 0-5 2.2-5 5v3.1l-1.4 2.4h13l-1.4-2.4V9.2c0-2.8-2.2-5-5-5Z" />
      <path d="M10.2 18.8h3.6M9.4 20.8h5.2" />
    </svg>
  )
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5.2 6.5h13.6c.95 0 1.7.75 1.7 1.7v7.6c0 .95-.75 1.7-1.7 1.7H9.4L5 20.2v-2.7h.2c-.95 0-1.7-.75-1.7-1.7V8.2c0-.95.75-1.7 1.7-1.7Z" />
      <path d="m5.2 8.2 6.8 4.55 6.8-4.55" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 12.2a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Z" />
      <path d="M4.8 20.1c.7-3.45 3.35-5.5 7.2-5.5s6.5 2.05 7.2 5.5" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z" />
      <path d="M19.4 13.4v-2.8l-2.1-.45a6.2 6.2 0 0 0-.7-1.65l1.15-1.8-2-2-1.8 1.15a6.2 6.2 0 0 0-1.65-.7L11.85 3h-2.8L8.6 5.15a6.2 6.2 0 0 0-1.65.7L5.15 4.7l-2 2 1.15 1.8a6.2 6.2 0 0 0-.7 1.65l-2.1.45v2.8l2.1.45c.17.58.4 1.13.7 1.65l-1.15 1.8 2 2 1.8-1.15c.52.3 1.07.53 1.65.7l.45 2.15h2.8l.45-2.15c.58-.17 1.13-.4 1.65-.7l1.8 1.15 2-2-1.15-1.8c.3-.52.53-1.07.7-1.65l2.1-.45Z" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.4 6.2H6.7c-.9 0-1.6.7-1.6 1.6v8.4c0 .9.7 1.6 1.6 1.6h3.7" />
      <path d="M14 8.2 17.8 12 14 15.8" />
      <path d="M17.5 12H9.8" />
    </svg>
  )
}

export default function Nav() {
  const { user, supabase, profile } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const menuRef = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    loadBadges()

    const channel = supabase
      .channel('nav-badges')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, loadBadges)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_messages' }, loadBadges)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, user.id])

  async function loadBadges() {
    const [{ count: notifCount }, { count: msgCount }] = await Promise.all([
      supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('read_at', null),
      supabase.from('private_messages').select('id', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
    ])
    setUnreadNotifications(notifCount || 0)
    setUnreadMessages(msgCount || 0)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setMenuOpen(false)
    navigate('/')
  }

  const initials = profile?.username?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'

  return (
    <nav className="nav">
      <span className="nav-logo" onClick={() => navigate('/comunidade')} style={{ cursor: 'pointer' }}>stylo</span>

      <div className="nav-tabs">
        <NavLink to="/comunidade" className={({ isActive }) => 'nav-tab' + (isActive ? ' active' : '')}>Feed</NavLink>
        <NavLink to="/armario" className={({ isActive }) => 'nav-tab' + (isActive ? ' active' : '')}>Armário</NavLink>
        <NavLink to="/outfits" className={({ isActive }) => 'nav-tab' + (isActive ? ' active' : '')}>Outfits</NavLink>
        <NavLink to="/wishlist" className={({ isActive }) => 'nav-tab' + (isActive ? ' active' : '')}>Wishlist</NavLink>
      </div>

      <div className="nav-right" ref={menuRef}>
        <NavLink to="/notificacoes" className={({ isActive }) => 'nav-icon-btn nav-badge-wrap' + (isActive ? ' active' : '')} title="Notificações" aria-label="Notificações">
          <BellIcon />
          {unreadNotifications > 0 && <span className="nav-badge">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
        </NavLink>
        <NavLink to="/likes" className={({ isActive }) => 'nav-icon-btn' + (isActive ? ' active' : '')} title="Outfits que gostei" aria-label="Outfits que gostei">
          <HeartIcon />
        </NavLink>
        <NavLink to="/mensagens" className={({ isActive }) => 'nav-icon-btn nav-badge-wrap' + (isActive ? ' active' : '')} title="Mensagens" aria-label="Mensagens">
          <MessageIcon />
          {unreadMessages > 0 && <span className="nav-badge">{unreadMessages > 9 ? '9+' : unreadMessages}</span>}
        </NavLink>
        <div className="avatar-btn" onClick={() => setMenuOpen(!menuOpen)}>
          {profile?.avatar_url
            ? <img src={profile.avatar_url} alt="perfil" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
            : <span>{initials}</span>
          }
        </div>

        {menuOpen && (
          <div className="profile-dropdown">
            <div className="dropdown-header">
              <div className="dropdown-avatar">
                {profile?.avatar_url
                  ? <img src={profile.avatar_url} alt="perfil" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                  : <span>{initials}</span>
                }
              </div>
              <div>
                <div className="dropdown-name">@{profile?.username || 'utilizadora'}</div>
                <div className="dropdown-email">{user?.email}</div>
              </div>
            </div>
            <div className="dropdown-divider" />
            <button className="dropdown-item" onClick={() => { navigate('/perfil'); setMenuOpen(false) }}>
              <span className="dropdown-item-icon"><UserIcon /></span> O meu perfil
            </button>
            <button className="dropdown-item" onClick={() => { navigate('/notificacoes'); setMenuOpen(false) }}>
              <span className="dropdown-item-icon"><BellIcon /></span> Notificações
              {unreadNotifications > 0 && <span className="dropdown-badge">{unreadNotifications}</span>}
            </button>
            <button className="dropdown-item" onClick={() => { navigate('/definicoes'); setMenuOpen(false) }}>
              <span className="dropdown-item-icon"><SettingsIcon /></span> Definições
            </button>
            <div className="dropdown-divider" />
            <button className="dropdown-item danger" onClick={handleLogout}>
              <span className="dropdown-item-icon"><LogoutIcon /></span> Sair
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
