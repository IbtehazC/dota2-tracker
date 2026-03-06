import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/matches', label: 'Match Log', icon: '📋' },
  { path: '/add', label: 'Add Match', icon: '⚔️' },
  { path: '/import', label: 'Import', icon: '📥' },
  { path: '/weekly', label: 'Weekly', icon: '📅' },
  { path: '/settings', label: 'Settings', icon: '⚙️' }
]

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut, loading } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/login')
    } catch (err) {
      console.error('Sign out error:', err)
    }
  }

  // Don't show nav on auth pages
  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(location.pathname)

  return (
    <nav className="dota-navbar sticky top-0 z-50 px-4 py-3 relative">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center font-bold text-primary-content">
            D2
          </div>
          <span className="text-xl font-bold">
            <span className="gold-text">DOTA2</span>
            <span className="text-base-content/60 ml-1">Tracker</span>
          </span>
        </Link>

        {/* Desktop Navigation - Only show when logged in */}
        {user && !isAuthPage && (
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`px-4 py-2 rounded transition-all text-sm font-medium ${
                  location.pathname === item.path
                    ? 'bg-primary/20 text-primary border border-primary/30'
                    : 'text-base-content/70 hover:text-primary hover:bg-base-content/5'
                }`}
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        )}

        {/* Right side - Auth buttons or user menu */}
        <div className="hidden lg:flex items-center gap-4">
          {loading ? (
            <span className="loading loading-spinner loading-sm"></span>
          ) : user ? (
            <>
              <Link to="/add" className="dota-btn-primary px-4 py-2 rounded text-sm font-bold">
                + ADD MATCH
              </Link>
              <div className="dropdown dropdown-end">
                <label tabIndex={0} className="btn btn-ghost btn-circle avatar placeholder">
                  <div className="w-10 rounded-full bg-primary/20 text-primary">
                    <span className="text-sm">{user.email?.[0]?.toUpperCase() || 'U'}</span>
                  </div>
                </label>
                <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-300 rounded-box w-52">
                  <li className="menu-title px-4 py-2">
                    <span className="text-xs text-base-content/60">{user.email}</span>
                  </li>
                  <li>
                    <Link to="/settings">Settings</Link>
                  </li>
                  <li>
                    <button onClick={handleSignOut} className="text-error">
                      Sign Out
                    </button>
                  </li>
                </ul>
              </div>
            </>
          ) : !isAuthPage && (
            <div className="flex gap-2">
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="dota-btn-primary px-4 py-2 rounded text-sm font-bold">
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="lg:hidden p-2 rounded hover:bg-base-content/10 transition-colors"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 dota-card border-t border-base-content/10 shadow-xl">
          <div className="p-4 space-y-2">
            {user ? (
              <>
                {/* User info */}
                <div className="px-4 py-2 border-b border-base-content/10 mb-2">
                  <span className="text-xs text-base-content/60">{user.email}</span>
                </div>

                {/* Nav items */}
                {navItems.map(item => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded transition-all ${
                      location.pathname === item.path
                        ? 'bg-primary/20 text-primary border border-primary/30'
                        : 'text-base-content/70 hover:bg-base-content/5'
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="font-medium">{item.label}</span>
                  </Link>
                ))}

                <div className="pt-2 border-t border-base-content/10 space-y-2">
                  <Link
                    to="/add"
                    className="dota-btn-primary w-full py-3 rounded text-center font-bold block"
                    onClick={() => setIsOpen(false)}
                  >
                    + ADD MATCH
                  </Link>
                  <button
                    onClick={() => {
                      setIsOpen(false)
                      handleSignOut()
                    }}
                    className="btn btn-ghost w-full text-error"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  className="btn btn-ghost w-full"
                  onClick={() => setIsOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="dota-btn-primary w-full py-3 rounded text-center font-bold block"
                  onClick={() => setIsOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Gold accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent"></div>
    </nav>
  )
}
