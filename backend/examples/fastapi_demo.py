"""
FastAPI Consumer Integration Example using FeatureFlagClient SDK
"""
from fastapi import FastAPI, Header
from app.services.sdk import FeatureFlagClient

app = FastAPI(title="Demo E-Commerce Service")

# Initialize SDK client pointing to Feature Flag Governance API
flag_client = FeatureFlagClient(api_base_url="http://localhost:8000", environment="production")

@app.on_event("startup")
def startup():
    flag_client.start_auto_refresh()

@app.get("/checkout")
def process_checkout(x_user_id: str = Header(default="user_guest")):
    # Evaluate feature flag for this user
    use_v2_flow = flag_client.is_enabled("checkout_v2_flow", user_id=x_user_id)

    if use_v2_flow:
        return {
            "status": "success",
            "flow": "1-Click Accelerated Checkout V2",
            "user_id": x_user_id,
            "feature_flag": "checkout_v2_flow=ENABLED"
        }
    else:
        return {
            "status": "success",
            "flow": "Standard Multi-Step Checkout V1",
            "user_id": x_user_id,
            "feature_flag": "checkout_v2_flow=DISABLED"
        }
