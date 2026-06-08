import React, { useEffect } from 'react'

export default function Modal({ title, onClose, children, className = '' }) {
  // Fecha ao pressionar ESC
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${className}`}>
        <div className="modal-title">{title}</div>
        {children}
      </div>
    </div>
  )
}
