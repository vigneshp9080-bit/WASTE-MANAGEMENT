from fastapi import FastAPI
from app.database import engine, Base
from app.routes import auth_routes

app = FastAPI()

Base.metadata.create_all(bind=engine)

app.include_router(auth_routes.router)

@app.get("/")
def home():
    return {"message": "EcoSmart API Running"}