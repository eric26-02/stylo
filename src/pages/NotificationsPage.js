import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { notificationCopy } from '../lib/notifications'

export default function NotificationsPage() {
  const { user, supabase } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [setupMissing, setSetupMissing] = useState(false)

  useEffect(() => { loadNotifications() }, [])

  useEffect(() => {
    const channel = supabase
      .channel('notifications-page')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        loadNotifications()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, user.id])

  async function loadNotifications() {
    setLoading(true)
    const { data, error } = await supabase
      .from('notifications')
      .select('*, outfit:outfits(name, image_url)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(80)

    if (error) {
      setSetupMissing(true)
      setNotifications([])
      setLoading(false)
      return
    }

    const actorIds = [...new Set((data || []).map(item => item.actor_id).filter(Boolean))]
    let actorsById = {}
    if (actorIds.length > 0) {
      const { data: actors } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', actorIds)
      actorsById = Object.fromEntries((actors || []).map(actor => [actor.id, actor]))
    }

    setSetupMissing(false)
    setNotifications((data || []).map(item => ({ ...item, actor: actorsById[item.actor_id] || null })))
    setLoading(false)
  }

  async function markRead(notification) {
    if (!notification.read_at) {
      await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', notification.id)
      setNotifications(prev => prev.map(item => item.id === notification.id ? { ...item, read_at: new Date().toISOString() } : item))
    }
    openNotification(notification)
  }

  async function markAllRead() {
    const unread = notifications.filter(item => !item.read_at)
    if (unread.length === 0) return
    await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null)
    setNotifications(prev => prev.map(item => ({ ...item, read_at: item.read_at || new Date().toISOString() })))
  }

  function openNotification(notification) {
    if (notification.type === 'follow' && notification.actor?.username) {
      navigate(`/utilizador/${notification.actor.username}`)
      return
    }
    if (notification.type === 'like') {
      navigate('/likes')
      return
    }
    if (notification.type === 'message') {
      navigate('/mensagens')
    }
  }

  const unreadCount = notifications.filter(item => !item.read_at).length

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Notificações</div>
          <div className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} por ler` : 'Estás em dia'}
          </div>
        </div>
        {unreadCount > 0 && (
          <button className="btn-secondary" onClick={markAllRead}>Marcar tudo como lido</button>
        )}
      </div>

      {loading && <div className="loading">A carregar notificações...</div>}

      {!loading && setupMissing && (
        <div className="empty-state">
          <h3>Ativa as notificações</h3>
          <p>Corre a atualização v5 do supabase-schema.sql no SQL Editor do Supabase.</p>
        </div>
      )}

      {!loading && !setupMissing && notifications.length === 0 && (
        <div className="empty-state">
          <h3>Sem notificações</h3>
          <p>Quando alguém te seguir, der like ou enviar mensagem, aparece aqui.</p>
        </div>
      )}

      <div className="notifications-list">
        {notifications.map(notification => {
          const copy = notificationCopy(notification)
          return (
            <button
              key={notification.id}
              className={'notification-item' + (notification.read_at ? '' : ' unread')}
              onClick={() => markRead(notification)}
            >
              <span className="notification-avatar">
                {notification.actor?.avatar_url
                  ? <img src={notification.actor.avatar_url} alt="" />
                  : <span>{notification.actor?.username?.charAt(0).toUpperCase() || '?'}</span>
                }
              </span>
              <span className="notification-copy">
                <strong>{copy.title}</strong>
                <span>{copy.body}</span>
                <small>{formatDate(notification.created_at)}</small>
              </span>
              {notification.outfit?.image_url && (
                <span className="notification-thumb">
                  <img src={notification.outfit.image_url} alt="" />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Agora'
  if (diffMins < 60) return `Há ${diffMins} min`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `Há ${diffHours}h`
  return date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' })
}
