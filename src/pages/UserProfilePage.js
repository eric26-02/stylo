import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth, useToast } from '../App'
import ProfileStats from '../components/ProfileStats'
import FollowListModal from '../components/FollowListModal'
import Modal from '../components/Modal'
import { createNotification } from '../lib/notifications'

export default function UserProfilePage() {
  const { username } = useParams()
  const { user, supabase } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [profileData, setProfileData] = useState(null)
  const [outfits, setOutfits] = useState([])
  const [stats, setStats] = useState({ outfits: 0, followers: 0, following: 0 })
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [followLoading, setFollowLoading] = useState(false)
  const [followModal, setFollowModal] = useState(null)
  const [selectedOutfit, setSelectedOutfit] = useState(null)

  useEffect(() => { loadProfile() }, [username])

  async function loadProfile() {
    const { data: prof } = await supabase.from('profiles').select('*').eq('username', username).single()
    if (!prof) { navigate('/comunidade'); return }
    setProfileData(prof)

    const [outfitsRes, followersRes, followingRes, isFollowingRes] = await Promise.all([
      supabase.from('outfits').select('*').eq('user_id', prof.id).eq('is_public', true).order('created_at', { ascending: false }),
      supabase.from('follows').select('id').eq('following_id', prof.id),
      supabase.from('follows').select('id').eq('follower_id', prof.id),
      supabase.from('follows').select('id').eq('follower_id', user.id).eq('following_id', prof.id),
    ])
    setOutfits(outfitsRes.data || [])
    setStats({ outfits: outfitsRes.data?.length || 0, followers: followersRes.data?.length || 0, following: followingRes.data?.length || 0 })
    setIsFollowing((isFollowingRes.data?.length || 0) > 0)
    setLoading(false)
  }

  async function toggleFollow() {
    if (profileData.id === user.id) return
    setFollowLoading(true)
    if (isFollowing) {
      await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', profileData.id)
      setStats(s => ({ ...s, followers: Math.max(0, s.followers - 1) }))
      setIsFollowing(false)
      showToast('Deixaste de seguir @' + username, 'info')
    } else {
      await supabase.from('follows').insert({ follower_id: user.id, following_id: profileData.id })
      setStats(s => ({ ...s, followers: s.followers + 1 }))
      setIsFollowing(true)
      await createNotification(supabase, { userId: profileData.id, actorId: user.id, type: 'follow' })
      showToast('Estás a seguir @' + username + '!', 'success')
    }
    setFollowLoading(false)
  }

  if (loading) return <div className="loading">A carregar perfil...</div>
  if (!profileData) return null

  const isOwnProfile = profileData.id === user.id

  return (
    <div>
      <button className="btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: 24 }}>← Voltar</button>

      <div className="profile-header">
        <div className="profile-avatar-wrap">
          <div className="profile-avatar-large" style={{ cursor: 'default' }}>
            {profileData.avatar_url
              ? <img src={profileData.avatar_url} alt="perfil" />
              : <span>{profileData.username?.charAt(0).toUpperCase()}</span>
            }
          </div>
        </div>

        <div className="profile-info">
          <div className="profile-username">@{profileData.username}</div>
          {profileData.bio && <div className="profile-bio">{profileData.bio}</div>}
          <ProfileStats
            stats={stats}
            onOpenFollowers={() => setFollowModal('followers')}
            onOpenFollowing={() => setFollowModal('following')}
          />
          {!isOwnProfile && (
            <button
              className={isFollowing ? 'btn-secondary' : 'btn-primary'}
              onClick={toggleFollow}
              disabled={followLoading}
              style={{ marginTop: 12 }}
            >
              {followLoading ? '...' : isFollowing ? 'A seguir ✓' : '+ Seguir'}
            </button>
          )}
          {isOwnProfile && (
            <button className="btn-secondary" onClick={() => navigate('/definicoes')} style={{ marginTop: 12 }}>
              Editar perfil
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <div className="section-title">Outfits de @{profileData.username}</div>
        {outfits.length === 0
          ? <div className="empty-state"><h3>Ainda sem outfits públicos</h3></div>
          : (
            <div className="profile-outfits-grid">
              {outfits.map(o => (
                <div key={o.id} className="profile-outfit-thumb" onClick={() => setSelectedOutfit(o)}>
                  {o.image_url
                    ? <img src={o.image_url} alt={o.name} />
                    : <div className="thumb-placeholder">+</div>
                  }
                  <div className="thumb-overlay">
                    <span>{o.name}</span>
                    <span style={{ fontSize: 11, opacity: 0.8 }}>{o.occasion}</span>
                    <span className="thumb-likes">♥ {o.likes_count || 0}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        }
      </div>

      {followModal && (
        <FollowListModal
          userId={profileData.id}
          type={followModal}
          username={profileData.username}
          onClose={() => setFollowModal(null)}
        />
      )}

      {selectedOutfit && (
        <Modal title={selectedOutfit.name} onClose={() => setSelectedOutfit(null)}>
          <div className="feed-outfit-detail">
            <div className="feed-detail-image">
              {selectedOutfit.image_url
                ? <img src={selectedOutfit.image_url} alt={selectedOutfit.name} />
                : <div className="social-placeholder">{selectedOutfit.name?.charAt(0) || 'S'}</div>
              }
            </div>
            <div className="outfit-detail-meta">
              <span className="outfit-tag">{selectedOutfit.occasion || 'Outfit'}</span>
              <span className="outfit-tag">♥ {selectedOutfit.likes_count || 0} likes</span>
            </div>
            {selectedOutfit.description && <p className="outfit-detail-description">{selectedOutfit.description}</p>}
          </div>
        </Modal>
      )}
    </div>
  )
}
