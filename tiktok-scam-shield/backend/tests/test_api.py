import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data


@pytest.mark.asyncio
async def test_list_profiles_empty(client: AsyncClient):
    response = await client.get("/api/v1/profiles/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 0


@pytest.mark.asyncio
async def test_list_analyses_empty(client: AsyncClient):
    response = await client.get("/api/v1/analysis/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_dashboard_overview_empty(client: AsyncClient):
    response = await client.get("/api/v1/dashboard/overview")
    assert response.status_code == 200
    data = response.json()
    assert "total_profiles" in data
    assert "risk_distribution" in data
    assert "average_risk_score" in data


@pytest.mark.asyncio
async def test_dashboard_risk_breakdown(client: AsyncClient):
    response = await client.get("/api/v1/dashboard/risk-breakdown")
    assert response.status_code == 200
    data = response.json()
    assert "categories" in data


@pytest.mark.asyncio
async def test_dashboard_top_threats(client: AsyncClient):
    response = await client.get("/api/v1/dashboard/top-threats")
    assert response.status_code == 200
    data = response.json()
    assert "threats" in data


@pytest.mark.asyncio
async def test_dashboard_flag_analytics(client: AsyncClient):
    response = await client.get("/api/v1/dashboard/flag-analytics")
    assert response.status_code == 200
    data = response.json()
    assert "flags" in data


@pytest.mark.asyncio
async def test_reports_empty(client: AsyncClient):
    response = await client.get("/api/v1/reports/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_blocker_status(client: AsyncClient):
    response = await client.get("/api/v1/blocker/status")
    assert response.status_code == 200
    data = response.json()
    assert "logged_in" in data


@pytest.mark.asyncio
async def test_analyze_profile_not_found(client: AsyncClient):
    response = await client.post("/api/v1/profiles/analyze/nonexistent_user_xyz")
    assert response.status_code in (200, 400)


@pytest.mark.asyncio
async def test_get_profile_not_found(client: AsyncClient):
    response = await client.get("/api/v1/profiles/nonexistent_user_xyz")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_analysis_not_found(client: AsyncClient):
    response = await client.get("/api/v1/analysis/99999")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_block_user_not_found(client: AsyncClient):
    response = await client.post("/api/v1/blocker/block", json={"username": "nonexistent_user_xyz"})
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_report_live_not_found(client: AsyncClient):
    response = await client.post(
        "/api/v1/blocker/report-live",
        json={"username": "nonexistent_user_xyz", "reason": "spam"},
    )
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_export_report_not_found(client: AsyncClient):
    response = await client.get("/api/v1/reports/99999/export")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_extension_check_profile(client: AsyncClient):
    response = await client.get("/api/v1/profiles/check/testuser")
    assert response.status_code == 200
    data = response.json()
    assert "username" in data
    assert "is_blocked" in data
    assert "risk_score" in data
    assert "risk_level" in data


@pytest.mark.asyncio
async def test_extension_sync_blocked_users(client: AsyncClient):
    response = await client.post(
        "/api/v1/profiles/sync",
        json={"blocked_users": ["user1", "user2"]},
    )
    assert response.status_code in (200, 401)
