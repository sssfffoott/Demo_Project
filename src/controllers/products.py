import uuid

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from db import query
from src.controllers.auth import require_role

router = APIRouter(prefix="/api/products", tags=["products"])


class ProductBody(BaseModel):
    name: str
    category_id: int
    description: str = ""
    producer_id: int
    supplier_id: int
    price: float
    unit_id: int
    amount: int
    discount: int = 0


def _decode_nvarchar(val) -> str:
    if val is None:
        return ""
    if isinstance(val, (bytes, bytearray)):
        return val.decode("utf-16-le", errors="replace").rstrip("\x00")
    return str(val)


def _validate(b: ProductBody):
    if not b.name.strip() or b.price < 0 or b.amount < 0 or not (0 <= b.discount <= 100):
        raise HTTPException(status_code=400, detail="Проверьте поля: цена/кол-во >= 0, скидка 0..100")


@router.get("/")
async def get_products():
    rows = query(
        """
        SELECT
            p.article,
            p.image,
            CAST(p.name AS VARBINARY(MAX)) AS name_bin,
            CAST(p.description AS VARBINARY(MAX)) AS description_bin,
            p.price,
            p.amount,
            p.discount,
            p.category_id,
            p.producer_id,
            p.supplier_id,
            p.unit_id,
            CAST(c.name AS VARBINARY(MAX)) AS category_bin,
            CAST(pr.name AS VARBINARY(MAX)) AS producer_bin,
            CAST(s.name AS VARBINARY(MAX)) AS supplier_bin,
            CAST(u.value AS VARBINARY(MAX)) AS unit_bin
        FROM products p
        JOIN category c ON c.id = p.category_id
        JOIN producer pr ON pr.id = p.producer_id
        JOIN supplier s ON s.id = p.supplier_id
        JOIN units u ON u.id = p.unit_id
        ORDER BY p.name ASC
        """,
        fetch="all",
    ) or []

    items = [
        {
            "article": r["article"],
            "image": r["image"],
            "name": _decode_nvarchar(r["name_bin"]),
            "description": _decode_nvarchar(r["description_bin"]),
            "price": r["price"],
            "amount": r["amount"],
            "discount": r["discount"],
            "category_id": r["category_id"],
            "producer_id": r["producer_id"],
            "supplier_id": r["supplier_id"],
            "unit_id": r["unit_id"],
            "category": _decode_nvarchar(r["category_bin"]),
            "producer": _decode_nvarchar(r["producer_bin"]),
            "supplier": _decode_nvarchar(r["supplier_bin"]),
            "unit": _decode_nvarchar(r["unit_bin"]),
        }
        for r in rows
    ]
    items.sort(key=lambda x: x["name"].lower())
    return items


@router.get("/refs")
async def get_refs():
    categories_rows = query("SELECT id, CAST(name AS VARBINARY(MAX)) AS name_bin FROM category", fetch="all") or []
    producers_rows = query("SELECT id, CAST(name AS VARBINARY(MAX)) AS name_bin FROM producer", fetch="all") or []
    suppliers_rows = query("SELECT id, CAST(name AS VARBINARY(MAX)) AS name_bin FROM supplier", fetch="all") or []
    units_rows = query("SELECT id, CAST(value AS VARBINARY(MAX)) AS value_bin FROM units ORDER BY id", fetch="all") or []

    categories = [{"id": r["id"], "name": _decode_nvarchar(r["name_bin"])} for r in categories_rows]
    producers = [{"id": r["id"], "name": _decode_nvarchar(r["name_bin"])} for r in producers_rows]
    suppliers = [{"id": r["id"], "name": _decode_nvarchar(r["name_bin"])} for r in suppliers_rows]
    units = [{"id": r["id"], "value": _decode_nvarchar(r["value_bin"])} for r in units_rows]

    categories.sort(key=lambda x: x["name"].lower())
    producers.sort(key=lambda x: x["name"].lower())
    suppliers.sort(key=lambda x: x["name"].lower())

    return {
        "categories": categories,
        "producers": producers,
        "suppliers": suppliers,
        "units": units,
    }


@router.post("/")
async def create_product(body: ProductBody, token: str = Header(None)):
    require_role(token, (1,))
    _validate(body)
    article = uuid.uuid4().hex[:6].upper()
    query(
        """INSERT INTO products (article, name, unit_id, price, supplier_id, producer_id,
           category_id, discount, amount, description) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
        (
            article,
            body.name.strip(),
            body.unit_id,
            round(body.price),
            body.supplier_id,
            body.producer_id,
            body.category_id,
            body.discount,
            body.amount,
            body.description.strip(),
        ),
    )
    return {"article": article}


@router.put("/{article}")
async def update_product(article: str, body: ProductBody, token: str = Header(None)):
    require_role(token, (1,))
    _validate(body)
    rows = query(
        """UPDATE products SET name=%s, unit_id=%s, price=%s, supplier_id=%s, producer_id=%s,
           category_id=%s, discount=%s, amount=%s, description=%s WHERE article=%s""",
        (
            body.name.strip(),
            body.unit_id,
            round(body.price),
            body.supplier_id,
            body.producer_id,
            body.category_id,
            body.discount,
            body.amount,
            body.description.strip(),
            article,
        ),
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return {"article": article}


@router.delete("/{article}")
async def delete_product(article: str, token: str = Header(None)):
    require_role(token, (1,))
    if query("SELECT COUNT(*) AS c FROM order_items WHERE article=%s", (article,), "one")["c"] > 0:
        raise HTTPException(status_code=400, detail="Товар есть в заказе — удалить нельзя")
    if not query("DELETE FROM products WHERE article=%s", (article,)):
        raise HTTPException(status_code=404, detail="Товар не найден")
    return {"deleted": article}