import React from 'react'

export default function ProfileStats({ stats, onOpenFollowers, onOpenFollowing }) {
  return (
    <div className="profile-stats">
      {stats.clothes !== undefined && (
        <>
          <div className="stat-item">
            <div className="stat-number">{stats.clothes}</div>
            <div className="stat-label">peças</div>
          </div>
          <div className="stat-divider" />
        </>
      )}
      <div className="stat-item">
        <div className="stat-number">{stats.outfits}</div>
        <div className="stat-label">outfits</div>
      </div>
      <div className="stat-divider" />
      <button type="button" className="stat-item stat-btn" onClick={onOpenFollowers}>
        <div className="stat-number">{stats.followers}</div>
        <div className="stat-label">seguidores</div>
      </button>
      <div className="stat-divider" />
      <button type="button" className="stat-item stat-btn" onClick={onOpenFollowing}>
        <div className="stat-number">{stats.following}</div>
        <div className="stat-label">a seguir</div>
      </button>
    </div>
  )
}
