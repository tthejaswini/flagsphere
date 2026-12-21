import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.core.auth import get_current_user, actor_name
from app.core.database import get_db
from app.models.models import Flag, Environment, TargetingRule, UserGroupMembership
from app.schemas.schemas import TargetingRuleCreate, TargetingRuleResponse
from app.services.audit import record_audit
from app.services.cache import invalidate_flag_cache

router = APIRouter(tags=["Targeting & Rollouts"])


def _parse_value(raw: str) -> Any:
    """Query-string values arrive as text; turn them back into a real boolean/number/JSON value."""
    try:
        return json.loads(raw)
    except (ValueError, TypeError):
        return raw


@router.post("/flags/{key}/rules", response_model=TargetingRuleResponse)
def add_targeting_rule(key: str, rule_in: TargetingRuleCreate, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    actor = actor_name(current_user)
    flag = db.query(Flag).filter(Flag.key == key).first()
    if not flag:
        raise HTTPException(status_code=404, detail=f"Flag '{key}' not found.")

    env = db.query(Environment).filter(Environment.id == rule_in.environment_id).first()
    if not env:
        raise HTTPException(status_code=404, detail=f"Environment ID {rule_in.environment_id} not found.")

    rule = TargetingRule(
        flag_id=flag.id,
        environment_id=env.id,
        priority=rule_in.priority,
        rule_type=rule_in.rule_type,
        rule_value=rule_in.rule_value,
        is_active=rule_in.is_active
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)

    invalidate_flag_cache(flag.key)

    record_audit(
        db,
        action=f"ADD_RULE_{rule_in.rule_type.upper()}",
        flag_key=flag.key,
        actor=actor,
        environment_key=env.key,
        after_state={"rule_type": rule.rule_type, "rule_value": rule.rule_value}
    )

    return rule

@router.put("/flags/{key}/rollout")
def update_percentage_rollout(
    key: str,
    environment_key: str,
    percentage: int,
    serve_value: str = "true",
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    actor = actor_name(current_user)
    serve_value = _parse_value(serve_value)   # "true" -> True, "20" -> 20, '{"a":1}' -> dict
    if not (0 <= percentage <= 100):
        raise HTTPException(status_code=400, detail="Percentage must be between 0 and 100.")

    flag = db.query(Flag).filter(Flag.key == key).first()
    if not flag:
        raise HTTPException(status_code=404, detail=f"Flag '{key}' not found.")

    env = db.query(Environment).filter(Environment.key == environment_key).first()
    if not env:
        raise HTTPException(status_code=404, detail=f"Environment '{environment_key}' not found.")

    # Find existing percentage rollout rule or create one
    rule = db.query(TargetingRule).filter(
        TargetingRule.flag_id == flag.id,
        TargetingRule.environment_id == env.id,
        TargetingRule.rule_type == "percentage_rollout"
    ).first()

    before_pct = rule.rule_value.get("percentage") if rule else 0

    if rule:
        rule.rule_value = {"percentage": percentage, "serve_value": serve_value}
        rule.is_active = True
    else:
        rule = TargetingRule(
            flag_id=flag.id,
            environment_id=env.id,
            priority=3,
            rule_type="percentage_rollout",
            rule_value={"percentage": percentage, "serve_value": serve_value},
            is_active=True
        )
        db.add(rule)

    db.commit()
    invalidate_flag_cache(flag.key)

    record_audit(
        db,
        action="UPDATE_ROLLOUT",
        flag_key=flag.key,
        actor=actor,
        environment_key=env.key,
        before_state={"percentage": before_pct},
        after_state={"percentage": percentage, "serve_value": serve_value}
    )

    return {"flag_key": flag.key, "environment": env.key, "percentage": percentage, "serve_value": serve_value}

@router.delete("/rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_targeting_rule(rule_id: int, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    actor = actor_name(current_user)
    rule = db.query(TargetingRule).filter(TargetingRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail=f"Rule ID {rule_id} not found.")

    flag_key = rule.flag.key
    env_key = rule.environment.key
    
    record_audit(
        db,
        action="DELETE_RULE",
        flag_key=flag_key,
        actor=actor,
        environment_key=env_key,
        before_state={"rule_type": rule.rule_type, "rule_value": rule.rule_value}
    )

    db.delete(rule)
    db.commit()
    invalidate_flag_cache(flag_key)
    return None

@router.post("/users/groups")
def add_user_group_membership(user_id: str, group_name: str, db: Session = Depends(get_db)):
    existing = db.query(UserGroupMembership).filter(
        UserGroupMembership.user_id == user_id,
        UserGroupMembership.group_name == group_name
    ).first()

    if not existing:
        m = UserGroupMembership(user_id=user_id, group_name=group_name)
        db.add(m)
        db.commit()
    return {"status": "assigned", "user_id": user_id, "group_name": group_name}
