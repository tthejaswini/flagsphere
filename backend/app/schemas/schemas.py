from pydantic import BaseModel, Field
from typing import Optional, Any, List, Dict
import datetime

# --- Environment Schemas ---
class EnvironmentBase(BaseModel):
    key: str = Field(..., example="production")
    name: str = Field(..., example="Production Environment")
    description: Optional[str] = None
    is_default: bool = False

class EnvironmentCreate(EnvironmentBase):
    pass

class EnvironmentResponse(EnvironmentBase):
    id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# --- Targeting Rule Schemas ---
class TargetingRuleBase(BaseModel):
    environment_id: int
    priority: int = 1
    rule_type: str = Field(..., example="user_whitelist") # user_whitelist, group_membership, percentage_rollout, environment_override
    rule_value: Dict[str, Any]
    is_active: bool = True

class TargetingRuleCreate(TargetingRuleBase):
    pass

class TargetingRuleResponse(TargetingRuleBase):
    id: int
    flag_id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# --- Flag Schemas ---
class FlagBase(BaseModel):
    key: str = Field(..., example="new_checkout_v2")
    name: str = Field(..., example="New Checkout V2 Flow")
    type: str = Field(default="boolean", example="boolean") # boolean, string, number, json
    default_value: Any = Field(default=False)
    is_enabled: bool = True
    description: Optional[str] = None
    owner_team: str = "Core Platform"

class FlagCreate(FlagBase):
    pass

class FlagUpdate(BaseModel):
    name: Optional[str] = None
    default_value: Optional[Any] = None
    is_enabled: Optional[bool] = None
    description: Optional[str] = None
    owner_team: Optional[str] = None

class FlagResponse(FlagBase):
    id: int
    is_reviewed: bool
    reviewed_at: Optional[datetime.datetime] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    targeting_rules: List[TargetingRuleResponse] = []

    class Config:
        from_attributes = True


# --- User Context & Evaluation ---
class UserContext(BaseModel):
    user_id: Optional[str] = None
    groups: List[str] = []
    attributes: Dict[str, Any] = {}

class EvaluationRequest(BaseModel):
    flag_key: str
    environment: str = "production"
    user_context: Optional[UserContext] = Field(default_factory=UserContext)

class EvaluationResponse(BaseModel):
    flag_key: str
    environment: str
    value: Any
    is_enabled: bool
    reason: str  # e.g., "USER_WHITELIST_MATCH", "GROUP_TARGETING_MATCH", "PERCENTAGE_ROLLOUT_MATCH", "ENVIRONMENT_OVERRIDE", "DEFAULT_FALLBACK", "FLAG_DISABLED"
    eval_time_ms: float
    cached: bool = False


# --- Audit Log Schemas ---
class AuditLogResponse(BaseModel):
    id: int
    timestamp: datetime.datetime
    actor: str
    action: str
    flag_key: str
    environment_key: Optional[str] = None
    before_state: Optional[Dict[str, Any]] = None
    after_state: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


# --- Analytics Schemas ---
class AnalyticsPoint(BaseModel):
    time_bucket: str
    eval_count: int

class AnalyticsResponse(BaseModel):
    flag_key: str
    environment_key: str
    total_evaluations: int
    data_points: List[AnalyticsPoint]


# --- Cleanup Tooling Schemas ---
class CleanupSuggestion(BaseModel):
    flag_id: int
    flag_key: str
    name: str
    owner_team: str
    reason: str
    days_stale: int
    current_status: str
    is_reviewed: bool
