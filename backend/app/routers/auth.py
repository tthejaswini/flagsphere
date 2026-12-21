import re
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.ratelimit import rate_limit
from app.core.auth import hash_password, verify_password, create_access_token, get_current_user
from app.models.models import User

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Slow down password guessing and mass sign-ups (per client address).
_login_limit = rate_limit("login", limit=10, window=60)
_register_limit = rate_limit("register", limit=6, window=60)


# ── Schemas ───────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    username:     str = Field(..., max_length=50)
    email:        str = Field(..., max_length=200)
    display_name: str = Field(..., max_length=100)
    password:     str = Field(..., max_length=128)

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters.")
        return v

    @field_validator("email")
    @classmethod
    def email_looks_valid(cls, v):
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Enter a valid email address.")
        return v

    @field_validator("username")
    @classmethod
    def username_no_spaces(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Username cannot be empty.")
        if " " in v:
            raise ValueError("Username cannot contain spaces.")
        return v.lower()


class TokenResponse(BaseModel):
    access_token: str
    token_type:   str
    username:     str
    display_name: str
    email:        str


# ── REGISTER ──────────────────────────────────────────────────────────────────
@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(_register_limit)])
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """
    Self-registration: creates a new user account and returns a JWT token.
    """
    # Check username taken
    if db.query(User).filter(User.username == body.username).first():
        raise HTTPException(status_code=400, detail="Username already taken.")

    # Check email taken
    if db.query(User).filter(User.email == body.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered.")

    user = User(
        username=body.username,
        email=body.email.lower(),
        display_name=body.display_name.strip() or body.username,
        hashed_password=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(data={"sub": user.username})
    return {
        "access_token": token,
        "token_type":   "bearer",
        "username":     user.username,
        "display_name": user.display_name,
        "email":        user.email,
    }


# ── LOGIN ─────────────────────────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse, dependencies=[Depends(_login_limit)])
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Login with username + password (form-encoded). Returns a JWT bearer token.
    """
    identifier = form_data.username.strip().lower()
    # Accept login by username OR email
    user = db.query(User).filter(User.username == identifier).first()
    if not user:
        user = db.query(User).filter(User.email == identifier).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive.")

    token = create_access_token(data={"sub": user.username})
    return {
        "access_token": token,
        "token_type":   "bearer",
        "username":     user.username,
        "display_name": user.display_name,
        "email":        user.email,
    }


# ── ME ────────────────────────────────────────────────────────────────────────
@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    """Returns the currently logged-in user's info."""
    return current_user


# ── CHANGE PASSWORD ───────────────────────────────────────────────────────────
class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., max_length=128)
    new_password: str = Field(..., max_length=128)

    @field_validator("new_password")
    @classmethod
    def pw_min_length(cls, v):
        if len(v) < 6:
            raise ValueError("New password must be at least 6 characters.")
        return v


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == current_user["id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    user.hashed_password = hash_password(body.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
