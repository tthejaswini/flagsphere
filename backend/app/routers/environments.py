from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.core.database import get_db
from app.models.models import Environment
from app.schemas.schemas import EnvironmentCreate, EnvironmentResponse

router = APIRouter(prefix="/environments", tags=["Environments"])


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_default: Optional[bool] = None


@router.get("", response_model=List[EnvironmentResponse])
def list_environments(db: Session = Depends(get_db)):
    return db.query(Environment).all()


@router.post("", response_model=EnvironmentResponse, status_code=status.HTTP_201_CREATED)
def create_environment(env_in: EnvironmentCreate, db: Session = Depends(get_db)):
    existing = db.query(Environment).filter(Environment.key == env_in.key).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Environment with key '{env_in.key}' already exists.")
    env = Environment(
        key=env_in.key,
        name=env_in.name,
        description=env_in.description,
        is_default=env_in.is_default
    )
    db.add(env)
    db.commit()
    db.refresh(env)
    return env


@router.put("/{env_id}", response_model=EnvironmentResponse)
def update_environment(env_id: int, env_in: EnvironmentUpdate, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail=f"Environment {env_id} not found.")
    if env_in.name is not None:
        env.name = env_in.name
    if env_in.description is not None:
        env.description = env_in.description
    if env_in.is_default is not None:
        env.is_default = env_in.is_default
    db.commit()
    db.refresh(env)
    return env


@router.delete("/{env_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_environment(env_id: int, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail=f"Environment {env_id} not found.")
    db.delete(env)
    db.commit()
    return None
