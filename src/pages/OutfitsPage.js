import React, { useState, useEffect } from 'react'
import { useAuth, useToast } from '../App'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'

const OCCASIONS = ['Casual', 'Trabalho', 'Festa', 'Desportivo', 'Romântico', 'Praia', 'Outros']

export default function OutfitsPage() {
  const { user, supabase } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [outfits, setOutfits] = useState([])
  const [clothes, setClothes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [selectedOutfit, setSelectedOutfit] = useState(null)
  const [saving, setSaving] = useState(false)
  const [selectedPieces, setSelectedPieces] = useState([])

  const [form, setForm] = useState({ name: '', occasion: 'Casual', description: '', is_public: true })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [outfitsRes, clothesRes] = await Promise.all([
      supabase.from('outfits').select('*, outfit_pieces(*, clothes(*))').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('clothes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ])
    setOutfits(outfitsRes.data || [])
    setClothes(clothesRes.data || [])
    setLoading(false)
  }

  function togglePiece(cloth) {
    setSelectedPieces(prev =>
      prev.find(p => p.id === cloth.id)
        ? prev.filter(p => p.id !== cloth.id)
        : [...prev, cloth]
    )
  }

  function handleImageChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  function openModal() {
    if (clothes.length === 0) {
      showToast('Adiciona pelo menos uma peça ao armário primeiro!', 'error')
      navigate('/armario')
      return
    }
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim()) { showToast('Dá um nome ao outfit', 'error'); return }
    if (selectedPieces.length === 0) { showToast('Seleciona pelo menos uma peça do armário', 'error'); return }
    setSaving(true)

    let imageUrl = null
    if (imageFile) {
      const ext = imageFile.name.split('.').pop()
      const path = `${user.id}/outfits/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage.from('stylo-images').upload(path, imageFile)
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('stylo-images').getPublicUrl(path)
        imageUrl = urlData.publicUrl
      }
    }

    // Cria o outfit
    const { data: outfit, error } = await supabase.from('outfits').insert({
      user_id: user.id,
      name: form.name,
      occasion: form.occasion,
      description: form.description || null,
      image_url: imageUrl,
      is_public: form.is_public,
      likes_count: 0,
    }).select().single()

    if (error) { showToast('Erro ao guardar outfit', 'error'); setSaving(false); return }

    // Liga as peças ao outfit
    const { error: piecesError } = await supabase.from('outfit_pieces').insert(
      selectedPieces.map(p => ({ outfit_id: outfit.id, cloth_id: p.id }))
    )
    if (piecesError) {
      await supabase.from('outfits').delete().eq('id', outfit.id)
      showToast('Erro ao associar peças ao outfit', 'error')
      setSaving(false)
      return
    }

    showToast('Outfit guardado!', 'success')
    setShowModal(false)
    setForm({ name: '', occasion: 'Casual', description: '', is_public: true })
    setImageFile(null)
    setImagePreview(null)
    setSelectedPieces([])
    loadData()
    setSaving(false)
  }

  function closeModal() {
    setShowModal(false)
    setSelectedPieces([])
    setForm({ name: '', occasion: 'Casual', description: '', is_public: true })
    setImageFile(null)
    setImagePreview(null)
  }

  async function handleDelete(id, imageUrl) {
    if (!window.confirm('Apagar este outfit?')) return
    const { error } = await supabase.from('outfits').delete().eq('id', id)
    if (error) {
      showToast('Erro ao remover outfit', 'error')
      return
    }
    if (imageUrl) {
      const path = imageUrl.split('/stylo-images/')[1]
      if (path) await supabase.storage.from('stylo-images').remove([path])
    }
    showToast('Outfit removido', 'info')
    loadData()
  }

  async function togglePublic(outfit) {
    const { error } = await supabase.from('outfits').update({ is_public: !outfit.is_public }).eq('id', outfit.id)
    if (error) {
      showToast('Erro ao alterar visibilidade', 'error')
      return
    }
    showToast(outfit.is_public ? 'Outfit tornado privado' : 'Outfit partilhado na comunidade', 'info')
    loadData()
  }

  // Agrupa peças por categoria para mostrar no seletor
  const clothesByCategory = clothes.reduce((acc, c) => {
    if (!acc[c.category]) acc[c.category] = []
    acc[c.category].push(c)
    return acc
  }, {})

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Os meus outfits</div>
          <div className="page-subtitle">{outfits.length} looks guardados</div>
        </div>
        <button className="btn-primary" onClick={openModal}>+ Criar outfit</button>
      </div>

      {loading && <div className="loading">A carregar...</div>}

      {!loading && outfits.length === 0 && (
        <div className="empty-state">
          <h3>Nenhum outfit ainda</h3>
          <p>{clothes.length === 0 ? 'Começa por adicionar peças ao teu armário' : 'Cria o teu primeiro look'}</p>
          {clothes.length === 0
            ? <button className="btn-primary" onClick={() => navigate('/armario')}>Ir ao armário</button>
            : <button className="btn-primary" onClick={openModal}>+ Criar outfit</button>
          }
        </div>
      )}

      <div className="outfits-grid">
        {outfits.map(outfit => {
          const pieces = outfit.outfit_pieces || []
          return (
            <div key={outfit.id} className="card outfit-card" onClick={() => setSelectedOutfit(outfit)}>
              <div className="outfit-preview">
                {outfit.image_url
                  ? <img src={outfit.image_url} alt={outfit.name} />
                  : (
                    <div className="outfit-pieces-mosaic">
                      {pieces.slice(0, 4).map((p, i) => (
                        <div key={i} className="mosaic-piece">
                          {p.clothes?.image_url
                            ? <img src={p.clothes.image_url} alt={p.clothes.name} />
                            : <div className="mosaic-placeholder">{p.clothes?.name?.charAt(0)}</div>
                          }
                        </div>
                      ))}
                      {pieces.length === 0 && <div className="outfit-preview-placeholder">+</div>}
                    </div>
                  )
                }
              </div>

              {/* Peças do outfit */}
              {pieces.length > 0 && (
                <div className="outfit-pieces-strip">
                  {pieces.map((p, i) => (
                    <div key={i} className="outfit-piece-chip" title={p.clothes?.name}>
                      {p.clothes?.image_url
                        ? <img src={p.clothes.image_url} alt={p.clothes.name} />
                        : <span>{p.clothes?.name?.charAt(0)}</span>
                      }
                    </div>
                  ))}
                  <span className="pieces-count">{pieces.length} {pieces.length === 1 ? 'peça' : 'peças'}</span>
                </div>
              )}

              <div className="outfit-meta">
                <div className="outfit-name">{outfit.name}</div>
                <div className="outfit-tags">
                  <span className="outfit-tag">{outfit.occasion}</span>
                  <span className="outfit-tag" style={{ background: outfit.is_public ? '#e8f4ec' : '#fce8e8', color: outfit.is_public ? '#6B8F71' : '#C4614A' }}>
                    {outfit.is_public ? 'Público' : 'Privado'}
                  </span>
                </div>
              </div>

              <div className="outfit-footer">
                <button className="action-btn" onClick={(e) => { e.stopPropagation(); togglePublic(outfit) }} style={{ color: 'var(--accent)' }}>
                  {outfit.is_public ? 'Tornar privado' : 'Partilhar'}
                </button>
                <button className="action-btn" onClick={(e) => { e.stopPropagation(); handleDelete(outfit.id, outfit.image_url) }} style={{ color: 'var(--muted)' }}>
                  apagar
                </button>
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
                : (
                  <div className="outfit-pieces-mosaic">
                    {(selectedOutfit.outfit_pieces || []).slice(0, 4).map((p, i) => (
                      <div key={i} className="mosaic-piece">
                        {p.clothes?.image_url
                          ? <img src={p.clothes.image_url} alt={p.clothes.name} />
                          : <div className="mosaic-placeholder">{p.clothes?.name?.charAt(0)}</div>
                        }
                      </div>
                    ))}
                  </div>
                )
              }
              </div>

              <div className="outfit-detail-summary">
                <div className="outfit-detail-meta">
                  <span className="outfit-tag">{selectedOutfit.occasion}</span>
                  <span className="outfit-tag" style={{ background: selectedOutfit.is_public ? '#e8f4ec' : '#fce8e8', color: selectedOutfit.is_public ? '#6B8F71' : '#C4614A' }}>
                    {selectedOutfit.is_public ? 'Publico' : 'Privado'}
                  </span>
                </div>

                {selectedOutfit.description && (
                  <p className="outfit-detail-description">{selectedOutfit.description}</p>
                )}

                <div className="outfit-detail-count">
                  <strong>{selectedOutfit.outfit_pieces?.length || 0}</strong>
                  <span>{(selectedOutfit.outfit_pieces?.length || 0) === 1 ? 'peça usada' : 'peças usadas'}</span>
                </div>
              </div>
            </div>

            {(selectedOutfit.outfit_pieces || []).length === 0 ? (
              <div className="outfit-detail-empty">Este outfit ainda não tem peças associadas.</div>
            ) : (
              <>
                <div className="outfit-detail-section-title">
                  Peças deste outfit
                  <span>{selectedOutfit.outfit_pieces?.length || 0}</span>
                </div>
                <div className="outfit-detail-pieces">
                {selectedOutfit.outfit_pieces.map((piece) => {
                  const cloth = piece.clothes
                  return (
                    <div key={piece.id} className="outfit-detail-piece">
                      <div className="outfit-detail-piece-img">
                        {cloth?.image_url
                          ? <img src={cloth.image_url} alt={cloth.name} />
                          : <span>{cloth?.name?.charAt(0) || '?'}</span>
                        }
                      </div>
                      <div className="outfit-detail-piece-info">
                        <div className="outfit-detail-piece-name">{cloth?.name || 'Peca removida'}</div>
                        <div className="outfit-detail-piece-sub">
                          {[cloth?.category, cloth?.brand, cloth?.color].filter(Boolean).join(' · ') || 'Sem detalhes'}
                        </div>
                      </div>
                    </div>
                  )
                })}
                </div>
              </>
            )}
          </div>
        </Modal>
      )}

      {showModal && (
        <Modal title="Criar outfit" onClose={closeModal}>

          {/* PASSO 1 — Selecionar peças */}
          <div className="form-group">
            <label className="form-label">
              Peças do outfit *
              {selectedPieces.length > 0 && <span style={{ color: 'var(--accent)', marginLeft: 8, fontWeight: 500 }}>{selectedPieces.length} selecionadas</span>}
            </label>

            {/* Peças selecionadas */}
            {selectedPieces.length > 0 && (
              <div className="selected-pieces-row">
                {selectedPieces.map(p => (
                  <div key={p.id} className="selected-piece-chip" onClick={() => togglePiece(p)} title="Clica para remover">
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} />
                      : <span>{p.name?.charAt(0)}</span>
                    }
                    <div className="chip-remove">×</div>
                  </div>
                ))}
              </div>
            )}

            {/* Armário agrupado por categoria */}
            <div className="clothes-picker">
              {Object.entries(clothesByCategory).map(([category, items]) => (
                <div key={category} className="picker-category">
                  <div className="picker-category-label">{category}</div>
                  <div className="picker-items">
                    {items.map(cloth => {
                      const isSelected = selectedPieces.find(p => p.id === cloth.id)
                      return (
                        <div
                          key={cloth.id}
                          className={'picker-item' + (isSelected ? ' selected' : '')}
                          onClick={() => togglePiece(cloth)}
                          title={cloth.name}
                        >
                          {cloth.image_url
                            ? <img src={cloth.image_url} alt={cloth.name} />
                            : <div className="picker-placeholder">{cloth.name?.charAt(0)}</div>
                          }
                          {isSelected && <div className="picker-check">✓</div>}
                          <div className="picker-name">{cloth.name}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PASSO 2 — Foto e detalhes */}
          <div className="form-group">
            <label className="form-label">Foto do look (opcional)</label>
            <div className="upload-zone" onClick={() => document.getElementById('outfit-img-input').click()}>
              <input id="outfit-img-input" type="file" accept="image/*" onChange={handleImageChange} />
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="upload-preview" />
                : <div style={{ fontSize: 24, marginBottom: 8, opacity: 0.4 }}>+</div>
              }
              <div className="upload-text">{imagePreview ? 'Clica para mudar' : 'Foto tua com o look'}</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nome do outfit *</label>
            <input className="form-input" placeholder="ex: Look de escritório" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Ocasião</label>
            <select className="form-input" value={form.occasion} onChange={e => setForm({ ...form, occasion: e.target.value })}>
              {OCCASIONS.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Descrição (opcional)</label>
            <input className="form-input" placeholder="Conta algo sobre este look..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Visibilidade</label>
            <select className="form-input" value={form.is_public} onChange={e => setForm({ ...form, is_public: e.target.value === 'true' })}>
              <option value="true">Público — aparece na comunidade</option>
              <option value="false">Privado — só eu vejo</option>
            </select>
          </div>

          <div className="modal-actions">
            <button className="btn-secondary" onClick={closeModal}>Cancelar</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving || selectedPieces.length === 0}>
              {saving ? 'A guardar...' : `Guardar outfit${selectedPieces.length > 0 ? ` (${selectedPieces.length} peças)` : ''}`}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
