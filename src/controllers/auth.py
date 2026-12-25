from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException
from jose import jwt
from passlib.context import CryptContext
from pydantic import BaseModel

from db import query

router = APIRouter(prefix="/api/auth", tags=["auth"])
cont = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET = "random_string"


class LoginRequest(BaseModel):
    login: str
    password: str


class TokenRequest(BaseModel):
    token: str


def _decode_nvarchar(val) -> str:
    if val is None:
        return ""
    if isinstance(val, (bytes, bytearray)):
        return val.decode("utf-16-le", errors="replace").rstrip("\x00")
    return str(val)


def create_token(login: str):
    exp = datetime.utcnow() + timedelta(minutes=60)
    return jwt.encode({"sub": login, "exp": exp}, SECRET, "HS256")


def get_role(token: str | None):
    if not token:
        return None
    try:
        login = jwt.decode(token, SECRET, algorithms=["HS256"]).get("sub")
        row = query("SELECT role_id FROM users WHERE login = %s", (login,), "one")
        return row["role_id"] if row else None
    except Exception:
        return None


def require_role(token: str | None, roles: tuple[int, ...]):
    if get_role(token) not in roles:
        raise HTTPException(status_code=403, detail="Недостаточно прав")


@router.post("/")
async def login(body: LoginRequest):
    user = query(
        """
        SELECT
            id,
            role_id,
            login,
            pass,
            CAST(surname AS VARBINARY(MAX)) AS surname_bin,
            CAST(name AS VARBINARY(MAX)) AS name_bin,
            CAST(patronymic AS VARBINARY(MAX)) AS patronymic_bin
        FROM users
        WHERE login = %s
        """,
        (body.login,),
        "one",
    )
    if not user or not cont.verify(body.password, user["pass"]):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    return {
        "surname": _decode_nvarchar(user["surname_bin"]),
        "name": _decode_nvarchar(user["name_bin"]),
        "patronymic": _decode_nvarchar(user["patronymic_bin"]),
        "token": create_token(user["login"]),
        "role": user["role_id"],
    }


@router.post("/checkToken")
async def check_token(body: TokenRequest):
    return {"role_id": get_role(body.token)}