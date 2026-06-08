import React, { useEffect, useState } from 'react'
import { useAuth, useToast } from '../App'
import Modal from '../components/Modal'
import { demoOutfits } from '../data/demoCommunity'

export default function LikedOutfitsPage() {
  const { user, supabase } = useAuth()
  const { showToast } = useToast()
  const [likes, setLikes] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOutfit, setSelectedOutfit] = useState(null)
  const [removingId, setRemovingId] = useState(null)

  useEffect(() => { loadLikes() }, [])

  async function loadLikes() {
    setLoading(true)
    const { data } = await supabase
      .from('likes')
      .select('id, created_at, outfit_id, outfits(*, profiles(username, avatar_url), outfit_pieces(*, clothes(*)))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    let storedDemoLikes = []
    try {
      storedDemoLikes = JSON.parse(localStorage.getItem(`stylo-demo-likes-${user.id}`) || '[]')
    } catch {
      storedDemoLikes = []
    }

    const demoLikes = storedDemoLikes
      .map(like => {
        const outfitId = typeof like === 'string' ? like : like.outfit_id
        const outfit = demoOutfits.find(item => item.id === outfitId)
        if (!outfit) return null
        return {
          id: `demo-like-${outfit.id}`,
          outfit_id: outfit.id,
          created_at: typeof like === 'string' ? outfit.created_at : like.created_at,
          outfits: outfit,
          is_demo: true,
        }
      })
      .filter(Boolean)

    setLikes([...(data || []).filter(like => like.outfits), ...demoLikes])
    setLoading(false)
  }

  async function removeLike(like, e) {
    e?.stopPropagation()
    setRemovingId(like.id)

    if (like.is_demo) {
      const stored = JSON.parse(localStorage.getItem(`stylo-demo-likes-${user.id}`) || '[]')
      const next = stored.filter(item => (typeof item === 'string' ? item : item.outfit_id) !== like.outfit_id)
      localStorage.setItem(`stylo-demo-likes-${user.id}`, JSON.stringify(next))
      setLikes(prev => prev.filter(item => item.id !== like.id))
      showToast('Like removido', 'info')
      setRemovingId(null)
      return
    }

    const { error } = await supabase.from('likes').delete().eq('id', like.id)
    if (error) {
      showToast('Não foi possível remover o like', 'error')
    } else {
      setLikes(prev => prev.filter(item => item.id !== like.id))
      showToast('Like removido', 'info')
    }
    setRemovingId(null)
  }

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Outfits que gostei</div>
          <div className="page-subtitle">{likes.length} guardados por like</div>
        </div>
      </div>

      {loading && <div className="loading">A carregar likes...</div>}

      {!loading && likes.length === 0 && (
        <div className="empty-state">
          <h3>Ainda não deste like a outfits</h3>
          <p>Quando deres like no feed, aparecem aqui.</p>
        </div>
      )}

      <div className="outfits-grid">
        {likes.map(like => {
          const outfit = like.outfits
          const pieces = outfit.outfit_pieces || []
          return (
            <div key={like.id} className="card outfit-card liked-card" onClick={() => setSelectedOutfit(outfit)}>
              <div className="outfit-preview">
                {outfit.image_url
                  ? <img src={outfit.image_url} alt={outfit.name} />
                  : <div className="outfit-preview-placeholder">+</div>
                }
                <button
                  className="liked-remove-btn"
                  onClick={(e) => removeLike(like, e)}
                  disabled={removingId === like.id}
                  aria-label="Remover like"
                >
                  {removingId === like.id ? '...' : '♥'}
                </button>
              </div>
              <div className="outfit-meta">
                <div className="outfit-name">{outfit.name}</div>
                <div className="outfit-tags">
                  <span className="outfit-tag">{outfit.occasion || 'Outfit'}</span>
                  <span className="outfit-tag">@{outfit.profiles?.username || 'stylo'}</span>
                  <span className="outfit-tag">♥ {outfit.likes_count || 0}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {selectedOutfit && (
        <Modal title={selectedOutfit.name} onClose={() => setSelectedOutfit(null)} className="outfit-detail-modal">
          <div className="outfit-detail">
            <div className="outfit-detail-hero">
              <div className="outfit-detail-preview">
                {selectedOutfit.image_url
                  ? <img src={selectedOutfit.image_url} alt={selectedOutfit.name} />
                  : <div className="outfit-preview-placeholder">+</div>
                }
              </div>
              <div className="outfit-detail-summary">
                <div className="outfit-detail-meta">
                  <span className="outfit-tag">{selectedOutfit.occasion || 'Outfit'}</span>
                  <span className="outfit-tag">@{selectedOutfit.profiles?.username || 'stylo'}</span>
                  <span className="outfit-tag">♥ {selectedOutfit.likes_count || 0}</span>
                </div>
                {selectedOutfit.description && <p className="outfit-detail-description">{selectedOutfit.description}</p>}
                <div className="outfit-detail-count">
                  <strong>{selectedOutfit.outfit_pieces?.length || 0}</strong>
                  <span>{(selectedOutfit.outfit_pieces?.length || 0) === 1 ? 'peça usada' : 'peças usadas'}</span>
                </div>
              </div>
            </div>

            <div className="outfit-detail-pieces">
              {(selectedOutfit.outfit_pieces || []).map(piece => {
                const cloth = piece.clothes
                return (
                  <div key={piece.id} className="outfit-detail-piece">
                    <div className="outfit-detail-piece-img">
                      {cloth?.image_url ? <img src={cloth.image_url} alt={cloth.name} /> : <span>{cloth?.name?.charAt(0) || '?'}</span>}
                    </div>
                    <div className="outfit-detail-piece-info">
                      <div className="outfit-detail-piece-name">{cloth?.name || 'Peça'}</div>
                      <div className="outfit-detail-piece-sub">{[cloth?.category, cloth?.brand, cloth?.color].filter(Boolean).join(' · ') || 'Sem detalhes'}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
