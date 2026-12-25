import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.controllers.auth import router as auth_router
from src.controllers.orders import router as orders_router
from src.controllers.products import router as products_router

app = FastAPI(title="Магазин обуви API", version="1.0.0")
app.include_router(auth_router)
app.include_router(products_router)
app.include_router(orders_router)
app.mount("/api/images", StaticFiles(directory="src/static/images"), name="images")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "Сервис работает"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=True)
