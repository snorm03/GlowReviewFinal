import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import './ProductDetail.css'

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
  return `https://loremflickr.com/800/500/${keywords}?lock=${strHash(product.name)}`
}

function StarRating({ rating }) {
  const full = Math.floor(rating)
  const empty = 5 - full
  return (
    <span className="stars" aria-label={`${rating} out of 5`}>
      {'★'.repeat(full)}{'☆'.repeat(empty)}
      <span className="rating-number"> {rating}</span>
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

function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewBody, setReviewBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  async function fetchReviews() {
    const { data } = await supabase
      .from('reviews')
      .select('*, profiles(username, display_name)')
      .eq('product_id', id)
      .order('created_at', { ascending: false })
    setReviews(data ?? [])
  }

  useEffect(() => {
    async function fetchData() {
      const [{ data: prod }, { data: revs }] = await Promise.all([
        supabase.from('products').select('*').eq('id', id).single(),
        supabase
          .from('reviews')
          .select('*, profiles(username, display_name)')
          .eq('product_id', id)
          .order('created_at', { ascending: false }),
      ])
      setProduct(prod)
      setReviews(revs ?? [])
      setLoading(false)
    }
    fetchData()
  }, [id])

  async function submitReview(e) {
    e.preventDefault()
    if (!session || !reviewBody.trim()) return
    setSubmitting(true)
    setSubmitError('')
    const { error } = await supabase.from('reviews').insert({
      user_id: session.user.id,
      product_id: id,
      rating: reviewRating,
      body: reviewBody.trim(),
    })
    if (error) {
      setSubmitError(error.message)
      setSubmitting(false)
      return
    }
    await fetchReviews()
    setReviewBody('')
    setReviewRating(5)
    setShowForm(false)
    setSubmitting(false)
  }

  if (loading) return <div className="pd-loading container">Loading…</div>
  if (!product) return <div className="pd-loading container">Product not found.</div>

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : product.rating

  return (
    <div className="product-detail">
      <div className="container">
        <button className="pd-back" onClick={() => navigate(-1)}>← Back</button>

        <div className="pd-hero">
          <img
            src={productImageUrl(product)}
            alt={product.name}
            className="pd-image"
          />
          <div className="pd-info">
            <span className="pd-category-tag">{product.category}</span>
            <h1 className="pd-name">{product.name}</h1>
            <p className="pd-brand">{product.brand}</p>
            <div className="pd-rating-row">
              <StarRating rating={parseFloat(avgRating)} />
              <span className="pd-review-count">({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
            </div>
            {product.price && <p className="pd-price">${product.price}</p>}
            {product.description && <p className="pd-description">{product.description}</p>}
          </div>
        </div>

        {/* ── Reviews ── */}
        <section className="pd-reviews-section">
          <div className="pd-reviews-header">
            <h2 className="pd-section-title">Reviews</h2>
            {session && !showForm && (
              <button className="btn-primary" onClick={() => setShowForm(true)}>
                Write a Review
              </button>
            )}
          </div>

          {showForm && (
            <form className="review-form" onSubmit={submitReview}>
              <p className="review-form-label">Your rating</p>
              <StarPicker value={reviewRating} onChange={setReviewRating} />
              <textarea
                className="review-textarea"
                placeholder="Share your thoughts on this product…"
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                rows={4}
                required
              />
              {submitError && <p className="review-submit-error">{submitError}</p>}
              <div className="review-form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Posting…' : 'Post Review'}
                </button>
                <button type="button" className="btn-outline" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {reviews.length === 0 ? (
            <p className="pd-empty">No reviews yet. Be the first!</p>
          ) : (
            <div className="review-list">
              {reviews.map((review) => (
                <div key={review.id} className="review-item">
                  <div className="review-item-header">
                    <div>
                      <p className="review-author">
                        {review.profiles?.display_name || review.profiles?.username || 'Anonymous'}
                      </p>
                      <span className="review-stars">
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </span>
                    </div>
                    <p className="review-date">
                      {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <p className="review-body">{review.body}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default ProductDetail
