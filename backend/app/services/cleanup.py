import datetime
from typing import List
from sqlalchemy.orm import Session
from app.models.models import Flag, TargetingRule
from app.schemas.schemas import CleanupSuggestion
from app.core.config import settings

def get_stale_flag_suggestions(db: Session, days_threshold: int = settings.CLEANUP_STALE_DAYS_THRESHOLD) -> List[CleanupSuggestion]:
    """
    Scans flags to surface obsolete flags that create technical debt.
    """
    suggestions = []
    cutoff_date = datetime.datetime.utcnow() - datetime.timedelta(days=days_threshold)
    
    flags = db.query(Flag).all()
    for flag in flags:
        # Reason 1: Fully disabled flags
        if not flag.is_enabled:
            age_days = (datetime.datetime.utcnow() - flag.created_at).days
            suggestions.append(CleanupSuggestion(
                flag_id=flag.id,
                flag_key=flag.key,
                name=flag.name,
                owner_team=flag.owner_team,
                reason="Flag disabled across environments for extended duration",
                days_stale=max(age_days, 1),
                current_status="Disabled",
                is_reviewed=flag.is_reviewed
            ))
            continue

        # Reason 2: 100% Rollout across active percentage rules
        rules = db.query(TargetingRule).filter(
            TargetingRule.flag_id == flag.id,
            TargetingRule.rule_type == "percentage_rollout",
            TargetingRule.is_active == True
        ).all()

        is_100_percent = any(r.rule_value.get("percentage") == 100 for r in rules)
        if is_100_percent:
            age_days = (datetime.datetime.utcnow() - flag.created_at).days
            suggestions.append(CleanupSuggestion(
                flag_id=flag.id,
                flag_key=flag.key,
                name=flag.name,
                owner_team=flag.owner_team,
                reason="Flag is 100% rolled out to all users. Candidate for permanent code incorporation.",
                days_stale=max(age_days, 1),
                current_status="100% Active",
                is_reviewed=flag.is_reviewed
            ))
            continue

        # Reason 3: Old unchanged flag with no active targeting rules
        if flag.created_at < cutoff_date and len(flag.targeting_rules) == 0:
            age_days = (datetime.datetime.utcnow() - flag.created_at).days
            suggestions.append(CleanupSuggestion(
                flag_id=flag.id,
                flag_key=flag.key,
                name=flag.name,
                owner_team=flag.owner_team,
                reason=f"Flag unchanged for over {days_threshold} days with default value fallback",
                days_stale=age_days,
                current_status="Default Active",
                is_reviewed=flag.is_reviewed
            ))

    return suggestions
