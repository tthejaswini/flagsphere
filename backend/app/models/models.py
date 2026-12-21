import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, JSON, Index
from sqlalchemy.orm import relationship
from app.core.database import Base

class Environment(Base):
    __tablename__ = "environments"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    description = Column(String(255), nullable=True)
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    targeting_rules = relationship("TargetingRule", back_populates="environment", cascade="all, delete-orphan")


class Flag(Base):
    __tablename__ = "flags"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    type = Column(String(20), default="boolean", nullable=False)  # boolean, string, number, json
    default_value = Column(JSON, nullable=False)  # e.g., true / false / "v2" / 10
    is_enabled = Column(Boolean, default=True, nullable=False)
    description = Column(Text, nullable=True)
    owner_team = Column(String(100), default="Core Platform", nullable=False)
    
    # Governance & Cleanup metadata
    is_reviewed = Column(Boolean, default=False)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    targeting_rules = relationship("TargetingRule", back_populates="flag", cascade="all, delete-orphan")
    versions = relationship("FlagVersion", back_populates="flag", cascade="all, delete-orphan")


class FlagVersion(Base):
    __tablename__ = "flag_versions"

    id = Column(Integer, primary_key=True, index=True)
    flag_id = Column(Integer, ForeignKey("flags.id", ondelete="CASCADE"), nullable=False)
    version = Column(Integer, nullable=False)
    configuration_snapshot = Column(JSON, nullable=False)
    created_by = Column(String(100), default="system")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    flag = relationship("Flag", back_populates="versions")


class TargetingRule(Base):
    __tablename__ = "targeting_rules"

    id = Column(Integer, primary_key=True, index=True)
    flag_id = Column(Integer, ForeignKey("flags.id", ondelete="CASCADE"), nullable=False)
    environment_id = Column(Integer, ForeignKey("environments.id", ondelete="CASCADE"), nullable=False)
    
    # priority: lower number = higher evaluation priority
    # Rule types: 'user_whitelist', 'group_membership', 'percentage_rollout', 'environment_override'
    priority = Column(Integer, default=1, nullable=False)
    rule_type = Column(String(50), nullable=False)
    
    # Stores rule specifics:
    # e.g. for user_whitelist: {"user_ids": ["user_101", "user_102"], "serve_value": true}
    # e.g. for group_membership: {"groups": ["beta_users", "internal_team"], "serve_value": true}
    # e.g. for percentage_rollout: {"percentage": 35, "serve_value": true}
    # e.g. for environment_override: {"override_value": false, "enabled": true}
    rule_value = Column(JSON, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    flag = relationship("Flag", back_populates="targeting_rules")
    environment = relationship("Environment", back_populates="targeting_rules")

    __table_args__ = (
        Index("idx_flag_env", "flag_id", "environment_id"),
    )


class UserGroupMembership(Base):
    __tablename__ = "user_group_memberships"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(100), index=True, nullable=False)
    group_name = Column(String(100), index=True, nullable=False)  # e.g. beta_users, premium_plan, internal_team
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    __table_args__ = (
        Index("idx_user_group", "user_id", "group_name", unique=True),
    )


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    actor = Column(String(100), default="Admin User", index=True)
    action = Column(String(50), nullable=False)  # CREATE_FLAG, UPDATE_FLAG, UPDATE_RULE, ROLLOUT_CHANGE, TOGGLE_FLAG
    flag_key = Column(String(100), index=True, nullable=False)
    environment_key = Column(String(50), nullable=True)
    before_state = Column(JSON, nullable=True)
    after_state = Column(JSON, nullable=True)


class User(Base):
    """Registered application users — used for authentication."""
    __tablename__ = "users"

    id           = Column(Integer, primary_key=True, index=True)
    username     = Column(String(100), unique=True, index=True, nullable=False)
    email        = Column(String(200), unique=True, index=True, nullable=False)
    display_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active    = Column(Boolean, default=True)
    created_at   = Column(DateTime, default=datetime.datetime.utcnow)


class EvaluationAnalytics(Base):
    __tablename__ = "evaluation_analytics"

    id = Column(Integer, primary_key=True, index=True)
    flag_key = Column(String(100), index=True, nullable=False)
    environment_key = Column(String(50), nullable=False)
    eval_count = Column(Integer, default=0)
    time_bucket = Column(String(20), index=True, nullable=False)  # YYYY-MM-DD-HH
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    __table_args__ = (
        Index("idx_flag_env_bucket", "flag_key", "environment_key", "time_bucket", unique=True),
    )
