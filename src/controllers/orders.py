from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from db import query
from src.controllers.auth import require_role

router = APIRouter(prefix="/api/orders", tags=["orders"])


class OrderBody(BaseModel):
    order_date: str
    delivery_date: str | None = None
    dp_id: int | None = None
    client_id: int
    code: int | None = None
    status_id: int


@router.get("/")
async def get_orders(token: str = Header(None)):
    require_role(token, (1, 2))
    return query("""
        SELECT o.*, s.name AS status_name, dp.address AS delivery_address
        FROM orders o
        JOIN status s ON s.id = o.status_id
        LEFT JOIN delivery_points dp ON dp.id = o.dp_id
        ORDER BY o.order_number DESC
    """, fetch="all")


@router.get("/refs")
async def get_refs(token: str = Header(None)):
    require_role(token, (1, 2))
    return {
        "statuses": query("SELECT id, name FROM status ORDER BY id", fetch="all"),
        "delivery_points": query("SELECT id, address FROM delivery_points ORDER BY id", fetch="all"),
        "clients": query("SELECT id, surname, name, patronymic FROM users ORDER BY surname", fetch="all"),
    }


@router.post("/")
async def create_order(body: OrderBody, token: str = Header(None)):
    require_role(token, (1,))
    num = query("SELECT ISNULL(MAX(order_number),0)+1 AS n FROM orders", fetch="one")["n"]
    query(
        """INSERT INTO orders (order_number, order_date, delivery_date, dp_id, client_id, code, status_id)
           VALUES (%s,%s,%s,%s,%s,%s,%s)""",
        (num, body.order_date, body.delivery_date or None, body.dp_id, body.client_id, body.code, body.status_id),
    )
    return {"order_number": num}


@router.put("/{order_number}")
async def update_order(order_number: int, body: OrderBody, token: str = Header(None)):
    require_role(token, (1,))
    rows = query(
        """UPDATE orders SET order_date=%s, delivery_date=%s, dp_id=%s,
           client_id=%s, code=%s, status_id=%s WHERE order_number=%s""",
        (body.order_date, body.delivery_date or None, body.dp_id, body.client_id,
         body.code, body.status_id, order_number),
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return {"order_number": order_number}


@router.delete("/{order_number}")
async def delete_order(order_number: int, token: str = Header(None)):
    require_role(token, (1,))
    query("DELETE FROM order_items WHERE order_number=%s", (order_number,))
    if not query("DELETE FROM orders WHERE order_number=%s", (order_number,)):
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return {"deleted": order_number}
