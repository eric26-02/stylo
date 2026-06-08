import React, { useState, useEffect } from 'react'
import { useAuth, useToast } from '../App'
import { useNavigate } from 'react-router-dom'
import ProfileStats from '../components/ProfileStats'
import FollowListModal from '../components/FollowListModal'
import Modal from '../components/Modal'

export default function ProfilePage() {
  const { user, supabase, profile, reloadProfile } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [outfits, setOutfits] = useState([])
  const [stats, setStats] = useState({ clothes: 0, outfits: 0, followers: 0, following: 0 })
  const [loading, setLoading] = useState(true)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [followModal, setFollowModal] = useState(null)
  const [selectedOutfit, setSelectedOutfit] = useState(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [outfitsRes, clothesRes, followersRes, followingRes] = await Promise.all([
      supabase.from('outfits').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('clothes').select('id').eq('user_id', user.id),
      supabase.from('follows').select('id').eq('following_id', user.id),
      supabase.from('follows').select('id').eq('follower_id', user.id),
    ])
    setOutfits(outfitsRes.data || [])
    setStats({
      clothes: clothesRes.data?.length || 0,
      outfits: outfitsRes.data?.length || 0,
      followers: followersRes.data?.length || 0,
      following: followingRes.data?.length || 0,
    })
    setLoading(false)
  }

  async function handleAvatarChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setAvatarPreview(URL.createObjectURL(file))
    setUploadingAvatar(true)

    const ext = file.name.split('.').pop()
    const path = `${user.id}/avatar.${ext}`
    const { error: uploadError } = await supabase.storage.from('stylo-images').upload(path, file, { upsert: true })
    if (uploadError) { showToast('Erro ao carregar foto', 'error'); setUploadingAvatar(false); return }
    const { data: urlData } = supabase.storage.from('stylo-images').getPublicUrl(path)
    await supabase.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', user.id)
    await reloadProfile()
    showToast('Foto de perfil atualizada!', 'success')
    setUploadingAvatar(false)
  }

  if (loading) return <div className="loading">A carregar...</div>

  return (
    <div>
      <div className="profile-header">
        <div className="profile-avatar-wrap">
          <div className="profile-avatar-large" onClick={() => document.getElementById('avatar-input').click()}>
            {(avatarPreview || profile?.avatar_url)
              ? <img src={avatarPreview || profile.avatar_url} alt="perfil" />
              : <span>{profile?.username?.charAt(0).toUpperCase()}</span>
            }
            <div className="avatar-overlay">{uploadingAvatar ? '...' : '+'}</div>
          </div>
          <input id="avatar-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
        </div>

        <div className="profile-info">
          <div className="profile-username">@{profile?.username}</div>
          {profile?.bio && <div className="profile-bio">{profile.bio}</div>}
          <ProfileStats
            stats={stats}
            onOpenFollowers={() => setFollowModal('followers')}
            onOpenFollowing={() => setFollowModal('following')}
          />
          <button className="btn-secondary" onClick={() => navigate('/definicoes')} style={{ marginTop: 12 }}>
            Editar perfil
          </button>
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <div className="section-title">Os meus outfits</div>
        {outfits.length === 0
          ? <div className="empty-state"><h3>Ainda sem outfits</h3><p>Cria o teu primeiro look!</p></div>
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
                    {o.is_public ? <span className="thumb-tag">Público</span> : <span className="thumb-tag private">Privado</span>}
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
          userId={user.id}
          type={followModal}
          username={profile?.username}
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
              <span className="outfit-tag">{selectedOutfit.is_public ? 'Público' : 'Privado'}</span>
              <span className="outfit-tag">♥ {selectedOutfit.likes_count || 0} likes</span>
            </div>
            {selectedOutfit.description && <p className="outfit-detail-description">{selectedOutfit.description}</p>}
          </div>
        </Modal>
      )}
    </div>
  )
}
