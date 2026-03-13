import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import './Discover.css'

const CATEGORIES = ['All', 'Skincare', 'Makeup', 'Haircare', 'Fragrance', 'Nails']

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
  const lock = strHash(product.name)
  return `https://loremflickr.com/400/300/${keywords}?lock=${lock}`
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

function Discover() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [activeCategory, setActiveCategory] = useState('All')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [favoriteIds, setFavoriteIds] = useState(new Set())

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true)
      let query = supabase.from('products').select('*')
      if (activeCategory !== 'All') {
        query = query.eq('category', activeCategory)
      }
      const { data, error } = await query.order('rating', { ascending: false })
      if (!error) setProducts(data)
      setLoading(false)
    }
    fetchProducts()
  }, [activeCategory])

  useEffect(() => {
    if (!session) { setFavoriteIds(new Set()); return }
    async function fetchFavorites() {
      const { data } = await supabase
        .from('favorites')
        .select('product_id')
        .eq('user_id', session.user.id)
      if (data) setFavoriteIds(new Set(data.map((f) => f.product_id)))
    }
    fetchFavorites()
  }, [session])

  async function toggleFavorite(productId) {
    if (!session) return
    const isFav = favoriteIds.has(productId)
    if (isFav) {
      await supabase.from('favorites').delete()
        .eq('user_id', session.user.id).eq('product_id', productId)
      setFavoriteIds((prev) => { const next = new Set(prev); next.delete(productId); return next })
    } else {
      await supabase.from('favorites').insert({ user_id: session.user.id, product_id: productId })
      setFavoriteIds((prev) => new Set([...prev, productId]))
    }
  }

  return (
    <div className="discover">
      <div className="container">
        <h1 className="discover-heading">Discover Products</h1>

        {/* ── Category Filters ── */}
        <div className="filter-row">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`chip ${activeCategory === cat ? 'chip-active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ── Product Grid ── */}
        {loading ? (
          <p className="loading-text">Loading products...</p>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <div key={product.id} className="product-card" onClick={() => navigate(`/product/${product.id}`)}>
                <img
                  src={productImageUrl(product)}
                  alt={product.name}
                  className="product-image"
                />
                <div className="product-info">
                  <span className="product-category-tag">{product.category}</span>
                  <p className="product-name">{product.name}</p>
                  <p className="product-brand">{product.brand}</p>
                  <StarRating rating={product.rating} />
                </div>
                <button
                  className={`heart-btn${favoriteIds.has(product.id) ? ' heart-active' : ''}`}
                  onClick={(e) => { e.stopPropagation(); toggleFavorite(product.id) }}
                  aria-label={favoriteIds.has(product.id) ? 'Remove from favorites' : 'Add to favorites'}
                >
                  {favoriteIds.has(product.id) ? '♥' : '♡'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Discover
