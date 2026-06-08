import React from 'react'

export default function Toast({ message, type }) {
  const colors = {
    info: '#1A1410',
    success: '#6B8F71',
    error: '#C4614A',
  }
  return (
    <div className="toast" style={{ background: colors[type] || colors.info }}>
      {message}
    </div>
  )
}
