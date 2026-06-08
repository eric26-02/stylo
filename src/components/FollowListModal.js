import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import Modal from './Modal'

export default function FollowListModal({ userId, type, username, onClose }) {
  const { supabase } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const title = type === 'followers'
    ? `Seguidores de @${username}`
    : `@${username} segue`

  useEffect(() => {
    loadUsers()
  }, [userId, type])

  async function loadUsers() {
    setLoading(true)
    const { data: follows } = await supabase
      .from('follows')
      .select('follower_id, following_id, created_at')
      .eq(type === 'followers' ? 'following_id' : 'follower_id', userId)
      .order('created_at', { ascending: false })

    const ids = (follows || []).map(row => type === 'followers' ? row.follower_id : row.following_id)
    if (ids.length === 0) {
      setUsers([])
      setLoading(false)
      return
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio')
      .in('id', ids)

    const byId = Object.fromEntries((profiles || []).map(person => [person.id, person]))
    setUsers(ids.map(id => byId[id]).filter(Boolean))
    setLoading(false)
  }

  function openProfile(targetUsername) {
    onClose()
    navigate(`/utilizador/${targetUsername}`)
  }

  return (
    <Modal title={title} onClose={onClose} className="follow-list-modal">
      {loading && <div className="loading" style={{ padding: '32px 0' }}>A carregar...</div>}

      {!loading && users.length === 0 && (
        <div className="follow-list-empty">
          {type === 'followers' ? 'Ainda sem seguidores' : 'Ainda não segue ninguém'}
        </div>
      )}

      <div className="follow-list">
        {users.map(person => (
          <button key={person.id} className="follow-list-item" onClick={() => openProfile(person.username)}>
            <span className="follow-list-avatar">
              {person.avatar_url
                ? <img src={person.avatar_url} alt="" />
                : <span>{person.username?.charAt(0).toUpperCase()}</span>
              }
            </span>
            <span className="follow-list-copy">
              <strong>@{person.username}</strong>
              {person.bio && <small>{person.bio}</small>}
            </span>
            <span className="follow-list-arrow">→</span>
          </button>
        ))}
      </div>
    </Modal>
  )
}
