from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Optional, Any, List, Dict, Literal
import datetime

# Keys appear in URLs, cache keys and analytics, so keep them simple and predictable.
KEY_PATTERN = r"^[a-z0-9][a-z0-9_.-]{0,98}$"
FLAG_TYPES = ("boolean", "string", "number", "json")

# --- Environment Schemas ---
class EnvironmentBase(BaseModel):
    key: str = Field(..., example="production")
    name: str = Field(..., example="Production Environment")
    description: Optional[str] = None
    is_default: bool = False

class EnvironmentCreate(EnvironmentBase):
    key: str = Field(..., pattern=KEY_PATTERN, description="lowercase letters, digits, _ - .")
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=255)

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
    priority: int = Field(default=1, ge=1, le=100)
    rule_type: Literal["user_whitelist", "group_membership", "percentage_rollout", "environment_override"]

    @model_validator(mode="after")
    def check_rule_value(self):
        v, t = self.rule_value, self.rule_type
        if t == "user_whitelist":
            ids = v.get("user_ids")
            if not isinstance(ids, list) or not all(isinstance(i, str) and i for i in ids) or len(ids) > 1000:
                raise ValueError("user_whitelist needs rule_value.user_ids: a list of user ID strings.")
        elif t == "group_membership":
            groups = v.get("groups")
            if not isinstance(groups, list) or not all(isinstance(g, str) and g for g in groups):
                raise ValueError("group_membership needs rule_value.groups: a list of group names.")
        elif t == "percentage_rollout":
            pct = v.get("percentage")
            if isinstance(pct, bool) or not isinstance(pct, int) or not 0 <= pct <= 100:
                raise ValueError("percentage_rollout needs rule_value.percentage: a whole number from 0 to 100.")
        elif t == "environment_override" and "override_value" not in v:
            raise ValueError("environment_override needs rule_value.override_value.")
        return self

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
    key: str = Field(..., pattern=KEY_PATTERN, description="lowercase letters, digits, _ - .")
    name: str = Field(..., min_length=1, max_length=150)
    type: Literal["boolean", "string", "number", "json"] = "boolean"
    description: Optional[str] = Field(default=None, max_length=2000)
    owner_team: str = Field(default="Core Platform", min_length=1, max_length=100)

    @field_validator("owner_team", mode="before")
    @classmethod
    def blank_owner_means_default(cls, v):
        # The form leaves this empty when the user skips it.
        return v.strip() if isinstance(v, str) and v.strip() else "Core Platform"

    @model_validator(mode="after")
    def default_matches_type(self):
        v, t = self.default_value, self.type
        ok = {
            "boolean": isinstance(v, bool),
            "string": isinstance(v, str),
            "number": isinstance(v, (int, float)) and not isinstance(v, bool),
            "json": isinstance(v, (dict, list)),
        }[t]
        if not ok:
            raise ValueError(f"default_value must be a {t} for a {t} flag.")
        return self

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
