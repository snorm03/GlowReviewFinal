import { useState, useRef, useEffect } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  const { session, profile, signOut } = useAuth()

  // Derive the display initial: first letter of display_name, or email, or '?'
  const initial = profile?.display_name
    ? profile.display_name.charAt(0).toUpperCase()
    : session?.user?.email?.charAt(0).toUpperCase() ?? '?'

  const displayName = profile?.display_name ?? session?.user?.email ?? ''

  const closeMenu = () => setMenuOpen(false)

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    setUserMenuOpen(false)
    await signOut()
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand" onClick={closeMenu}>
          GlowReview
        </NavLink>

        <button
          className="navbar-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <ul className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <li>
            <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          </li>
          <li>
            <NavLink to="/discover" onClick={closeMenu}>Discover</NavLink>
          </li>
          <li>
            <NavLink to="/profile" onClick={closeMenu}>Profile</NavLink>
          </li>
        </ul>

        {/* session === undefined means still loading — render nothing to avoid flash */}
        {session === undefined ? null : session ? (
          <div className="navbar-user" ref={userMenuRef}>
            <button
              className="navbar-avatar"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              {initial}
            </button>

            {userMenuOpen && (
              <div className="navbar-dropdown">
                <p className="dropdown-name">{displayName}</p>
                <hr className="dropdown-divider" />
                <button className="dropdown-signout" onClick={handleSignOut}>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/signin" className="btn-primary navbar-auth">Sign In</Link>
        )}
      </div>
    </nav>
  )
}

export default Navbar
