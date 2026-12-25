import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import './Login.css'

export default function Login() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const { data } = await axios.post('/api/auth/', { login, password })
      localStorage.removeItem('guest')
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.role)
      const fio = [data.surname, data.name, data.patronymic].filter(Boolean).join(' ')
      localStorage.setItem('fio', fio)
      navigate('/products')
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка входа')
    }
  }

  const enterGuest = () => {
    localStorage.clear()
    localStorage.setItem('guest', '1')
    navigate('/products')
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <h2>Авторизация</h2>
      <input placeholder="Логин" required value={login} onChange={(e) => setLogin(e.target.value)} />
      <input placeholder="Пароль" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Войти</button>
      <button type="button" onClick={enterGuest}>Войти как гость</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  )
}
