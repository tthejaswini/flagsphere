import hashlib
import time
import logging
from typing import Any, Tuple, Optional
from sqlalchemy.orm import Session
from app.models.models import Flag, Environment, TargetingRule, UserGroupMembership
from app.schemas.schemas import UserContext, EvaluationResponse

logger = logging.getLogger("evaluation_engine")

def calculate_rollout_bucket(user_id: str, flag_key: str) -> int:
    """
    Computes a stable, deterministic 0-99 bucket for a user_id + flag_key pair
    using SHA-256 algorithm.
    """
    input_str = f"{user_id}:{flag_key}"
    hash_bytes = hashlib.sha256(input_str.encode('utf-8')).hexdigest()
    # Convert first 8 hex characters to integer and take mod 100
    bucket = int(hash_bytes[:8], 16) % 100
    return bucket


def evaluate_flag(
    db: Session,
    flag_key: str,
    environment_key: str,
    user_context: Optional[UserContext] = None
) -> Tuple[Any, bool, str]:
    """
    Core decision engine.
    Evaluates flag rules in strict documented priority order:
    1. Disabled State -> default_value (FLAG_DISABLED)
    2. User Whitelist Rule -> rule serve_value (USER_WHITELIST_MATCH)
    3. Group Targeting Rule -> rule serve_value (GROUP_TARGETING_MATCH)
    4. Percentage Rollout -> deterministic 0-99 hash bucket (PERCENTAGE_ROLLOUT_MATCH)
    5. Environment Override -> override_value (ENVIRONMENT_OVERRIDE)
    6. Fallback -> flag.default_value (DEFAULT_FALLBACK)
    """
    if user_context is None:
        user_context = UserContext()

    # 1. Fetch Flag
    flag = db.query(Flag).filter(Flag.key == flag_key).first()
    if not flag:
        return False, False, "FLAG_NOT_FOUND"

    if not flag.is_enabled:
        return flag.default_value, False, "FLAG_DISABLED"

    # 2. Fetch Environment
    env = db.query(Environment).filter(Environment.key == environment_key).first()
    if not env:
        # Fallback to flag default if environment is not registered
        return flag.default_value, True, "ENVIRONMENT_NOT_FOUND_DEFAULT_FALLBACK"

    # Fetch active targeting rules for this flag & environment ordered by priority (1 = highest priority)
    rules = db.query(TargetingRule).filter(
        TargetingRule.flag_id == flag.id,
        TargetingRule.environment_id == env.id,
        TargetingRule.is_active == True
    ).order_by(TargetingRule.priority.asc()).all()

    user_id = user_context.user_id
    user_groups = set(user_context.groups or [])

    # If user_id is provided, augment user_groups with stored DB memberships
    if user_id:
        db_memberships = db.query(UserGroupMembership.group_name).filter(
            UserGroupMembership.user_id == user_id
        ).all()
        for (g_name,) in db_memberships:
            user_groups.add(g_name)

    # 2. Check User Whitelist Rules
    user_rules = [r for r in rules if r.rule_type == "user_whitelist"]
    for rule in user_rules:
        target_users = rule.rule_value.get("user_ids", [])
        if user_id and user_id in target_users:
            serve_val = rule.rule_value.get("serve_value", True)
            return serve_val, True, "USER_WHITELIST_MATCH"

    # 3. Check Group Membership Rules
    group_rules = [r for r in rules if r.rule_type == "group_membership"]
    for rule in group_rules:
        target_groups = set(rule.rule_value.get("groups", []))
        if user_groups.intersection(target_groups):
            serve_val = rule.rule_value.get("serve_value", True)
            return serve_val, True, "GROUP_TARGETING_MATCH"

    # 4. Check Percentage Rollout Rules
    rollout_rules = [r for r in rules if r.rule_type == "percentage_rollout"]
    for rule in rollout_rules:
        pct = rule.rule_value.get("percentage", 0)
        serve_val = rule.rule_value.get("serve_value", True)
        if user_id:
            bucket = calculate_rollout_bucket(user_id, flag_key)
            if bucket < pct:
                return serve_val, True, "PERCENTAGE_ROLLOUT_MATCH"
            else:
                # User fell outside rollout percentage bucket, continue to lower priority rules
                pass
        else:
            # If no user_id is passed for rollout, fallback to rollout off or continue
            pass

    # 5. Check Environment Override Rules
    env_override_rules = [r for r in rules if r.rule_type == "environment_override"]
    for rule in env_override_rules:
        override_val = rule.rule_value.get("override_value")
        return override_val, True, "ENVIRONMENT_OVERRIDE"

    # 6. Fallback to Flag Default Value
    return flag.default_value, True, "DEFAULT_FALLBACK"
