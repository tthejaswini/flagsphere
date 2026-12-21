import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base
from app.models.models import Flag, Environment, TargetingRule
from app.services.evaluation import evaluate_flag, calculate_rollout_bucket
from app.schemas.schemas import UserContext

# Setup isolated in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    
    # Seed test environment
    env = Environment(key="production", name="Production", is_default=True)
    session.add(env)
    session.commit()

    yield session

    session.close()
    Base.metadata.drop_all(bind=engine)


def test_deterministic_hashing_consistency():
    """Verify that same user_id + flag_key always computes identical bucket."""
    b1 = calculate_rollout_bucket("user_alpha", "flag_new_ui")
    b2 = calculate_rollout_bucket("user_alpha", "flag_new_ui")
    assert b1 == b2
    assert 0 <= b1 < 100


def test_case_1_default_fallback_when_no_rules_match(db):
    """Case 1: Default value returned when no rule matches."""
    flag = Flag(key="test_flag_1", name="Test Flag", type="boolean", default_value=False, is_enabled=True)
    db.add(flag)
    db.commit()

    value, is_enabled, reason = evaluate_flag(db, "test_flag_1", "production", UserContext(user_id="user_123"))
    assert value is False
    assert is_enabled is True
    assert reason == "DEFAULT_FALLBACK"


def test_case_2_disabled_flag_behavior(db):
    """Case 3: Disabled flag always returns default/false regardless of targeting rules."""
    flag = Flag(key="test_disabled_flag", name="Disabled Flag", type="boolean", default_value=False, is_enabled=False)
    db.add(flag)
    db.commit()

    env = db.query(Environment).filter(Environment.key == "production").first()
    rule = TargetingRule(
        flag_id=flag.id,
        environment_id=env.id,
        priority=1,
        rule_type="user_whitelist",
        rule_value={"user_ids": ["user_vip"], "serve_value": True}
    )
    db.add(rule)
    db.commit()

    value, is_enabled, reason = evaluate_flag(db, "test_disabled_flag", "production", UserContext(user_id="user_vip"))
    assert value is False
    assert is_enabled is False
    assert reason == "FLAG_DISABLED"


def test_case_3_user_whitelist_targeting(db):
    """Explicit targeted user ID receives the targeted flag value."""
    flag = Flag(key="test_user_target", name="User Targeting Flag", type="boolean", default_value=False, is_enabled=True)
    db.add(flag)
    db.commit()

    env = db.query(Environment).filter(Environment.key == "production").first()
    rule = TargetingRule(
        flag_id=flag.id,
        environment_id=env.id,
        priority=1,
        rule_type="user_whitelist",
        rule_value={"user_ids": ["user_vip_99"], "serve_value": True}
    )
    db.add(rule)
    db.commit()

    # Targeted user gets True
    val_vip, _, reason_vip = evaluate_flag(db, "test_user_target", "production", UserContext(user_id="user_vip_99"))
    assert val_vip is True
    assert reason_vip == "USER_WHITELIST_MATCH"

    # Non-targeted user falls through to default
    val_other, _, reason_other = evaluate_flag(db, "test_user_target", "production", UserContext(user_id="user_normal_01"))
    assert val_other is False
    assert reason_other == "DEFAULT_FALLBACK"


def test_case_4_empty_or_missing_user_context(db):
    """Case 4: Evaluation works cleanly even with empty or missing user context."""
    flag = Flag(key="test_empty_ctx", name="Empty Context Flag", type="boolean", default_value=True, is_enabled=True)
    db.add(flag)
    db.commit()

    val, is_enabled, reason = evaluate_flag(db, "test_empty_ctx", "production", None)
    assert val is True
    assert is_enabled is True
    assert reason == "DEFAULT_FALLBACK"
