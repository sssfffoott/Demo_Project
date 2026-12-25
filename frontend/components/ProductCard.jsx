import { useState } from 'react'
import placeholder from '../src/assets/picture.png'
import './ProductCard.css'

export default function ProductCard({ product }) {
  const [failed, setFailed] = useState(false)
  const { category, name, description, producer, supplier, price, unit, amount, discount, image } = product
  const src = image && !failed ? `/api/images/${image}` : placeholder
  const hasDiscount = Number(discount) > 0
  const finalPrice = Number((Number(price) * (1 - Number(discount) / 100)).toFixed(2))
  const cardClass = [
    'product-card',
    Number(discount) > 15 && 'big-discount',
    Number(amount) <= 0 && 'out-of-stock',
  ].filter(Boolean).join(' ')

  return (
    <div className={cardClass}>
      <div id="photo">
        <img src={src} alt="Фото" onError={() => setFailed(true)} />
      </div>
      <div id="info">
        <p><strong>{category} | {name}</strong></p>
        <p>Описание товара: {description}</p>
        <p>Производитель: {producer}</p>
        <p>Поставщик: {supplier}</p>
        <p>
          Цена: {hasDiscount
            ? <><span className="old-price">{price}</span> <span className="final-price">{finalPrice}</span></>
            : price}
        </p>
        <p>Единица измерения: {unit}</p>
        <p>Количество на складе: {amount}</p>
      </div>
      <div id="discount">
        <p>Действующая скидка</p>
        <p>{discount}%</p>
      </div>
    </div>
  )
}
