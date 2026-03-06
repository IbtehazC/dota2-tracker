import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { signIn } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await signIn(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="dota-card p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center font-bold text-2xl text-primary-content mb-4">
            D2
          </div>
          <h1 className="text-2xl font-bold">
            <span className="gold-text">DOTA2</span> Tracker
          </h1>
          <p className="text-base-content/60 mt-2">Sign in to track your matches</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Email</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="input input-bordered w-full"
              required
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Password</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input input-bordered w-full"
              required
            />
          </div>

          {error && (
            <div className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="dota-btn-primary w-full py-3 rounded font-bold"
          >
            {loading ? (
              <span className="loading loading-spinner"></span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="divider my-6">OR</div>

        <div className="text-center space-y-3">
          <p className="text-base-content/60">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary hover:underline">
              Sign up
            </Link>
          </p>
          <Link to="/forgot-password" className="text-sm text-base-content/60 hover:text-primary">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  )
}
