"""
Django View Integration Example using FeatureFlagClient SDK
"""
from app.services.sdk import FeatureFlagClient

flag_client = FeatureFlagClient(api_base_url="http://localhost:8000", environment="production")

def dashboard_view(request):
    user_id = request.headers.get("X-User-ID", "user_anon")
    user_groups = getattr(request.user, "groups", [])

    # Evaluate modern UI flag
    enable_dark_glass = flag_client.is_enabled("new_dark_mode_ui", user_id=user_id, groups=user_groups)

    theme = "dark-glassmorphism" if enable_dark_glass else "classic-light"

    return {
        "user_id": user_id,
        "active_theme": theme,
        "feature_flag_eval": enable_dark_glass
    }
