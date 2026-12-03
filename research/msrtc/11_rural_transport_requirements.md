# Rural Maharashtra Transport Requirements

A Maharashtra-wide transit platform cannot rely solely on major city ST stands (Swargate, Dadar, Nashik CBS). MSRTC's core value is connecting **43,000+ rural and semi-urban stops** across 36 districts and 250+ depots.

---

## 1. Rural Stop Data Model Requirements

For every rural stop, MahaTransit must maintain (see `09_database_schema.sql`):
- **Official MSRTC `stop_id` & `stop_code`** (never rely on name strings alone — `4,480` duplicate English stop names exist in `msrtc-stops.geojson`).
- **Bilingual Names:** English `stop_name` + Devanagari `stop_name_mr` (currently missing for `996` stops in `msrtc-stops.geojson`).
- **Phonetic & Spelling Aliases (`stop_aliases`):** Rural village names have frequent transliteration variants (e.g., *Chhatrapati Sambhajinagar / Aurangabad*, *Dharashiv / Osmanabad*, *Phaltan / Faltan*, *phata / फाटा* highway junctions).
- **Verified Boarding Flag (`is_verified_boarding`):** Strictly distinguish an official MSRTC boarding stop from an OSM village landmark. Landmarks aid search discovery but must **not** be shown as official boarding points without verification.
- **Depot & Schedule Metadata:** Nearest depot (`nearest_depot_id`), first/last daily departure, service-day availability, and median travel time to adjacent stops.

---

## 2. Rural Journey Planning & Routing Challenges

1. **Low-Frequency / Single-Trip Corridors:** Many village routes run only 1–3 trips per day. Journey planners must support **24h+ lookahead** and clearly surface "Next bus tomorrow at 06:30" rather than returning "No route found".
2. **Highway *Phata* (Junction) Transfers:** Rural passengers frequently alight at a highway *phata* (`is_junction = true`) to transfer to a district bus. `transfers.txt` must model safe transfer buffers (e.g., 10–15 min minimum) and pedestrian safety at highway junctions.
3. **Offline / Low-Bandwidth Resilience:** Rural 2G/3G connectivity requires compact API payloads, aggressive caching of static stop/route indices, and lightweight Marathi/English UI.
