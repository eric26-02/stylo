import React, { useState, useEffect } from 'react'
import { useAuth, useToast } from '../App'
import Modal from '../components/Modal'

const CATEGORIES = ['Sapatos', 'Tops', 'Calças', 'Vestidos', 'Acessórios', 'Casacos', 'Outros']

export default function WishlistPage() {
  const { user, supabase } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({ name: '', category: 'Sapatos', price: '', link: '', notes: '' })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  useEffect(() => { loadWishlist() }, [])

  async function loadWishlist() {
    const { data } = await supabase
      .from('wishlist')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setItems(data || [])
    setLoading(false)
  }

  function handleImageChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  async function handleSave() {
    if (!form.name.trim()) { showToast('Dá um nome à peça', 'error'); return }
    setSaving(true)

    let imageUrl = null
    if (imageFile) {
      const ext = imageFile.name.split('.').pop()
      const path = `${user.id}/wishlist/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage.from('stylo-images').upload(path, imageFile)
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('stylo-images').getPublicUrl(path)
        imageUrl = urlData.publicUrl
      }
    }

    const { error } = await supabase.from('wishlist').insert({
      user_id: user.id,
      name: form.name,
      category: form.category,
      price: form.price || null,
      shop_link: form.link || null,
      notes: form.notes || null,
      image_url: imageUrl,
    })

    if (error) {
      showToast('Erro ao guardar', 'error')
    } else {
      showToast('Adicionado à wishlist!', 'success')
      setShowModal(false)
      setForm({ name: '', category: 'Sapatos', price: '', link: '', notes: '' })
      setImageFile(null)
      setImagePreview(null)
      loadWishlist()
    }
    setSaving(false)
  }

  async function handleDelete(id) {
    if (!window.confirm('Remover da wishlist?')) return
    await supabase.from('wishlist').delete().eq('id', id)
    showToast('Removido da wishlist', 'info')
    loadWishlist()
  }

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Wishlist</div>
          <div className="page-subtitle">Peças que quero ter</div>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Adicionar</button>
      </div>

      {loading && <div className="loading">A carregar...</div>}

      {!loading && items.length === 0 && (
        <div className="empty-state">
          <h3>A wishlist está vazia</h3>
          <p>Guarda links de peças que queres comprar</p>
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Adicionar</button>
        </div>
      )}

      <div className="wishlist-grid">
        {items.map(item => (
          <div key={item.id} className="card" style={{ cursor: 'default' }}>
            <div className="wish-img">
              {item.image_url
                ? <img src={item.image_url} alt={item.name} />
                : <div className="wish-img-placeholder" style={{ fontSize: 44, opacity: 0.3 }}>+</div>
              }
            </div>
            <div className="wish-info">
              <div className="wish-name">{item.name}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>{item.category}</div>
              {item.price && <div className="wish-price">{item.price}</div>}
              {item.notes && <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>{item.notes}</div>}
              {item.shop_link && (
                <a
                  href={item.shop_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="piece-link"
                >
                  Ver na loja
                </a>
              )}
            </div>
            <div style={{ padding: '0 14px 12px', textAlign: 'right' }}>
              <button
                onClick={() => handleDelete(item.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: 12 }}
              >apagar</button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <Modal title="Adicionar à wishlist" onClose={() => setShowModal(false)}>
          <div className="form-group">
            <label className="form-label">Foto da peça (opcional)</label>
            <div className="upload-zone" onClick={() => document.getElementById('wish-img-input').click()}>
              <input id="wish-img-input" type="file" accept="image/*" onChange={handleImageChange} />
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="upload-preview" />
                : <div style={{ fontSize: 28, marginBottom: 8 }}>+</div>
              }
              <div className="upload-text">{imagePreview ? 'Clica para mudar' : 'Foto da peça'}</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nome da peça *</label>
            <input className="form-input" placeholder="ex: Mules douradas" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Categoria</label>
            <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Preço aproximado</label>
            <input className="form-input" placeholder="ex: 49,99€" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Link para comprar</label>
            <input className="form-input" type="url" placeholder="https://zara.com/..." value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Notas (opcional)</label>
            <input className="form-input" placeholder="ex: Quero no número 38, cor bege" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>

          <div className="modal-actions">
            <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'A guardar...' : 'Guardar'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
