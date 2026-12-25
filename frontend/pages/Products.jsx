import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import ProductCard from '../components/ProductCard'

const EMPTY = {
  name: '',
  category_id: 1,
  description: '',
  producer_id: 1,
  supplier_id: 1,
  price: 0,
  unit_id: 1,
  amount: 0,
  discount: 0,
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [refs, setRefs] = useState({
    categories: [],
    producers: [],
    suppliers: [],
    units: [],
  })
  const [sort, setSort] = useState('name_asc')
  const [supplierId, setSupplierId] = useState('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | product
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  const navigate = useNavigate()
  const role = localStorage.getItem('role')
  const token = localStorage.getItem('token')
  const fio = localStorage.getItem('fio') || 'Гость'
  const headers = token ? { token } : {}
  const isStaff = role === '1' || role === '2'
  const isAdmin = role === '1'

  const load = () => {
    axios
      .get('/api/products/')
      .then((r) => setProducts(Array.isArray(r.data) ? r.data : []))
      .catch(() => setProducts([]))
  }

  useEffect(() => {
    document.title = 'Список товаров — Магазин обуви'
    load()
    if (isStaff) {
      axios
        .get('/api/products/refs', { headers })
        .then((r) => {
          if (r.data) {
            setRefs({
              categories: r.data.categories || [],
              producers: r.data.producers || [],
              suppliers: r.data.suppliers || [],
              units: r.data.units || [],
            })
          }
        })
        .catch(() => {})
    }
  }, [isStaff])

  const openForm = (p) => {
    setError('')
    setEditing(p || 'new')
    setForm(
      p
        ? {
            name: p.name ?? '',
            category_id: p.category_id ?? refs.categories[0]?.id ?? 1,
            description: p.description ?? '',
            producer_id: p.producer_id ?? refs.producers[0]?.id ?? 1,
            supplier_id: p.supplier_id ?? refs.suppliers[0]?.id ?? 1,
            price: p.price ?? 0,
            unit_id: p.unit_id ?? refs.units[0]?.id ?? 1,
            amount: p.amount ?? 0,
            discount: p.discount ?? 0,
          }
        : {
            ...EMPTY,
            category_id: refs.categories[0]?.id ?? 1,
            producer_id: refs.producers[0]?.id ?? 1,
            supplier_id: refs.suppliers[0]?.id ?? 1,
            unit_id: refs.units[0]?.id ?? 1,
          }
    )
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const body = {
        ...form,
        category_id: Number(form.category_id),
        producer_id: Number(form.producer_id),
        supplier_id: Number(form.supplier_id),
        unit_id: Number(form.unit_id),
        price: Number(form.price),
        amount: Number(form.amount),
        discount: Number(form.discount),
      }
      if (editing === 'new') {
        await axios.post('/api/products/', body, { headers })
      } else {
        const itemId = editing.article ?? editing.id
        await axios.put(`/api/products/${itemId}`, body, { headers })
      }
      setEditing(null)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка сохранения')
    }
  }

  const remove = async () => {
    if (!window.confirm('Удалить товар?')) return
    try {
      const itemId = editing.article ?? editing.id
      await axios.delete(`/api/products/${itemId}`, { headers })
      setEditing(null)
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка удаления')
    }
  }

  const [field, order] = sort.split('_')
  const q = search.trim().toLowerCase()

  const visible = products
    .filter((p) => !isStaff || !supplierId || String(p.supplier_id) === supplierId)
    .filter(
      (p) =>
        !isStaff ||
        !q ||
        `${p.article ?? ''} ${p.name ?? ''} ${p.description ?? ''} ${p.category ?? ''} ${p.producer ?? ''} ${p.supplier ?? ''}`
          .toLowerCase()
          .includes(q)
    )
    .sort((a, b) => {
      if (!isStaff) {
        return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ru')
      }
      if (field === 'name') {
        const cmp = String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ru')
        return order === 'asc' ? cmp : -cmp
      }
      const cmp = Number(a[field] ?? 0) - Number(b[field] ?? 0)
      return order === 'asc' ? cmp : -cmp
    })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px' }}>
        <h1>Список товаров</h1>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {isStaff && <button onClick={() => navigate('/orders')}>Заказы</button>}
          {isAdmin && <button onClick={() => openForm(null)}>Добавить товар</button>}
          <span>{fio}</span>
          <button onClick={() => { localStorage.clear(); navigate('/login') }}>Выход</button>
        </div>
      </div>

      {isStaff && (
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '10px' }}>
          <input placeholder="Поиск..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name_asc">Название ↑</option>
            <option value="name_desc">Название ↓</option>
            <option value="price_asc">Цена ↑</option>
            <option value="price_desc">Цена ↓</option>
            <option value="amount_asc">Количество ↑</option>
            <option value="amount_desc">Количество ↓</option>
          </select>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Все поставщики</option>
            {refs.suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {editing && (
        <form
          onSubmit={save}
          style={{
            display: 'grid',
            gap: '6px',
            maxWidth: '420px',
            margin: '10px auto',
            padding: '12px',
            border: '2px solid black',
            textAlign: 'left',
          }}
        >
          <h3>{editing === 'new' ? 'Новый товар' : `Товар ${editing.article ?? editing.id}`}</h3>

          <label>Название</label>
          <input
            placeholder="Название"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <label>Категория</label>
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
          >
            {refs.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <label>Описание</label>
          <input
            placeholder="Описание"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <label>Производитель</label>
          <select
            value={form.producer_id}
            onChange={(e) => setForm({ ...form, producer_id: Number(e.target.value) })}
          >
            {refs.producers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <label>Поставщик</label>
          <select
            value={form.supplier_id}
            onChange={(e) => setForm({ ...form, supplier_id: Number(e.target.value) })}
          >
            {refs.suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <label>Единица измерения</label>
          <select
            value={form.unit_id}
            onChange={(e) => setForm({ ...form, unit_id: Number(e.target.value) })}
          >
            {refs.units.map((u) => (
              <option key={u.id} value={u.id}>{u.value}</option>
            ))}
          </select>

          <label>Цена</label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Цена"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />

          <label>Количество</label>
          <input
            type="number"
            min="0"
            placeholder="Количество"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />

          <label>Скидка (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="Скидка %"
            value={form.discount}
            onChange={(e) => setForm({ ...form, discount: e.target.value })}
          />

          {error && <p style={{ color: 'red' }}>{error}</p>}

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit">Сохранить</button>
            {editing !== 'new' && (
              <button type="button" onClick={remove}>Удалить</button>
            )}
            <button type="button" onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </form>
      )}

      {visible.map((p, idx) => (
        <div
          key={p.article ?? p.id ?? idx}
          onClick={() => isAdmin && openForm(p)}
          style={{ cursor: isAdmin ? 'pointer' : 'default' }}
        >
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  )
}