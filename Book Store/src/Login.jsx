import { useState } from 'react'
import { api } from './api.js'

function Login({ onBack, onSuccess }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isRegister = mode === 'register'

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register')
    setError('')
    setPassword('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const res = await api('POST', isRegister ? '/register' : '/login', { username, password })
    setLoading(false)
    if (res.ok) {
      setPassword('')
      onSuccess(res.data)
    } else if (res.status === 429) {
      setError('Too many attempts. Please try again later.')
    } else if (isRegister && (res.status === 400 || res.status === 409)) {
      setError(res.data?.error ?? 'Could not create your account')
    } else {
      setError(isRegister ? 'Could not create your account' : 'Authentication Failed')
    }
  }

  return (
    <main className="welcome">
      <h1 className="welcome-title">{isRegister ? 'Create Account' : 'Login'}</h1>
      <form className="login-form" onSubmit={handleSubmit}>
        <label className="login-label" htmlFor="username">
          Username
        </label>
        <input
          id="username"
          className="login-input"
          type="text"
          autoComplete="username"
          maxLength={isRegister ? 30 : 64}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <label className="login-label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          className="login-input"
          type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          minLength={isRegister ? 8 : undefined}
          maxLength={128}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {isRegister && (
          <p className="login-hint">
            Username: 3-30 letters, numbers, dot, dash or underscore. Password: at least 8 characters.
          </p>
        )}
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <div className="welcome-buttons">
          <button type="submit" className="welcome-button" disabled={loading}>
            {isRegister ? 'Register' : 'Login'}
          </button>
          <button type="button" className="welcome-button" onClick={onBack}>
            Back
          </button>
        </div>
        <button type="button" className="login-switch" onClick={switchMode}>
          {isRegister ? 'I already have an account' : 'Create a new account'}
        </button>
      </form>
    </main>
  )
}

export default Login
