import React, { useState, useEffect } from 'react'
import { useAuth, useToast } from '../App'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'
import { demoCreators, demoFeedFor, demoOutfits } from '../data/demoCommunity'
import { createNotification } from '../lib/notifications'

export default function CommunityPage() {
  const { user, supabase, profile } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [outfits, setOutfits] = useState([])
  const [loading, setLoading] = useState(true)
  const [likes, setLikes] = useState({})
  const [filter, setFilter] = useState('for-you')
  const [selectedOutfit, setSelectedOutfit] = useState(null)
  const [selectedDemoProfile, setSelectedDemoProfile] = useState(null)
  const [messageOutfit, setMessageOutfit] = useState(null)
  const [messageText, setMessageText] = useState('')
  const [demoFollowing, setDemoFollowing] = useState({})
  const [taste, setTaste] = useState({})

  useEffect(() => { loadCommunity() }, [filter, taste])

  function getDemoLikes() {
    try {
      return JSON.parse(localStorage.getItem(`stylo-demo-likes-${user.id}`) || '[]')
    } catch {
      return []
    }
  }

  function getDemoLikeMap() {
    return getDemoLikes().reduce((acc, like) => {
      const outfitId = typeof like === 'string' ? like : like.outfit_id
      if (outfitId) acc[outfitId] = true
      return acc
    }, {})
  }

  function saveDemoLike(outfitId, liked) {
    const current = getDemoLikes()
    const withoutOutfit = current.filter(like => (typeof like === 'string' ? like : like.outfit_id) !== outfitId)
    const next = liked
      ? [{ outfit_id: outfitId, created_at: new Date().toISOString() }, ...withoutOutfit]
      : withoutOutfit
    localStorage.setItem(`stylo-demo-likes-${user.id}`, JSON.stringify(next.slice(0, 100)))
  }

  async function loadCommunity() {
    setLoading(true)
    let query = supabase
      .from('outfits')
      .select('*, profiles(username, avatar_url), outfit_pieces(*, clothes(*))')
      .eq('is_public', true)
      .order(filter === 'trending' ? 'likes_count' : 'created_at', { ascending: false })
      .limit(60)

    if (filter === 'following') {
      const { data: follows } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', user.id)

      const ids = follows?.map(f => f.following_id) || []
      if (ids.length === 0) {
        setOutfits(rankDemoFeed(demoFeedFor(filter)))
        setLikes(getDemoLikeMap())
        setLoading(false)
        return
      }
      query = query.in('user_id', ids)
    }

    const { data } = await query
    const realFeed = data || []
    const demoFeed = rankDemoFeed(demoFeedFor(filter))
    setOutfits([...realFeed, ...demoFeed.slice(0, Math.max(0, 18 - realFeed.length))])

    const nextLikes = getDemoLikeMap()
    if (realFeed.length > 0) {
      const ids = realFeed.map(o => o.id)
      const { data: likeData } = await supabase
        .from('likes')
        .select('outfit_id')
        .eq('user_id', user.id)
        .in('outfit_id', ids)

      likeData?.forEach(l => { nextLikes[l.outfit_id] = true })
    }
    setLikes(nextLikes)
    setLoading(false)
  }

  function rankDemoFeed(feed) {
    if (filter === 'trending') return [...feed].sort((a, b) => b.likes_count - a.likes_count)
    return [...feed].sort((a, b) => (taste[b.vibe] || 0) - (taste[a.vibe] || 0))
  }

  async function toggleLike(outfit, e) {
    e?.stopPropagation()
    const alreadyLiked = likes[outfit.id]
    const nextLiked = !alreadyLiked

    setLikes(prev => ({ ...prev, [outfit.id]: nextLiked }))
    setOutfits(prev => prev.map(o => o.id === outfit.id
      ? { ...o, likes_count: Math.max(0, (o.likes_count || 0) + (nextLiked ? 1 : -1)) }
      : o
    ))
    if (nextLiked && outfit.vibe) setTaste(prev => ({ ...prev, [outfit.vibe]: (prev[outfit.vibe] || 0) + 1 }))

    if (outfit.is_demo) {
      saveDemoLike(outfit.id, nextLiked)
      return
    }

    if (alreadyLiked) {
      const { error } = await supabase.from('likes').delete().eq('user_id', user.id).eq('outfit_id', outfit.id)
      if (error) revertLike(outfit.id, alreadyLiked)
    } else {
      const { error } = await supabase.from('likes').insert({ user_id: user.id, outfit_id: outfit.id })
      if (error) {
        revertLike(outfit.id, alreadyLiked)
      } else if (outfit.user_id && outfit.user_id !== user.id) {
        await createNotification(supabase, {
          userId: outfit.user_id,
          actorId: user.id,
          type: 'like',
          outfitId: outfit.id,
        })
      }
    }
  }

  function revertLike(outfitId, wasLiked) {
    setLikes(prev => ({ ...prev, [outfitId]: wasLiked }))
    setOutfits(prev => prev.map(o => o.id === outfitId
      ? { ...o, likes_count: Math.max(0, (o.likes_count || 0) + (wasLiked ? 1 : -1)) }
      : o
    ))
    showToast('Não foi possível atualizar o like', 'error')
  }

  function openProfile(outfit) {
    if (outfit.is_demo) {
      setSelectedDemoProfile(demoCreators.find(c => c.username === outfit.profiles?.username))
      return
    }
    navigate(`/utilizador/${outfit.profiles?.username}`)
  }

  function openMessage(outfit) {
    setSelectedOutfit(null)
    setMessageOutfit(outfit)
    setMessageText(`Ola! Adorei o outfit "${outfit.name}". Onde compraste a camisa?`)
  }

  async function sendPrivateMessage() {
    if (!messageText.trim()) return

    if (messageOutfit?.is_demo) {
      const key = `stylo-demo-messages-${user.id}`
      let stored = []
      try {
        stored = JSON.parse(localStorage.getItem(key) || '[]')
      } catch {
        stored = []
      }
      stored.unshift({
        id: `demo-message-${Date.now()}`,
        text: messageText.trim(),
        created_at: new Date().toISOString(),
        recipient_username: messageOutfit.profiles?.username || 'stylo',
        outfit: {
          id: messageOutfit.id,
          name: messageOutfit.name,
          image_url: messageOutfit.image_url,
          occasion: messageOutfit.occasion,
        },
      })
      localStorage.setItem(key, JSON.stringify(stored.slice(0, 50)))
      showToast('Mensagem demo guardada nas enviadas', 'success')
      setMessageOutfit(null)
      setMessageText('')
      return
    }

    if (!messageOutfit?.user_id || messageOutfit.user_id === user.id) {
      showToast('Não podes enviar mensagem para este outfit', 'error')
      return
    }

    const { data: inserted, error } = await supabase.from('private_messages').insert({
      sender_id: user.id,
      recipient_id: messageOutfit.user_id,
      outfit_id: messageOutfit.id,
      text: messageText.trim(),
    }).select('id').single()

    if (error) {
      showToast('Ativa a tabela private_messages no Supabase', 'error')
      return
    }

    await createNotification(supabase, {
      userId: messageOutfit.user_id,
      actorId: user.id,
      type: 'message',
      outfitId: messageOutfit.id,
      messageId: inserted?.id,
    })

    showToast('Mensagem enviada com o outfit associado', 'success')
    setMessageOutfit(null)
    setMessageText('')
  }

  function toggleDemoFollow(username) {
    setDemoFollowing(prev => ({ ...prev, [username]: !prev[username] }))
  }

  const emptyCopy = {
    'for-you': ['Ainda não há outfits no Para ti', 'Dá like nos looks que gostas para o Stylo perceber melhor o teu estilo.'],
    trending: ['Ainda não há looks em alta', 'Quando os outfits começarem a receber likes, aparecem aqui.'],
    following: ['Ainda não segues ninguém', 'Segue perfis que gostas para construir este feed.'],
  }

  return (
    <>
      <section className="feed-hero">
        <div>
          <div className="feed-kicker">stylo social</div>
          <h1>Descobre outfits, percebe as peças e encontra pessoas com o teu estilo.</h1>
          <p>Dá like ao que gostas para melhorar o Para ti, abre qualquer outfit para ver as peças e envia mensagem privada quando quiseres perguntar algo.</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/outfits')}>+ Partilhar outfit</button>
      </section>

      <section className="creator-rail" aria-label="Criadores em destaque">
        {demoCreators.map(creator => (
          <button key={creator.id} className="creator-chip" onClick={() => setSelectedDemoProfile(creator)}>
            <span className="creator-avatar">{creator.username.charAt(0).toUpperCase()}</span>
            <span>
              <strong>@{creator.username}</strong>
              <small>{creator.followers.toLocaleString('pt-PT')} seguidores</small>
            </span>
          </button>
        ))}
      </section>

      <div className="feed-tabs" aria-label="Filtros do feed">
        <button className={'feed-tab' + (filter === 'for-you' ? ' active' : '')} onClick={() => setFilter('for-you')}>Para ti</button>
        <button className={'feed-tab' + (filter === 'trending' ? ' active' : '')} onClick={() => setFilter('trending')}>Em alta da semana</button>
        <button className={'feed-tab' + (filter === 'following' ? ' active' : '')} onClick={() => setFilter('following')}>A seguir</button>
      </div>

      {loading && <div className="loading">A carregar feed...</div>}

      {!loading && outfits.length === 0 && (
        <div className="empty-state">
          <h3>{emptyCopy[filter][0]}</h3>
          <p>{emptyCopy[filter][1]}</p>
          <button className="btn-primary" onClick={() => setFilter('for-you')}>Ir para Para ti</button>
        </div>
      )}

      <div className="masonry-feed">
        {outfits.map((outfit, index) => {
          const pieces = outfit.outfit_pieces || []
          return (
            <article key={outfit.id} className={'social-card span-' + ((index % 5) + 1)} onClick={() => setSelectedOutfit(outfit)}>
              <div className="social-photo">
                {outfit.image_url
                  ? <img src={outfit.image_url} alt={outfit.name} />
                  : <div className="social-placeholder">{outfit.name?.charAt(0) || 'S'}</div>
                }
                {outfit.is_demo && <span className="demo-badge">demo</span>}
                <button className={'save-pill' + (likes[outfit.id] ? ' liked' : '')} onClick={(e) => toggleLike(outfit, e)} aria-label={likes[outfit.id] ? 'Remover like' : 'Dar like'}>
                  {likes[outfit.id] ? '♥ Gostei' : '♡ Like'}
                </button>
              </div>

              <div className="social-body">
                <div className="post-author" onClick={(e) => { e.stopPropagation(); openProfile(outfit) }}>
                  <div className="post-avatar">
                    {outfit.profiles?.avatar_url
                      ? <img src={outfit.profiles.avatar_url} alt="" />
                      : <span>{outfit.profiles?.username?.charAt(0).toUpperCase() || profile?.username?.charAt(0).toUpperCase() || 'S'}</span>
                    }
                  </div>
                  <div>
                    <div className="post-username">@{outfit.profiles?.username || 'stylo'}</div>
                    <div className="post-context">{outfit.occasion || 'Outfit'} · {pieces.length} peças</div>
                  </div>
                </div>

                <h2>{outfit.name}</h2>
                {outfit.description && <p>{outfit.description}</p>}

                {pieces.length > 0 && (
                  <div className="feed-piece-row">
                    {pieces.slice(0, 4).map(piece => (
                      <span key={piece.id}>{piece.clothes?.name}</span>
                    ))}
                  </div>
                )}

                <div className="social-actions">
                  <button className={'action-btn like-btn' + (likes[outfit.id] ? ' liked' : '')} onClick={(e) => toggleLike(outfit, e)}>
                    <span className="like-icon">{likes[outfit.id] ? '♥' : '♡'}</span>
                    <span>{outfit.likes_count || 0}</span>
                  </button>
                  <button className="action-btn" onClick={(e) => { e.stopPropagation(); openMessage(outfit) }}>
                    Mensagem privada
                  </button>
                  <button className="action-btn" onClick={(e) => { e.stopPropagation(); openProfile(outfit) }}>
                    Perfil
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {selectedOutfit && (
        <Modal title={selectedOutfit.name} onClose={() => setSelectedOutfit(null)}>
          <div className="feed-outfit-detail">
            <div className="feed-detail-image">
              {selectedOutfit.image_url
                ? <img src={selectedOutfit.image_url} alt={selectedOutfit.name} />
                : <div className="social-placeholder">{selectedOutfit.name?.charAt(0) || 'S'}</div>
              }
            </div>

            <div className="post-author" onClick={() => openProfile(selectedOutfit)}>
              <div className="post-avatar">
                {selectedOutfit.profiles?.avatar_url
                  ? <img src={selectedOutfit.profiles.avatar_url} alt="" />
                  : <span>{selectedOutfit.profiles?.username?.charAt(0).toUpperCase() || 'S'}</span>
                }
              </div>
              <div>
                <div className="post-username">@{selectedOutfit.profiles?.username || 'stylo'}</div>
                <div className="post-context">{selectedOutfit.occasion || 'Outfit'}</div>
              </div>
            </div>

            {selectedOutfit.description && <p className="outfit-detail-description">{selectedOutfit.description}</p>}

            <div className="outfit-detail-section-title">
              Peças usadas
              <span>{selectedOutfit.outfit_pieces?.length || 0}</span>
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
                      <div className="outfit-detail-piece-name">{cloth?.name || 'Peca'}</div>
                      <div className="outfit-detail-piece-sub">{[cloth?.category, cloth?.brand, cloth?.color].filter(Boolean).join(' · ') || 'Sem detalhes'}</div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="modal-actions">
              <button className={'btn-secondary' + (likes[selectedOutfit.id] ? ' active-like' : '')} onClick={(e) => toggleLike(selectedOutfit, e)}>
                {likes[selectedOutfit.id] ? 'Gostaste deste look' : 'Like'}
              </button>
              <button className="btn-primary" onClick={() => openMessage(selectedOutfit)}>Mensagem privada</button>
            </div>
          </div>
        </Modal>
      )}

      {messageOutfit && (
        <Modal title="Mensagem privada" onClose={() => setMessageOutfit(null)}>
          <div className="private-message-box">
            <div className="message-context">
              <strong>@{messageOutfit.profiles?.username}</strong>
              <span>{messageOutfit.name}</span>
            </div>
            <textarea
              className="form-input message-textarea"
              value={messageText}
              onChange={e => setMessageText(e.target.value)}
            />
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setMessageOutfit(null)}>Cancelar</button>
              <button className="btn-primary" onClick={sendPrivateMessage}>Enviar mensagem</button>
            </div>
          </div>
        </Modal>
      )}

      {selectedDemoProfile && (
        <Modal title={`@${selectedDemoProfile.username}`} onClose={() => setSelectedDemoProfile(null)}>
          <div className="demo-profile">
            <div className="demo-profile-top">
              <div className="profile-avatar-large" style={{ cursor: 'default' }}>
                <span>{selectedDemoProfile.username.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <div className="profile-username">@{selectedDemoProfile.username}</div>
                <div className="profile-bio">{selectedDemoProfile.bio}</div>
              </div>
            </div>

            <div className="profile-stats">
              <div className="stat-item"><div className="stat-number">{demoOutfits.filter(o => o.profiles.username === selectedDemoProfile.username).length}</div><div className="stat-label">outfits</div></div>
              <div className="stat-divider" />
              <button type="button" className="stat-item stat-btn" onClick={() => showToast(`${selectedDemoProfile.followers.toLocaleString('pt-PT')} seguidores (demo)`, 'info')}>
                <div className="stat-number">{selectedDemoProfile.followers}</div>
                <div className="stat-label">seguidores</div>
              </button>
              <div className="stat-divider" />
              <button type="button" className="stat-item stat-btn" onClick={() => showToast(`Segue ${selectedDemoProfile.following} perfis (demo)`, 'info')}>
                <div className="stat-number">{selectedDemoProfile.following}</div>
                <div className="stat-label">a seguir</div>
              </button>
            </div>

            <button
              className={demoFollowing[selectedDemoProfile.username] ? 'btn-secondary' : 'btn-primary'}
              onClick={() => toggleDemoFollow(selectedDemoProfile.username)}
            >
              {demoFollowing[selectedDemoProfile.username] ? 'A seguir' : '+ Seguir'}
            </button>

            <div className="demo-profile-grid">
              {demoOutfits.filter(o => o.profiles.username === selectedDemoProfile.username).map(outfit => (
                <div key={outfit.id} className="profile-outfit-thumb" onClick={() => { setSelectedDemoProfile(null); setSelectedOutfit(outfit) }}>
                  <img src={outfit.image_url} alt={outfit.name} />
                  <div className="thumb-overlay">
                    <span>{outfit.name}</span>
                    <span style={{ fontSize: 11, opacity: 0.8 }}>{outfit.occasion}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
