from typing import Optional
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select
from backend.database import get_session
from backend.models import User, UserRole
from backend.security import decode_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)

async def get_current_user(request: Request, session: Session = Depends(get_session), token: Optional[str] = Depends(oauth2_scheme)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Try to get token from Authorization header first
    access_token = token

    # If not in header, try to get from HttpOnly cookie
    if not access_token:
        access_token = request.cookies.get("access_token")

    if not access_token:
        raise credentials_exception

    try:
        payload = decode_token(access_token)
        user_email: str = payload.get("sub")
        user_id: int = payload.get("user_id")
        user_role: str = payload.get("role")

        if user_email is None or user_id is None or user_role is None:
            raise credentials_exception
        
        user = session.exec(select(User).where(User.id == user_id)).first()
        if user is None or user.email != user_email or str(user.role.value) != user_role: # Compare role enum value
            raise credentials_exception
        
        return user
    except HTTPException as e:
        raise e
    except Exception:
        raise credentials_exception

def role_required(role: UserRole):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role != role:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted")
        return current_user
    return role_checker
