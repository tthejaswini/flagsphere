import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.models.models import Environment, Flag, TargetingRule, UserGroupMembership, User

# Added 'auth' to the imports here:
from app.routers import health, environments, flags, targeting, evaluate, audit, analytics, cleanup, auth

# Initialize Database Schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Application Feature Planning and Release Governance System REST API"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(health.router)
app.include_router(environments.router)
app.include_router(flags.router)
app.include_router(targeting.router)
app.include_router(evaluate.router)
app.include_router(audit.router)
app.include_router(analytics.router)
app.include_router(cleanup.router)
# Added the auth router here:
app.include_router(auth.router)


@app.on_event("startup")
def seed_initial_data():
    """Seeds default environments and demonstration feature flags on server launch."""
    db = SessionLocal()
    try:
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