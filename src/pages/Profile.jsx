import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import './Profile.css'

const CATEGORY_KEYWORDS = {
  Skincare: 'skincare,serum,moisturizer',
  Makeup: 'makeup,cosmetics,lipstick',
  Haircare: 'haircare,shampoo,hair',
  Fragrance: 'perfume,fragrance,bottle',
  Nails: 'nails,manicure,nail+polish',
}

function strHash(s) {
  return Math.abs([...s].reduce((h, c) => Math.imul(31, h) + c.charCodeAt(0) | 0, 0))
}

function productImageUrl(product) {
  if (product.image_url) return product.image_url
  const keywords = CATEGORY_KEYWORDS[product.category] || 'beauty,cosmetics'
  return `https://loremflickr.com/400/300/${keywords}?lock=${strHash(product.name)}`
}


function StarRating({ rating }) {
  return (
    <span className="stars" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

function StarPicker({ value, onChange }) {
  return (
    <div className="star-picker">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star-pick-btn${n <= value ? ' active' : ''}`}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

function Profile() {
  const { session } = useAuth()
  const [favorites, setFavorites] = useState([])
  const [favLoading, setFavLoading] = useState(true)
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editBody, setEditBody] = useState('')

  useEffect(() => {
    if (!session) { setFavLoading(false); setReviewsLoading(false); return }

    async function fetchFavorites() {
      const { data } = await supabase
        .from('favorites')
        .select('product_id, products(*)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (data) setFavorites(data.map((f) => f.products))
      setFavLoading(false)
    }

    async function fetchReviews() {
      const { data } = await supabase
        .from('reviews')
        .select('*, products(name, brand)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (data) setReviews(data)
      setReviewsLoading(false)
    }

    fetchFavorites()
    fetchReviews()
  }, [session])

  function startEdit(review) {
    setEditingId(review.id)
    setEditRating(review.rating)
    setEditBody(review.body)
  }

  async function saveEdit(reviewId) {
    await supabase.from('reviews').update({ rating: editRating, body: editBody }).eq('id', reviewId)
    setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, rating: editRating, body: editBody } : r))
    setEditingId(null)
  }

  async function deleteReview(reviewId) {
    if (!window.confirm('Delete this review?')) return
    await supabase.from('reviews').delete().eq('id', reviewId)
    setReviews((prev) => prev.filter((r) => r.id !== reviewId))
  }

  return (
    <div className="profile">
      <div className="container">
        {/* ── Profile Header ── */}
        <section className="profile-header">
          <div className="avatar-placeholder" aria-hidden="true">
            <span className="avatar-initials">U</span>
          </div>
          <div className="profile-meta">
            <h1 className="profile-display-name">User Name</h1>
            <p className="profile-username">@username</p>
            <p className="profile-bio">
              Beauty enthusiast. Skincare obsessed. Honest reviews only. ✨
            </p>
            {/* TODO: Wire to real profile edit functionality */}
            <button className="btn-outline">Edit Profile</button>
          </div>
        </section>

        {/* ── Stats Row ── */}
        <section className="profile-stats">
          <div className="stat">
            <span className="stat-value">{reviews.length}</span>
            <span className="stat-label">Reviews</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-value">4</span>
            <span className="stat-label">Following</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-value">8</span>
            <span className="stat-label">Followers</span>
          </div>
        </section>

        {/* ── Favorites ── */}
        <section className="my-favorites">
          <h2 className="section-title">Favorites</h2>
          {favLoading ? (
            <p className="empty-state">Loading…</p>
          ) : favorites.length === 0 ? (
            <p className="empty-state">No favorites yet. Heart a product on the Discover page!</p>
          ) : (
            <div className="favorites-grid">
              {favorites.map((product) => (
                <div key={product.id} className="fav-card">
                  <img
                    src={productImageUrl(product)}
                    alt={product.name}
                    className="fav-card-image"
                  />
                  <div className="fav-card-info">
                    <p className="fav-card-name">{product.name}</p>
                    <p className="fav-card-brand">{product.brand}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── My Reviews ── */}
        <section className="my-reviews">
          <h2 className="section-title">My Reviews</h2>
          {reviewsLoading ? (
            <p className="empty-state">Loading…</p>
          ) : reviews.length === 0 ? (
            <p className="empty-state">No reviews yet. Visit a product page to write one!</p>
          ) : (
            <div className="review-list">
              {reviews.map((review) => (
                <div key={review.id} className="review-item">
                  <div className="review-item-header">
                    <div>
                      <p className="review-product">{review.products?.name}</p>
                      <p className="review-brand">{review.products?.brand}</p>
                    </div>
                    <div className="review-item-meta">
                      {editingId !== review.id && <StarRating rating={review.rating} />}
                      <p className="review-date">
                        {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {editingId === review.id ? (
                    <div className="review-edit-form">
                      <StarPicker value={editRating} onChange={setEditRating} />
                      <textarea
                        className="review-textarea"
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        rows={3}
                      />
                      <div className="review-edit-actions">
                        <button className="btn-primary btn-sm" onClick={() => saveEdit(review.id)}>Save</button>
                        <button className="btn-outline btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="review-excerpt">"{review.body}"</p>
                      <div className="review-actions">
                        <button className="review-action-btn" onClick={() => startEdit(review)}>Edit</button>
                        <button className="review-action-btn review-action-delete" onClick={() => deleteReview(review.id)}>Delete</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Profile
