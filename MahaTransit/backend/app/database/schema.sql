-- MahaTransit PostgreSQL + PostGIS Normalized Transit Schema
-- Designed for MSRTC statewide operations with GTFS Schedule & GTFS-Realtime compatibility

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- 1. PROVENANCE & SYNC AUDIT
-- ============================================================================

CREATE TABLE data_sources (
    source_id       SERIAL PRIMARY KEY,
    source_name     TEXT NOT NULL UNIQUE,       -- e.g., 'msrtc_mobile_api', 'msrtc_gtfs_seed', 'official_vts_pis', 'osm_landmark'
    source_type     TEXT NOT NULL,              -- 'api', 'gtfs', 'manual', 'crowdsourced'
    base_url        TEXT,
    license_notes   TEXT,
    is_official     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE data_sync_logs (
    sync_id         BIGSERIAL PRIMARY KEY,
    source_id       INTEGER NOT NULL REFERENCES data_sources(source_id),
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at     TIMESTAMPTZ,
    status          TEXT NOT NULL,              -- 'running', 'success', 'partial', 'failed'
    records_read    INTEGER DEFAULT 0,
    records_written INTEGER DEFAULT 0,
    error_summary   TEXT
);

-- ============================================================================
-- 2. ADMINISTRATIVE & PHYSICAL INFRASTRUCTURE
-- ============================================================================

CREATE TABLE divisions (
    division_id     TEXT PRIMARY KEY,
    division_name   TEXT NOT NULL,
    division_name_mr TEXT,
    region          TEXT,                       -- e.g., Konkan, Pune, Nashik, Chhatrapati Sambhajinagar, Amravati, Nagpur
    source_id       INTEGER REFERENCES data_sources(source_id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

CREATE TABLE depots (
    depot_id        TEXT PRIMARY KEY,
    division_id     TEXT REFERENCES divisions(division_id),
    depot_name      TEXT NOT NULL,
    depot_name_mr   TEXT,
    depot_code      TEXT UNIQUE,
    location        GEOGRAPHY(Point, 4326),
    contact_phone   TEXT,
    source_id       INTEGER REFERENCES data_sources(source_id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_depots_location ON depots USING GIST (location);

CREATE TABLE bus_stands (
    bus_stand_id    TEXT PRIMARY KEY,
    depot_id        TEXT REFERENCES depots(depot_id),
    stand_name      TEXT NOT NULL,
    stand_name_mr   TEXT,
    stand_type      TEXT,                       -- 'TERMINAL', 'STAND', 'CONTROL_POINT'
    location        GEOGRAPHY(Point, 4326),
    source_id       INTEGER REFERENCES data_sources(source_id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_bus_stands_location ON bus_stands USING GIST (location);

-- ============================================================================
-- 3. STOPS & RURAL ALIASING
-- ============================================================================

CREATE TABLE stops (
    stop_id         TEXT PRIMARY KEY,           -- Official MSRTC stop_id (e.g., '87079')
    stop_code       TEXT,                       -- e.g., 'SWR'
    bus_stand_id    TEXT REFERENCES bus_stands(bus_stand_id),
    nearest_depot_id TEXT REFERENCES depots(depot_id),
    stop_name       TEXT NOT NULL,
    stop_name_mr    TEXT,                       -- Devanagari name
    stop_desc       TEXT,
    location_type   TEXT,                       -- 'TERMINAL', 'JUNCTION', 'VILLAGE_STOP', etc.
    is_terminal     BOOLEAN NOT NULL DEFAULT FALSE,
    is_junction     BOOLEAN NOT NULL DEFAULT FALSE,
    is_verified_boarding BOOLEAN NOT NULL DEFAULT TRUE, -- FALSE for unverified OSM landmarks
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    source_id       INTEGER REFERENCES data_sources(source_id),
    verified_at     TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_stops_location ON stops USING GIST (location);
CREATE INDEX idx_stops_name_trgm ON stops USING GIN (stop_name gin_trgm_ops);
CREATE INDEX idx_stops_name_mr_trgm ON stops USING GIN (stop_name_mr gin_trgm_ops);

CREATE TABLE stop_aliases (
    alias_id        BIGSERIAL PRIMARY KEY,
    stop_id         TEXT NOT NULL REFERENCES stops(stop_id) ON DELETE CASCADE,
    alias_name      TEXT NOT NULL,
    language_code   TEXT NOT NULL DEFAULT 'en', -- 'en', 'mr', 'translit'
    is_phonetic     BOOLEAN NOT NULL DEFAULT FALSE,
    source_id       INTEGER REFERENCES data_sources(source_id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (stop_id, alias_name, language_code)
);
CREATE INDEX idx_stop_aliases_trgm ON stop_aliases USING GIN (alias_name gin_trgm_ops);

-- ============================================================================
-- 4. ROUTES, SHAPES & TIMETABLES (GTFS SCHEDULE ALIGNED)
-- ============================================================================

CREATE TABLE service_calendars (
    service_id      TEXT PRIMARY KEY,
    monday          BOOLEAN NOT NULL DEFAULT FALSE,
    tuesday         BOOLEAN NOT NULL DEFAULT FALSE,
    wednesday       BOOLEAN NOT NULL DEFAULT FALSE,
    thursday        BOOLEAN NOT NULL DEFAULT FALSE,
    friday          BOOLEAN NOT NULL DEFAULT FALSE,
    saturday        BOOLEAN NOT NULL DEFAULT FALSE,
    sunday          BOOLEAN NOT NULL DEFAULT FALSE,
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE routes (
    route_id        TEXT PRIMARY KEY,           -- MSRTC routeCode (e.g., '72721')
    route_short_name TEXT,
    route_long_name TEXT,
    route_long_name_mr TEXT,
    origin_stop_id  TEXT REFERENCES stops(stop_id),
    dest_stop_id    TEXT REFERENCES stops(stop_id),
    service_category TEXT,                      -- 'ORDINARY', 'HIRKANI', 'SHIVSHAHI', 'SHIVNERI', 'ASHWAMEDH', etc.
    route_type      SMALLINT NOT NULL DEFAULT 3,-- GTFS 3 = Bus
    shape_geom      GEOGRAPHY(LineString, 4326),
    source_id       INTEGER REFERENCES data_sources(source_id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_routes_shape ON routes USING GIST (shape_geom);

CREATE TABLE route_stops (
    route_id        TEXT NOT NULL REFERENCES routes(route_id) ON DELETE CASCADE,
    stop_sequence   INTEGER NOT NULL,
    stop_id         TEXT NOT NULL REFERENCES stops(stop_id),
    dist_traveled_m NUMERIC(10, 2),
    median_leg_sec  INTEGER,                    -- From historical / msrtc-trip-times observations
    PRIMARY KEY (route_id, stop_sequence)
);
CREATE INDEX idx_route_stops_stop ON route_stops (stop_id, route_id);

CREATE TABLE trips (
    trip_id         TEXT PRIMARY KEY,           -- MSRTC tripCode (e.g., 'S91253')
    route_id        TEXT NOT NULL REFERENCES routes(route_id),
    service_id      TEXT NOT NULL REFERENCES service_calendars(service_id),
    depot_id        TEXT REFERENCES depots(depot_id),
    origin_dep_time INTERVAL NOT NULL,          -- Supports >24:00:00 GTFS overnight trips
    direction_id    SMALLINT,
    is_timing_complete BOOLEAN NOT NULL DEFAULT FALSE,
    source_id       INTEGER REFERENCES data_sources(source_id),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_trips_route ON trips (route_id);

CREATE TABLE trip_stop_times (
    trip_id         TEXT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    stop_sequence   INTEGER NOT NULL,
    stop_id         TEXT NOT NULL REFERENCES stops(stop_id),
    arrival_time    INTERVAL NOT NULL,
    departure_time  INTERVAL NOT NULL,
    is_interpolated BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (trip_id, stop_sequence)
);
CREATE INDEX idx_trip_stop_times_stop_dep ON trip_stop_times (stop_id, departure_time);

-- ============================================================================
-- 5. FLEET, REAL-TIME TRACKING (GTFS-RT) & FARES
-- ============================================================================

CREATE TABLE vehicles (
    vehicle_id      TEXT PRIMARY KEY,
    reg_number      TEXT UNIQUE,                -- e.g., MH-12-XX-XXXX (only if authorized)
    depot_id        TEXT REFERENCES depots(depot_id),
    service_category TEXT,
    has_ais140_gps  BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vehicle_positions (
    position_id     BIGSERIAL PRIMARY KEY,
    vehicle_id      TEXT NOT NULL REFERENCES vehicles(vehicle_id),
    trip_id         TEXT REFERENCES trips(trip_id),
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    bearing         REAL,
    speed_kmh       REAL,
    gps_timestamp   TIMESTAMPTZ NOT NULL,
    ingested_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_id       INTEGER REFERENCES data_sources(source_id)
);
CREATE INDEX idx_vehicle_pos_trip_ts ON vehicle_positions (trip_id, gps_timestamp DESC);
CREATE INDEX idx_vehicle_pos_geom ON vehicle_positions USING GIST (location);

CREATE TABLE trip_updates (
    update_id       BIGSERIAL PRIMARY KEY,
    trip_id         TEXT NOT NULL REFERENCES trips(trip_id),
    stop_id         TEXT REFERENCES stops(stop_id),
    stop_sequence   INTEGER,
    predicted_arr   TIMESTAMPTZ,
    predicted_dep   TIMESTAMPTZ,
    delay_seconds   INTEGER,
    schedule_rel    TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'CANCELED', 'ADDED'
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_trip_updates_trip ON trip_updates (trip_id, recorded_at DESC);

CREATE TABLE service_alerts (
    alert_id        BIGSERIAL PRIMARY KEY,
    route_id        TEXT REFERENCES routes(route_id),
    stop_id         TEXT REFERENCES stops(stop_id),
    alert_type      TEXT NOT NULL,              -- 'CANCELLATION', 'DIVERSION', 'DELAY', 'NOTICE'
    header_en       TEXT NOT NULL,
    header_mr       TEXT,
    description_en  TEXT,
    description_mr  TEXT,
    valid_from      TIMESTAMPTZ NOT NULL,
    valid_until     TIMESTAMPTZ,
    source_id       INTEGER REFERENCES data_sources(source_id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE fares (
    fare_id         BIGSERIAL PRIMARY KEY,
    origin_stop_id  TEXT NOT NULL REFERENCES stops(stop_id),
    dest_stop_id    TEXT NOT NULL REFERENCES stops(stop_id),
    service_category TEXT NOT NULL,
    fare_inr        NUMERIC(8, 2) NOT NULL,
    currency        CHAR(3) NOT NULL DEFAULT 'INR',
    effective_from  DATE,
    source_id       INTEGER REFERENCES data_sources(source_id),
    UNIQUE (origin_stop_id, dest_stop_id, service_category)
);

-- ============================================================================
-- 6. DUPLICATE DETECTION STRATEGY
-- ============================================================================
-- 1. Stops: Enforce unique `stop_id`; detect near-duplicate physical stops via
--    ST_DWithin(s1.location, s2.location, 100) AND similarity(s1.stop_name, s2.stop_name) > 0.7.
-- 2. Routes: Deduplicate identical stop sequences using an MD5/SHA256 hash of
--    ordered `stop_id` arrays when merging multi-source route definitions.
-- 3. Soft Deletion: Use `deleted_at` on stops, routes, trips, depots, and divisions
--    so historical trip logs and user bookmarks remain referentially intact.
