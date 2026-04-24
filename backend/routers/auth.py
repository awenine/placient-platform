from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select

from backend.database import get_session
from backend.models import User
from backend.schemas import Token, UserLogin, TokenData
from backend.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS,
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)

router = APIRouter()

@router.post("/token", response_model=Token)
def login_for_access_token(
    response: Response, # Add Response here
    session: Session = Depends(get_session),
    form_data: OAuth2PasswordRequestForm = Depends(),
) -> Any:
    user = session.exec(select(User).where(User.email == form_data.username)).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "user_id": user.id, "role": user.role},
        expires_delta=access_token_expires,
    )
    refresh_token_expires = timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    refresh_token = create_refresh_token(
        data={"sub": user.email, "user_id": user.id, "role": user.role},
        expires_delta=refresh_token_expires,
    )

    # Set HttpOnly cookies
    response.set_cookie(
        key="access_token", 
        value=access_token, 
        httponly=True, 
        expires=access_token_expires.total_seconds(),
        samesite="Lax",
        secure=False, # Set to True in production with HTTPS
    )
    response.set_cookie(
        key="refresh_token", 
        value=refresh_token, 
        httponly=True, 
        expires=refresh_token_expires.total_seconds(),
        samesite="Lax",
        secure=False, # Set to True in production with HTTPS
    )

    return {"access_token": access_token, "token_type": "bearer", "refresh_token": refresh_token}

@router.post("/logout")
def logout_user(response: Response):
    response.delete_cookie(key="access_token", secure=False, httponly=True, samesite="Lax") # Must match set_cookie args
    response.delete_cookie(key="refresh_token", secure=False, httponly=True, samesite="Lax") # Must match set_cookie args
    return {"message": "Successfully logged out"}

@router.get("/verify-token")
def verify_current_token(request: Request, session: Session = Depends(get_session)):
    print(f"Debug: Received headers in verify-token: {request.headers}") # New debug print
    print(f"Debug: Received cookies in verify-token: {request.cookies}") # Existing debug print
    access_token = request.cookies.get("access_token")
    if not access_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    
    try:
        payload = decode_token(access_token)
        user_email: str = payload.get("sub")
        user_role: str = payload.get("role")
        user_id: int = payload.get("user_id")

        if user_email is None or user_role is None or user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")
        
        # Optional: Verify user still exists in DB (for token invalidation)
        user = session.get(User, user_id)
        if user is None or user.email != user_email or str(user.role.value) != user_role:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or role mismatch")

        return {"isAuthenticated": True, "userRole": user_role, "userId": user_id, "userName": user.name}
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
