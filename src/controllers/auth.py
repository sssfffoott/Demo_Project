from fastapi import APIRouter
from passlib.context import CryptContext

from db import getConnection
from pydantic import BaseModel
from jose import jwt
from datetime import datetime, timedelta

router = APIRouter(prefix="/auth", tags=["auth"])

cont = CryptContext(schemes=["bcrypt"], deprecated="auto")

class TokenRequest(BaseModel):
  token: str

class LoginRequest(BaseModel):
  login: str
  password: str

class LoginResponse(BaseModel):
  surname: str
  name: str
  patronymic: str
  token: str

@router.post("/", response_model=LoginResponse)
async def login(body: LoginRequest):
  return checkPass(body) 

@router.post("/checkToken")
async def cToken(body: TokenRequest):
  return checkToken(body.token) 

def checkPass(body: LoginRequest):
  conn = getConnection()
  try:
    cursor = conn.cursor(as_dict=True)
    cursor.execute(f"select login, pass, surname, name, patronymic from users where login = %s", body.login)
    user = cursor.fetchone()
    if cont.verify(body.password, user["pass"]):
      return LoginResponse(
        surname=user["surname"], 
        name=user["name"], 
        patronymic=user["patronymic"],
        token=createToken(user["login"])
      )
  finally:
    conn.close()

def createToken(login: str):
  expired = datetime.utcnow() + timedelta(minutes=60)
  body = {"sub": login, "exp": expired}
  return jwt.encode(body, "random_string" ,"HS256")

def checkToken(token: str):
  payload = jwt.decode(token=token, key="random_string", algorithms="HS256")
  login = payload.get("sub")
  conn = getConnection()
  try:
    cursor = conn.cursor(as_dict=True)
    cursor.execute(f"""
    select login, roles.name 
    from users 
    join roles on roles.id=users.role_id 
    where login = %s
    """, login)
    return cursor.fetchone()
  finally:
    conn.close()



