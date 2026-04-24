from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from backend.database import get_session
from backend.models import User, UserRole
from backend.schemas import UserCreate, UserUpdate, UserResponse
from backend.security import get_password_hash
from backend.dependencies import get_current_user, role_required

router = APIRouter()

@router.post("/users", response_model=UserResponse)
def create_user(
    *, 
    session: Session = Depends(get_session), 
    user: UserCreate,
    current_user: User = Depends(role_required(UserRole.admin)) # Only Admin can create users
):
    hashed_password = get_password_hash(user.password)
    db_user = User(name=user.name, email=user.email, role=user.role, hashed_password=hashed_password)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user

@router.get("/users", response_model=List[UserResponse])
def read_users(
    session: Session = Depends(get_session),
    current_user: User = Depends(role_required(UserRole.admin)) # Only Admin can view all users
):
    users = session.exec(select(User)).all()
    return users

@router.get("/users/{user_id}", response_model=UserResponse)
def read_user(
    *, 
    session: Session = Depends(get_session), 
    user_id: int,
    current_user: User = Depends(role_required(UserRole.admin)) # Only Admin can view a specific user
):
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(
    *, 
    session: Session = Depends(get_session), 
    user_id: int, 
    user: UserUpdate,
    current_user: User = Depends(role_required(UserRole.admin)) # Only Admin can update users
):
    db_user = session.get(User, user_id)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_data = user.model_dump(exclude_unset=True)
    for key, value in user_data.items():
        if key == "password":
            db_user.hashed_password = get_password_hash(value)
        else:
            setattr(db_user, key, value)
    
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user

@router.delete("/users/{user_id}")
def delete_user(
    *, 
    session: Session = Depends(get_session), 
    user_id: int,
    current_user: User = Depends(role_required(UserRole.admin)) # Only Admin can delete users
):
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    session.delete(user)
    session.commit()
    return {"ok": True}
