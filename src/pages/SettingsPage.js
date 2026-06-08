import React, { useState } from 'react'
import { useAuth, useToast } from '../App'
import { useNavigate } from 'react-router-dom'

export default function SettingsPage() {
  const { user, supabase, profile, reloadProfile } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: profile?.username || '', bio: profile?.bio || '' })
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [activeTab, setActiveTab] = useState('perfil')

  async function handleSaveProfile() {
    if (!form.username.trim()) { showToast('Username não pode estar vazio', 'error'); return }
    setSavingProfile(true)
    const { error } = await supabase.from('profiles').update({ username: form.username, bio: form.bio }).eq('id', user.id)
    if (error) showToast('Erro ao guardar. Username já pode estar em uso.', 'error')
    else { await reloadProfile(); showToast('Perfil atualizado!', 'success') }
    setSavingProfile(false)
  }

  async function handleSavePassword() {
    if (passwords.new !== passwords.confirm) { showToast('As passwords não coincidem', 'error'); return }
    if (passwords.new.length < 6) { showToast('Password deve ter pelo menos 6 caracteres', 'error'); return }
    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: passwords.new })
    if (error) showToast('Erro ao alterar password', 'error')
    else { showToast('Password alterada!', 'success'); setPasswords({ current: '', new: '', confirm: '' }) }
    setSavingPassword(false)
  }

  async function handleDeleteAccount() {
    if (!window.confirm('Tens a certeza? Esta ação é irreversível e apaga todos os teus dados.')) return
    showToast('Para apagar a conta contacta o suporte', 'info')
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <div className="page-title">Definições</div>
          <div className="page-subtitle">Gere a tua conta</div>
        </div>
        <button className="btn-secondary" onClick={() => navigate('/perfil')}>← Voltar ao perfil</button>
      </div>

      {/* Tabs */}
      <div className="settings-tabs">
        {['perfil', 'segurança', 'privacidade'].map(tab => (
          <button key={tab} className={'settings-tab' + (activeTab === tab ? ' active' : '')} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Perfil */}
      {activeTab === 'perfil' && (
        <div className="settings-card">
          <div className="settings-section-title">Informação pública</div>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="o-teu-username" />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Outras pessoas veem este nome na comunidade</div>
          </div>
          <div className="form-group">
            <label className="form-label">Bio (opcional)</label>
            <textarea className="form-input" rows={3} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Conta algo sobre o teu estilo..." style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={user?.email} disabled style={{ opacity: 0.6 }} />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>O email não pode ser alterado</div>
          </div>
          <button className="btn-primary" onClick={handleSaveProfile} disabled={savingProfile}>
            {savingProfile ? 'A guardar...' : 'Guardar alterações'}
          </button>
        </div>
      )}

      {/* Segurança */}
      {activeTab === 'segurança' && (
        <div className="settings-card">
          <div className="settings-section-title">Alterar password</div>
          <div className="form-group">
            <label className="form-label">Nova password</label>
            <input className="form-input" type="password" value={passwords.new} onChange={e => setPasswords({ ...passwords, new: e.target.value })} placeholder="Mínimo 6 caracteres" />
          </div>
          <div className="form-group">
            <label className="form-label">Confirmar nova password</label>
            <input className="form-input" type="password" value={passwords.confirm} onChange={e => setPasswords({ ...passwords, confirm: e.target.value })} placeholder="Repete a nova password" />
          </div>
          <button className="btn-primary" onClick={handleSavePassword} disabled={savingPassword}>
            {savingPassword ? 'A alterar...' : 'Alterar password'}
          </button>
        </div>
      )}

      {/* Privacidade */}
      {activeTab === 'privacidade' && (
        <div className="settings-card">
          <div className="settings-section-title">Privacidade</div>
          <div className="settings-info-row">
            <div>
              <div style={{ fontWeight: 500, fontSize: 14 }}>Outfits públicos por defeito</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Novos outfits aparecem na comunidade</div>
            </div>
            <div className="toggle active" />
          </div>
          <div className="settings-info-row">
            <div>
              <div style={{ fontWeight: 500, fontSize: 14 }}>Permitir seguidores</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Outras pessoas podem seguir-te</div>
            </div>
            <div className="toggle active" />
          </div>
          <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--sand)' }}>
            <div className="settings-section-title" style={{ color: 'var(--danger)' }}>Zona de perigo</div>
            <button onClick={handleDeleteAccount} style={{ background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px 20px', borderRadius: 24, cursor: 'pointer', fontSize: 13, fontFamily: 'DM Sans, sans-serif' }}>
              Apagar conta
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
