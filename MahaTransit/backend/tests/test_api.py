from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_stop_search_english_and_marathi():
    r_en = client.get("/api/stops/search", params={"q": "Swargate"})
    assert r_en.status_code == 200
    assert len(r_en.json()) > 0

    r_mr = client.get("/api/stops/search", params={"q": "पुणे"})
    assert r_mr.status_code == 200
    assert len(r_mr.json()) > 0


def test_divisions_and_depots():
    r_div = client.get("/api/divisions")
    assert r_div.status_code == 200
    assert len(r_div.json()) >= 30

    r_dep = client.get("/api/depots", params={"q": "Pune"})
    assert r_dep.status_code == 200
    assert len(r_dep.json()) > 0


def test_journey_plan_raptor_and_csa():
    # Swargate Pune (87079) -> Satara or Baramati or Mumbai via seed DB
    r_stops = client.get("/api/stops/search", params={"q": "SWARGATE"})
    swargate_id = r_stops.json()[0]["stop_id"]
    deps = client.get(f"/api/stops/{swargate_id}/departures").json()
    assert len(deps) > 0
    route_id = deps[0]["route_id"]
    route = client.get(f"/api/routes/{route_id}").json()
    dest_id = route["stops"][-1]["stop_id"]

    for algo in ("raptor", "csa", "td_dijkstra"):
        res = client.post("/api/journey/plan", json={
            "origin_stop_id": swargate_id,
            "destination_stop_id": dest_id,
            "departure_time": "05:00:00",
            "weekday": "monday",
            "algorithm": algo,
        })
        assert res.status_code == 200
        body = res.json()
        assert body["found"] is True
        assert len(body["legs"]) >= 1


def test_crowdsourced_live_ping_and_eta():
    r_stops = client.get("/api/stops/search", params={"q": "SWARGATE"})
    swargate = r_stops.json()[0]
    deps = client.get(f"/api/stops/{swargate['stop_id']}/departures").json()
    trip_id = deps[0]["trip_id"]

    ping = client.post("/api/live/ping", json={
        "trip_id": trip_id,
        "lat": swargate["lat"],
        "lon": swargate["lon"],
        "speed_kmh": 42.5,
    })
    assert ping.status_code == 200
    assert ping.json()["source"] == "crowdsourced_live"

    live = client.get(f"/api/live/trip/{trip_id}")
    assert live.status_code == 200
    assert live.json()["active"] is True
    assert live.json()["position"]["source"] == "crowdsourced_live"

    eta = client.get(f"/api/trips/{trip_id}/eta")
    assert eta.status_code == 200
    assert eta.json()["live_position"] is not None
    assert any(s["is_live_nearest"] for s in eta.json()["stops"])

