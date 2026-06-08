import React, { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { useToast } from '../App'
import Modal from '../components/Modal'

const CATEGORIES = ['Tudo', 'Tops', 'Calças', 'Vestidos', 'Sapatos', 'Acessórios', 'Casacos', 'Outros']

export default function WardrobePage() {
  const { user, supabase } = useAuth()
  const { showToast } = useToast()
  const [clothes, setClothes] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('Tudo')
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)

  // Formulário
  const [form, setForm] = useState({ name: '', category: 'Tops', brand: '', color: '' })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  useEffect(() => { loadClothes() }, [])

  async function loadClothes() {
    const { data, error } = await supabase
      .from('clothes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (!error) setClothes(data || [])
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

    // Upload da foto para o Supabase Storage
    if (imageFile) {
      const ext = imageFile.name.split('.').pop()
      const path = `${user.id}/clothes/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('stylo-images')
        .upload(path, imageFile)
      if (uploadError) { showToast('Erro ao carregar imagem', 'error'); setSaving(false); return }
      const { data: urlData } = supabase.storage.from('stylo-images').getPublicUrl(path)
      imageUrl = urlData.publicUrl
    }

    const { error } = await supabase.from('clothes').insert({
      user_id: user.id,
      name: form.name,
      category: form.category,
      brand: form.brand || null,
      color: form.color || null,
      image_url: imageUrl,
    })

    if (error) {
      showToast('Erro ao guardar peça', 'error')
    } else {
      showToast('Peça adicionada ao armário!', 'success')
      setShowModal(false)
      setForm({ name: '', category: 'Tops', brand: '', color: '' })
      setImageFile(null)
      setImagePreview(null)
      loadClothes()
    }
    setSaving(false)
  }

  async function handleDelete(id, imageUrl) {
    if (!window.confirm('Tens a certeza que queres apagar esta peça?')) return
    const { error } = await supabase.from('clothes').delete().eq('id', id)
    if (error) {
      showToast('Erro ao apagar peça', 'error')
      return
    }
    if (imageUrl) {
      const path = imageUrl.split('/stylo-images/')[1]
      if (path) await supabase.storage.from('stylo-images').remove([path])
    }
    showToast('Peça removida', 'info')
    loadClothes()
  }

  const filtered = filter === 'Tudo' ? clothes : clothes.filter(c => c.category === filter)

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">O meu armário</div>
          <div className="page-subtitle">{clothes.length} {clothes.length === 1 ? 'peça' : 'peças'}</div>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Adicionar peça</button>
      </div>

      <div className="filter-row">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            className={'filter-chip' + (filter === cat ? ' active' : '')}
            onClick={() => setFilter(cat)}
          >{cat}</button>
        ))}
      </div>

      {loading && <div className="loading">A carregar...</div>}

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          <h3>O armário está vazio</h3>
          <p>Adiciona as tuas peças para começar</p>
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Adicionar peça</button>
        </div>
      )}

      <div className="clothes-grid">
        {filtered.map(cloth => (
          <div key={cloth.id} className="card">
            <div className="cloth-img">
              {cloth.image_url
                ? <img src={cloth.image_url} alt={cloth.name} />
                : <div className="cloth-img-placeholder">👗</div>
              }
            </div>
            <div className="cloth-info">
              <div className="cloth-name">{cloth.name}</div>
              <div className="cloth-brand">{cloth.brand || cloth.category}</div>
            </div>
            <div style={{ padding: '0 12px 10px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => handleDelete(cloth.id, cloth.image_url)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: '12px' }}
              >apagar</button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <Modal title="Adicionar peça" onClose={() => setShowModal(false)}>
          <div className="form-group">
            <label className="form-label">Foto da peça</label>
            <div className="upload-zone" onClick={() => document.getElementById('cloth-img-input').click()}>
              <input id="cloth-img-input" type="file" accept="image/*" onChange={handleImageChange} />
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="upload-preview" />
                : <div style={{ fontSize: 28, marginBottom: 8 }}>+</div>
              }
              <div className="upload-text">{imagePreview ? 'Clica para mudar' : 'Clica para carregar foto'}</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nome *</label>
            <input className="form-input" placeholder="ex: Blazer bege" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Categoria</label>
            <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.filter(c => c !== 'Tudo').map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Marca (opcional)</label>
            <input className="form-input" placeholder="ex: Zara, H&M..." value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Cor (opcional)</label>
            <input className="form-input" placeholder="ex: Bege, Preto..." value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} />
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
