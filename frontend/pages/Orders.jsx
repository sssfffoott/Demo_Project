import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const EMPTY = { order_date: new Date().toISOString().slice(0, 10), delivery_date: '', dp_id: '', client_id: '', code: '', status_id: '' }

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [refs, setRefs] = useState({ statuses: [], delivery_points: [], clients: [] })
  const [editing, setEditing] = useState(null) // null | 'new' | order
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const headers = token ? { token } : {}
  const isAdmin = localStorage.getItem('role') === '1'

  const load = () => axios.get('/api/orders/', { headers }).then((r) => setOrders(r.data))

  useEffect(() => {
    document.title = 'Заказы — Магазин обуви'
    load()
    axios.get('/api/orders/refs', { headers }).then((r) => setRefs(r.data))
  }, [])

  const openForm = (o) => {
    setError('')
    setEditing(o || 'new')
    setForm(o ? {
      order_date: o.order_date || '', delivery_date: o.delivery_date || '',
      dp_id: o.dp_id ?? '', client_id: o.client_id ?? '', code: o.code ?? '', status_id: o.status_id ?? '',
    } : {
      ...EMPTY,
      status_id: refs.statuses[0]?.id || '',
      dp_id: refs.delivery_points[0]?.id || '',
      client_id: refs.clients[0]?.id || '',
    })
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const body = {
        order_date: form.order_date,
        delivery_date: form.delivery_date || null,
        dp_id: form.dp_id ? +form.dp_id : null,
        client_id: +form.client_id,
        code: form.code !== '' ? +form.code : null,
        status_id: +form.status_id,
      }
      editing === 'new'
        ? await axios.post('/api/orders/', body, { headers })
        : await axios.put(`/api/orders/${editing.order_number}`, body, { headers })
      setEditing(null)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка сохранения')
    }
  }

  const remove = async () => {
    if (!window.confirm('Удалить заказ?')) return
    await axios.delete(`/api/orders/${editing.order_number}`, { headers })
    setEditing(null)
    load()
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px' }}>
        <h1>Заказы</h1>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button onClick={() => navigate('/products')}>Назад</button>
          {isAdmin && <button onClick={() => openForm(null)}>Добавить заказ</button>}
          <span>{localStorage.getItem('fio') || ''}</span>
          <button onClick={() => { localStorage.clear(); navigate('/login') }}>Выход</button>
        </div>
      </div>

      {editing && (
        <form onSubmit={save} style={{ display: 'grid', gap: '6px', maxWidth: '420px', margin: '10px auto', padding: '12px', border: '2px solid black', textAlign: 'left' }}>
          <h3>{editing === 'new' ? 'Новый заказ' : `Заказ №${editing.order_number}`}</h3>
          <select value={form.status_id} onChange={(e) => setForm({ ...form, status_id: e.target.value })}>
            {refs.statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={form.dp_id} onChange={(e) => setForm({ ...form, dp_id: e.target.value })}>
            {refs.delivery_points.map((d) => <option key={d.id} value={d.id}>{d.address}</option>)}
          </select>
          <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
            {refs.clients.map((c) => <option key={c.id} value={c.id}>{`${c.surname} ${c.name} ${c.patronymic}`}</option>)}
          </select>
          <input type="date" required value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} />
          <input type="date" value={form.delivery_date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} />
          <input type="number" placeholder="Код получения" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit">Сохранить</button>
            {editing !== 'new' && <button type="button" onClick={remove}>Удалить</button>}
            <button type="button" onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </form>
      )}

      {orders.map((o) => (
        <div key={o.order_number} onClick={() => isAdmin && openForm(o)}
          style={{ display: 'grid', gridTemplateColumns: '1fr 200px', border: '2px solid black', margin: '8px 12px', padding: '10px', textAlign: 'left', cursor: isAdmin ? 'pointer' : 'default' }}>
          <div>
            <p><strong>Заказ №{o.order_number}</strong></p>
            <p>Статус: {o.status_name}</p>
            <p>Пункт выдачи: {o.delivery_address || '—'}</p>
            <p>Дата заказа: {o.order_date}</p>
          </div>
          <div style={{ borderLeft: '2px solid black', paddingLeft: '10px', display: 'flex', alignItems: 'center' }}>
            <p>Доставка: {o.delivery_date || '—'}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
