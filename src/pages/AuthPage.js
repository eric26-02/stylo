import React, { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    if (mode === 'register') {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } }
      })
      if (error) setError(error.message)
      else setSuccess('Conta criada! Verifica o teu email para confirmar.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError('Email ou password incorretos.')
    }

    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-intro">
          <div className="auth-logo">stylo</div>
          <div className="auth-sub">Feed de outfits, amigos e armário num só sítio.</div>
          <div className="auth-preview-grid" aria-hidden="true">
            <div className="auth-preview-card tall">
              <span>@ines.looks</span>
              <strong>navy blazer</strong>
            </div>
            <div className="auth-preview-card">
              <span>@diogo.studio</span>
              <strong>street neutral</strong>
            </div>
            <div className="auth-preview-card warm">
              <span>@marta.archive</span>
              <strong>beige layers</strong>
            </div>
          </div>
        </section>

        <div className="auth-box">
          <div className="auth-card">
            <div className="auth-title">
              {mode === 'login' ? 'Entrar na conta' : 'Criar conta'}
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="ex: maria.style"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="form-input"
                  type="email"
                  placeholder="o-teu@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className="form-input"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              {error && <div className="error-msg">{error}</div>}
              {success && <div className="success-msg">{success}</div>}

              <button
                className="btn-primary"
                type="submit"
                disabled={loading}
                style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
              >
                {loading ? 'A carregar...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
              </button>
            </form>

            <div className="auth-switch">
              {mode === 'login' ? (
                <>Não tens conta? <span className="auth-link" onClick={() => setMode('register')}>Regista-te</span></>
              ) : (
                <>Já tens conta? <span className="auth-link" onClick={() => setMode('login')}>Entra aqui</span></>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
