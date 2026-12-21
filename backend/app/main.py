import datetime
import os
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.auth import get_current_user
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.models.models import Environment, Flag, TargetingRule, UserGroupMembership, User

# Added 'auth' to the imports here:
from app.routers import health, environments, flags, targeting, evaluate, audit, analytics, cleanup, auth

# Initialize Database Schema
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_initial_data()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Application Feature Planning and Release Governance System REST API",
    lifespan=lifespan,
)

# CORS: the browser app sends a Bearer token (not cookies), so credentials are off.
# Set CORS_ORIGINS="https://theja.win,https://example.com" to restrict; default is open.
_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Cache-Control", "no-store")   # answers can be private or change at any moment
    return response


# Register Routers.
# Public: health check, flag evaluation (for SDKs), and login/register.
# Everything else needs a logged-in user.
_private = [Depends(get_current_user)]
app.include_router(health.router)
app.include_router(evaluate.router)
app.include_router(auth.router)
for _r in (environments, flags, targeting, audit, analytics, cleanup):
    app.include_router(_r.router, dependencies=_private)


DEMO_USERNAME = "demo"
DEMO_PASSWORD = "demo1234"


def seed_initial_data():
    """Seeds default environments and demonstration feature flags on server launch."""
    db = SessionLocal()
    try:
        # 0. A ready-made demo login, so visitors can look around without signing up.
        from app.core.auth import hash_password
        if not db.query(User).filter(User.username == DEMO_USERNAME).first():
            db.add(User(username=DEMO_USERNAME, email="demo@flagsphere.example",
                        display_name="Demo User", hashed_password=hash_password(DEMO_PASSWORD)))
            db.commit()

        # 1. Seed Environments
        if db.query(Environment).count() == 0:
            env_dev = Environment(key="development", name="Development", description="Local dev environment", is_default=True)
            env_stg = Environment(key="staging", name="Staging", description="Pre-production staging environment")
            env_prd = Environment(key="production", name="Production", description="Live production environment")
            db.add_all([env_dev, env_stg, env_prd])
            db.commit()

        # 2. Seed Default User Group Memberships
        if db.query(UserGroupMembership).count() == 0:
            m1 = UserGroupMembership(user_id="user_101", group_name="beta_testers")
            m2 = UserGroupMembership(user_id="user_102", group_name="premium_users")
            m3 = UserGroupMembership(user_id="admin_01", group_name="internal_team")
            db.add_all([m1, m2, m3])
            db.commit()

        # 3. Seed Demo Feature Flags
        if db.query(Flag).count() == 0:
            prd_env = db.query(Environment).filter(Environment.key == "production").first()

            # Flag 1: Boolean Dark Mode Redesign
            flag_dark = Flag(
                key="new_dark_mode_ui",
                name="Modern Dark Glassmorphism UI",
                type="boolean",
                default_value=False,
                is_enabled=True,
                description="Enables the premium glassmorphism dark theme for users",
                owner_team="Frontend Core"
            )
            
            # Flag 2: Percentage Rollout Checkout V2
            flag_checkout = Flag(
                key="checkout_v2_flow",
                name="Checkout V2 Streamlined Flow",
                type="boolean",
                default_value=False,
                is_enabled=True,
                description="Controls 35% rollout of the simplified 1-click checkout flow",
                owner_team="Growth & Conversion"
            )

            # Flag 3: JSON Config Search Algorithm
            flag_algo = Flag(
                key="search_relevance_config",
                name="Search Relevance Algorithm Parameters",
                type="json",
                default_value={"algorithm": "v1_tf_idf", "max_results": 20},
                is_enabled=True,
                description="JSON parameters configuring the search ranking engine",
                owner_team="Search AI"
            )

            # Flag 4: Legacy Stale Flag
            flag_stale = Flag(
                key="deprecated_v1_header",
                name="Legacy V1 Header Flag",
                type="boolean",
                default_value=False,
                is_enabled=False,
                description="Obsolete flag for legacy header navigation component",
                owner_team="Platform Tech Debt",
                created_at=datetime.datetime.utcnow() - datetime.timedelta(days=45)
            )

            db.add_all([flag_dark, flag_checkout, flag_algo, flag_stale])
            db.commit()

            # Add Targeting Rules for Checkout V2 (35% rollout)
            if prd_env:
                rule_rollout = TargetingRule(
                    flag_id=flag_checkout.id,
                    environment_id=prd_env.id,
                    priority=3,
                    rule_type="percentage_rollout",
                    rule_value={"percentage": 35, "serve_value": True},
                    is_active=True
                )
                rule_whitelist = TargetingRule(
                    flag_id=flag_dark.id,
                    environment_id=prd_env.id,
                    priority=1,
                    rule_type="user_whitelist",
                    rule_value={"user_ids": ["user_101", "vip_tester_99"], "serve_value": True},
                    is_active=True
                )
                db.add_all([rule_rollout, rule_whitelist])
                db.commit()

    finally:
        db.close()


@app.get("/")
def root():
    return {
        "message": "Application Feature Planning & Release Governance API",
        "docs": "/docs",
        "health": "/health"
    }