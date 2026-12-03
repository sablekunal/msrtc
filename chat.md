# **MSRTC Maharashtra — Complete API Reverse Engineering & Development Blueprint**



Project direction confirmed

Separate project



We will create a completely separate project using reusable components from ResQRoute.

The objective of this phase is not to start coding the UI immediately. First, we need to understand how the existing MSRTC website, mobile application, backend services and transport-data systems work.

We need to discover what data is available, how it is structured, how frequently it changes, and which services can legally be integrated into our application.

**Our first major deliverable will be an MSRTC API and Data Intelligence Report.** It should contain the endpoint catalogue, request/response examples, authentication requirements, database schema, missing-data analysis and integration plan.

## **1. Overall research procedure**

I recommend following this order:

1. **Discover all official MSRTC platforms**

   Identify the official websites, passenger apps, booking portals, VTS-PIS services, timetable services and other public-facing systems.
2. **Reverse engineer the website**

   Inspect every page, search form, route, network request, response, JavaScript bundle and public API integration.
3. **Reverse engineer the Android application**

   Inspect its screens, workflows, network requests and API response structures using an authorized test environment.
4. **Discover backend API endpoints**

   Create a list of endpoints, HTTP methods, parameters, authentication requirements, response schemas and data availability.
5. **Understand the transport database**

   Extract and normalize routes, stops, schedules, depots, trips, vehicle identifiers and geographical information.
6. **Investigate live tracking**

   Determine whether actual GPS positions, trip updates and arrival predictions are available through an authorized integration.
7. **Build the integration specification**

   Convert research into a clean API client, database design, data collector and Maharashtra-wide transit backend.

## **2. Websites and applications to investigate**

We should not assume that a single MSRTC website contains all the data.

Different services may use different backends.

### **Initial research targets**

| Target                                                                             | What we want to discover                                                                                    |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [MSRTC official website](https://msrtc.maharashtra.gov.in/?utm_source=chatgpt.com) | Corporate information, depots, bus stands, notices and public documents                                     |
| [MSRTC public portal](https://msrtc.maharashtra.gov.in/?utm_source=chatgpt.com)    | Links to official passenger services                                                                        |
| [MSRTC mobile API host](https://mobileapi.msrtcvtspis.com/?utm_source=chatgpt.com) | Previously identified mobile API host; inspect only authorized, documented access                           |
| [MSRTC booking portal](https://www.msrtcbooking.com/?utm_source=chatgpt.com)       | Investigate booking workflows and public timetable information; verify official status before relying on it |
| [MSRTC GTFS research](https://github.com/croyla/msrtc-gtfs?utm_source=chatgpt.com) | Existing endpoint discoveries and extracted datasets                                                        |

The most valuable starting point is the existing MSRTC GTFS project. It already identifies the mobile API host and describes its data-collection limitations.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub



For each platform, we should record:

- Official URL and ownership.
- Platform type: website, Android app or API.
- Publicly accessible functions.
- Login requirements.
- Route and stop search.
- Timetable functionality.
- Live tracking functionality.
- Booking and cancellation functionality.
- Linked services and external API hosts.

**Do not assume that a third-party booking site or app is operated by MSRTC simply because it displays MSRTC buses.**

## **3. Website reverse engineering — complete procedure**

This is the first task I would give a coding agent.

We want to understand the website's actual functionality and network communication, not simply copy its design.

### **Tools required**

[Documentation de référence sur les fonctionnalités réseau  |  Chrome DevTools  |  Chrome for Developers](https://images.openai.com/static-rsc-4/wspYuzICuY2EQgLpwwGT_OS-XXDNTxUkmfCInYtVX-w9qWewUynnb0dm4LY7Wek0CO6O0SxLVI7lbn6YW4ONHcfNRhkOKHZ4HThONIvBdNymh-UlcOt_iare6LIrCesvw5Fl_6u6IT9yDHW2MkLetBB-g71tHqyMZjiIkSGiz70?purpose=inline)

**Chrome DevTools**

Network, Fetch/XHR, Headers, Payload, Response, Initiator and Application tabs.

[Documentation](https://developer.chrome.com/docs/devtools/network/?utm_source=chatgpt.com)

[10 Modern Node.js Development Tools Real Developers Swear By](https://images.openai.com/static-rsc-4/DUXRSezDPMcNnH_bOl5nPjul1LqigiFb9XDxxUTUK7gHSlpVfK0znhQSZaD-11ec_7ghYEZFAUN8Wt3cygcWbjcw-D4d0bO5FEEqVp7s_147LRw-Y73WpEZc_Q0KypLKmPx6Q5fpcB9VyZr9D-_fvJwdCFDKTqcP4rzmrOFiM0E?purpose=inline)

**Postman**

Organize API requests, parameters, headers, responses and tests.

[Documentation](https://learning.postman.com/?utm_source=chatgpt.com)

[Test generator | Playwright](https://images.openai.com/static-rsc-4/r6cbngf-zJ5NwiGeOnAlcNOaNLHyu4Ijpdm-sr7IvL11YnoyX7Y19A29RkY110UkAM6cM3gX52qS_X-QX9ylymUaj8gSrYsHrNniAzu4n-Sft7x1NUjxS0aOkc0sDa02D_3QFWF7QTa5HJRpmSmaU5nrukEJtTmfGBCHuTMbj60?purpose=inline)

**Playwright**

Automate browser interactions and record requests and responses from accessible pages.

[Network documentation](https://playwright.dev/docs/network?utm_source=chatgpt.com)

[My Whitehat Hacking Lab](https://images.openai.com/static-rsc-4/Xb8y9EwRNU2BN4ZcFbq-1TtC9TEF7vU_zq4DKavkNeL8vzcOa4iChMCdCfnypiXBbfc90CDhM2u9aJyYscUtlAFyS2Zn1KTypgQM9BVJQpFu3da7_r2jwSEuzHELR4cTyGQmV5rlfn6zaX1qBCj0bCvtIxC4SCbPMOzB0sOFY3s?purpose=inline)

**mitmproxy**

Inspect authorized test-device traffic where the application permits proxy inspection.

[Documentation](https://docs.mitmproxy.org/?utm_source=chatgpt.com)

### **Step 1 — Discover every website page**

The agent should open the website and inspect every accessible page.

For example:

| Page or workflow | Information to collect                                   |
| ---------------- | -------------------------------------------------------- |
| Homepage         | Links, widgets, search options                           |
| Bus search       | Source, destination, date                                |
| Stop search      | Stop IDs, names, coordinates                             |
| Route details    | Route ID, intermediate stops                             |
| Timetable        | Departure and arrival times                              |
| Bus details      | Service type, vehicle information                        |
| Depot details    | Depot IDs, contact information                           |
| Tracking         | Map, GPS, bus status, timestamps                         |
| Login            | Authentication method, only publicly documented behavior |
| Booking          | Trip selection and service information                   |
| Notices          | Cancellations, diversions and announcements              |

We need a page-by-page functional inventory.

### **Step 2 — Inspect network requests**

Open Chrome DevTools:

1. Visit the official website.
2. Press `F12`.
3. Open the Network tab.
4. Select `Fetch/XHR`.
5. Enable Preserve log.
6. Clear the existing network entries.
7. Perform one action on the website.
8. Record the corresponding network requests.

For each request, record:

- Request URL.
- HTTP method.
- Request headers.
- Query parameters.
- Request body.
- Response status.
- Response content type.
- JSON response.
- Initiating JavaScript file.
- Whether it is repeated automatically.
- Whether the result changes with different input.

Example:

**Example endpoint discovery record**

Illustrative format — not an actual newly discovered endpoint

`GET /api/stops/search?q=pun`

| Field          | Recorded information    |
| -------------- | ----------------------- |
| Host           | Official API host       |
| Method         | GET                     |
| Parameter      | `q`                     |
| Response       | JSON                    |
| Authentication | To be verified          |
| Purpose        | Stop autocomplete       |
| Data           | Stop ID, name, location |

### **Step 3 — Perform controlled input variations**

This is important. One request is not sufficient to understand an API.

Test the same functionality using:

- Pune.
- Mumbai.
- Nashik.
- A rural village name.
- Marathi text.
- Partial names.
- Invalid names.
- Different travel dates.
- Empty input.

Observe how the request and response change.

For example, if a stop-search request returns:

```
{
  "stopId": "12345",
  "stopName": "Pune Station",
  "latitude": 18.5285,
  "longitude": 73.8743
}
```

We should record the meaning and data type of every field. This is an illustrative schema, not a verified MSRTC response.

### **Step 4 — Inspect JavaScript and application configuration**

Publicly served JavaScript bundles can help identify:

- API base URLs.
- Endpoint path strings.
- Request methods.
- Public feature flags.
- Data models.
- Authentication mechanisms.
- WebSocket connections.
- External mapping services.

Search the publicly served source and bundles for strings such as:

```
/api/
/route
/stop
/trip
/bus
/tracking
/location
/timetable
/arrival
/depot
/graphql
/websocket
```

Also inspect source maps if they are publicly exposed.

Do not treat a string found in a JavaScript file as a verified working endpoint. It must be independently tested through an authorized request.

## **4. Android application reverse engineering**

The mobile app is particularly important because the MSRTC GTFS project identifies a mobile-app API as a source of route and trip information.

We should inspect the actual application workflows and compare them against the website.

### **Tools required**

| Tool                    | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| Android Studio Emulator | Run an authorized test installation                            |
| ADB                     | Inspect device and application logs                            |
| JADX                    | Inspect decompiled Java/Kotlin code where permitted            |
| APK Analyzer            | Inspect APK structure and resources                            |
| MobSF                   | Static and dynamic security analysis of an authorized test APK |
| mitmproxy               | Inspect permitted application traffic                          |
| Postman                 | Reproduce authorized API requests                              |

Documentation:

- [Android APK Analyzer](https://developer.android.com/studio/debug/apk-analyzer?utm_source=chatgpt.com)
- [JADX](https://github.com/skylot/jadx?utm_source=chatgpt.com)
- [MobSF](https://github.com/MobSF/Mobile-Security-Framework-MobSF?utm_source=chatgpt.com)
- [Android Debug Bridge](https://developer.android.com/tools/adb?utm_source=chatgpt.com)

### **Step 1 — Obtain the official app**

First, identify the actual official MSRTC passenger application and verify its publisher.

Record:

- Application name.
- Package name.
- Version.
- Version code.
- Publisher.
- Store URL.
- Update date.
- Requested permissions.

Do not download APKs from random websites when an official store distribution is available.

### **Step 2 — Inspect the APK**

With an authorized APK, examine:

```
AndroidManifest.xml
assets/
res/
lib/
classes.dex
resources.arsc
```

Look for:

- API base URLs.
- Public endpoint path strings.
- Network configuration.
- App navigation and screen names.
- Data model classes.
- Request serialization.
- Response parsing.
- Public feature configurations.
- Map and location integrations.

The purpose is to understand how the application works.

Do not extract, reuse or publish private signing keys, credentials, session tokens, device-attestation tokens or other secrets.

### **Step 3 — Observe application workflows**

Run the application and inspect these features individually.

**Mobile application investigation checklist**

0 / 15 inspected

0%

Application startup and configuration

Home screen and navigation

Stop search and autocomplete

Source and destination selection

Trip suggestion

Route and intermediate stop details

Departure timetable

Bus service details

Live tracking screen

Current trip status

Nearby bus stops

Depot and bus stand search

Notifications and alerts

Booking workflow, if accessible

Marathi language and localization

For every action, record:

1. What the user does.
2. What screen appears.
3. Which network requests occur.
4. Which response fields are used.
5. What the application displays.
6. What happens when the network is unavailable.

### **Step 4 — Inspect authorized traffic**

Use a test device or emulator and capture traffic only where the application permits inspection.

You can inspect:

- DNS and hostnames.
- HTTP request paths.
- HTTP methods.
- Response status.
- Response schemas.
- WebSocket messages, if accessible.
- Request frequency.
- GPS update timestamps.
- Data refresh patterns.

If certificate pinning, device attestation or authentication prevents inspection, document that limitation and seek authorized test credentials, a sandbox or an official integration interface. Do not bypass those protections.

**Important:** A token visible in an app request is not automatically reusable or authorized for your own backend.

## **5. API endpoint discovery and documentation**

Now we combine the website and mobile research.

The result should be a centralized API catalogue.

### **Already identified MSRTC API endpoints**

The following paths are documented by the existing `croyla/msrtc-gtfs` research project. They are discovery leads, not a guarantee of current availability or unrestricted access.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub



| Method | Endpoint                                      | Function            |
| ------ | --------------------------------------------- | ------------------- |
| GET    | `/stop/getMatchingStops/{query}`              | Stop autocomplete   |
| POST   | `/stop/getNearbyStops`                        | Nearby stops        |
| POST   | `/app/travel/getCurrentTripStatusAtStop.json` | Trips at a stop     |
| POST   | `/stop/getStopByRoute`                        | Stops on a route    |
| POST   | `/trip/suggestTripsBetweenStopsV2`            | Trips between stops |

Base host identified in that research:

```
https://mobileapi.msrtcvtspis.com
```

### **What we still need to investigate**

| Investigation            | Why it matters               |
| ------------------------ | ---------------------------- |
| Full route discovery     | Find all statewide routes    |
| Complete schedule access | Build a timetable database   |
| Service-day variations   | Sunday and holiday schedules |
| Bus/vehicle IDs          | Identify physical buses      |
| GPS position service     | Actual live tracking         |
| GPS timestamp            | Data freshness               |
| Trip status              | Whether a bus is running     |
| Delay information        | ETA calculation              |
| Fare information         | Passenger journey cost       |
| Service category         | Ordinary, Shivshahi, etc.    |
| Depot information        | Rural journey planning       |
| Alerts and cancellations | Accurate service information |
| Pagination and filters   | Avoid missing records        |
| Rate limits              | Safe data collection         |
| Authentication expiry    | Reliable integration         |

### **API testing template**

Every discovered endpoint should get a separate documentation record.

```
endpoint_name: stop_search

base_url: https://mobileapi.msrtcvtspis.com
path: /stop/getMatchingStops/{query}

method: GET

authentication:
  type: to_be_verified
  requirements: to_be_verified

parameters:
  query:
    type: string
    required: true

request_headers:
  Content-Type: application/json
  X-API-Key: authorized_credential_if_required

response:
  content_type: application/json
  schema: pending_inspection

status: discovered
verified_at: null

notes:
  - Source: public msrtc-gtfs research
  - Production access: not verified
```

Notice that we are not guessing authentication details or inventing response schemas.

### **Important API tests**

For each endpoint, the agent should test and document:

- Valid input.
- Invalid input.
- Empty input.
- Missing required fields.
- Incorrect data types.
- Different locations.
- Different dates.
- Authentication missing.
- Authentication invalid.
- Rate-limit response.
- Timeout and server errors.

Only test within the authorized access limits.

## **6. How to understand all the data we obtain**

This is probably the most important part of the entire project.

Collecting JSON responses is not enough. We must understand how the records connect.

I recommend producing these datasets.

| Dataset           | Required fields                                   |
| ----------------- | ------------------------------------------------- |
| States/regions    | ID, name                                          |
| Divisions         | ID, name, region                                  |
| Depots            | ID, name, division, location                      |
| Bus stands        | ID, name, coordinates                             |
| Stops             | ID, name, Marathi name, coordinates               |
| Stop aliases      | Stop ID, alternate names                          |
| Routes            | Route ID, source, destination, type               |
| Route stops       | Route ID, stop ID, sequence                       |
| Trips             | Trip ID, route ID, service day                    |
| Trip schedules    | Trip ID, stop ID, arrival, departure              |
| Vehicles          | Vehicle ID, service type, identifier if permitted |
| Vehicle positions | Vehicle ID, latitude, longitude, timestamp        |
| Trip updates      | Trip ID, stop ID, predicted arrival               |
| Service alerts    | Route, stop, message, validity                    |
| Fares             | Origin, destination, service type, fare           |

These datasets should use stable identifiers and proper relationships rather than relying on names alone.

### **Proposed relationship model**

\#chatgpt-mermaid-\_r_19r\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_19r\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_19r\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_19r\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_19r\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_19r\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_19r\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_19r\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_19r\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_19r\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_19r\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_19r\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_19r\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_19r\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_19r\_ p{margin:0;}#chatgpt-mermaid-\_r_19r\_ .entityBox{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_19r\_ .relationshipLabelBox{fill:rgb(48, 48, 48);opacity:0.7;background-color:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_19r\_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-\_r_19r\_ .labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_19r\_ .edgeLabel{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_19r\_ .edgeLabel .label rect{fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_19r\_ .edgeLabel .label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_19r\_ .edgeLabel .label{fill:rgb(31, 78, 148);font-size:14px;}#chatgpt-mermaid-\_r_19r\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_19r\_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-\_r_19r\_ .node rect,#chatgpt-mermaid-\_r_19r\_ .node circle,#chatgpt-mermaid-\_r_19r\_ .node ellipse,#chatgpt-mermaid-\_r_19r\_ .node polygon{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_19r\_ .relationshipLine{stroke:rgb(175, 175, 175);stroke-width:1px;fill:none;}#chatgpt-mermaid-\_r_19r\_ .marker{fill:none!important;stroke:rgb(175, 175, 175)!important;stroke-width:1;}#chatgpt-mermaid-\_r_19r\_ [data-look=neo].labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_19r\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_19r\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_19r\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_19r\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_19r\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_19r\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_19r\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_19r\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}DIVISIONDEPOTBUS_STANDROUTEROUTE_STOPSTOPTRIPTRIP_STOP_TIMEVEHICLEVEHICLE_POSITIONTRIP_UPDATEcontainsmanagesincludesappears_inoperatesschedulesservesreportsassigned_toreceives

### **GTFS conversion**

I strongly recommend converting the information into GTFS Schedule wherever the available data supports it.

The core files are:

| GTFS file             | Purpose                          |
| --------------------- | -------------------------------- |
| `agency.txt`          | Transport operator               |
| `routes.txt`          | Routes                           |
| `trips.txt`           | Individual scheduled trips       |
| `stops.txt`           | Bus stops                        |
| `stop_times.txt`      | Arrival/departure at stops       |
| `calendar.txt`        | Service-day patterns             |
| `calendar_dates.txt`  | Exceptions and holidays          |
| `shapes.txt`          | Route geometry                   |
| `fare_attributes.txt` | Fare products, if available      |
| `fare_rules.txt`      | Fare applicability, if available |
| `translations.txt`    | Localized names, if available    |

These are standardized transit-data structures, not necessarily fields that MSRTC currently exposes.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://gtfs.org\&sz=32)

General Transit Feed Specification



For actual tracking, use GTFS-Realtime's:

- `VehiclePosition`
- `TripUpdate`
- `Alert`

These represent different information and should not be mixed together.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://gtfs.org\&sz=32)

General Transit Feed Specification+1



## **7. Finding the actual GPS tracking service**

We must give this its own research task.

A mobile application may display a moving bus marker, but that does not prove the GPS information is available through the endpoints already discovered.

We need to find out:

1. Does the bus transmit GPS coordinates to MSRTC's tracking system?
2. Is the tracking service operated by MSRTC or an external VTS vendor?
3. Is there a documented integration endpoint?
4. Does it return vehicle IDs?
5. Does it return trip IDs?
6. Does it provide latitude and longitude?
7. Does it provide a GPS timestamp?
8. Is there a polling or streaming interface?
9. Can authorized third-party applications access the data?
10. Are historical vehicle positions available?

**GPS research decision tree**

**Official VTS-PIS GPS feed**

Accessible

**Authorized API**

Integrate actual positions into our tracking service

Not accessible

**Request access**

Seek an official feed, sandbox or partnership

**Fallback: timetable + historical travel times**

Show scheduled or estimated arrivals, never fake GPS positions

The official GTFS-Realtime best practices recommend frequent vehicle-position updates and timestamp freshness. A useful target is an update every 30 seconds when the source can support it; stale positions should not be represented as current.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://gtfs.org\&sz=32)

General Transit Feed Specification



# **8. Master prompt for your AI coding agent**

This is the main prompt I recommend giving to Claude Code, Cursor, Antigravity, Qoder or another coding agent that can use a browser and terminal.

The objective is to make the agent perform research and produce evidence, not immediately start building an imaginary API integration.

Copy-ready master prompt

# PROJECT: MSRTC Maharashtra — Complete Website, Android App & API Reverse Engineering

## ROLE

Act as a Senior Reverse Engineer, API Research Engineer, Backend Architect and Public Transport Data Engineer.

Your task is to conduct a comprehensive, evidence-based technical investigation of the Maharashtra State Road Transport Corporation (MSRTC) digital ecosystem.

We are building a new, independent Maharashtra-wide public transportation application with:

- Live bus tracking
- Complete route discovery
- Bus stop discovery
- Timetable and schedule search
- Source-to-destination journey planning
- ETA predictions
- Rural village connectivity
- Depot and bus stand information
- Service alerts
- Marathi and English support

We have an existing project called ResQRoute:\
[https://github.com/Parshv-sudo/ResqRoute](https://github.com/Parshv-sudo/ResqRoute)

We will create a separate project and reuse only appropriate components from ResQRoute.

DO NOT modify ResQRoute during this research phase.

## PHASE 1: DISCOVER THE MSRTC ECOSYSTEM

Investigate the following:

1. Official MSRTC website.
2. Official passenger-facing mobile applications.
3. MSRTC booking platforms.
4. MSRTC VTS-PIS services.
5. Publicly documented APIs.
6. Publicly available timetable datasets.
7. Existing open-source MSRTC projects.
8. Third-party transport-data integrations.

Identify the ownership and authenticity of every platform.

Record:

- Official website URL.
- Application name and official store listing.
- Application package name, if available.
- API domains.
- Third-party service providers.
- Public documentation.
- Authentication requirements.
- Data access restrictions.

## PHASE 2: WEBSITE REVERSE ENGINEERING

Use browser automation and developer tools to investigate accessible official websites.

Inspect every relevant page and workflow.

Investigate:

- Homepage
- Route search
- Stop search
- Bus search
- Timetables
- Trip suggestions
- Live tracking
- Depot information
- Bus stand information
- Service alerts
- Booking workflows
- Passenger information
- Language settings

For each interaction:

1. Open the page.
2. Perform the action.
3. Observe network requests.
4. Record request URLs.
5. Record HTTP methods.
6. Record query parameters.
7. Record request bodies.
8. Record required headers.
9. Record response status.
10. Inspect response JSON.
11. Identify the fields used by the frontend.
12. Record the initiating JavaScript file.
13. Determine whether the endpoint is public or authenticated.

Investigate publicly available JavaScript bundles, source maps, application configuration and API references.

Search for endpoint patterns such as:

- /api/
- /stop/
- /route/
- /trip/
- /bus/
- /tracking/
- /location/
- /timetable/
- /arrival/
- /depot/
- GraphQL
- WebSocket

Do not report an endpoint as functional merely because its path appears in JavaScript.

## PHASE 3: ANDROID APPLICATION RESEARCH

Identify the official MSRTC Android application and obtain its installation package from an authorized source.

Use Android Studio Emulator, ADB, APK Analyzer, JADX and MobSF where appropriate.

Inspect:

- AndroidManifest.xml
- Public configuration
- Application assets
- Public endpoint references
- Network client implementation
- Request and response models
- Screen navigation
- Publicly accessible functionality
- Location and map integrations

Run the application in an authorized test environment.

Inspect these workflows:

1. Application initialization
2. Stop autocomplete
3. Nearby stops
4. Source and destination selection
5. Trip suggestions
6. Route details
7. Intermediate stops
8. Timetable
9. Current trip status
10. Live bus tracking
11. Notifications
12. Depot information
13. Booking information

Capture permitted network traffic and compare the website and application endpoints.

IMPORTANT:

- Do not bypass authentication.
- Do not defeat certificate pinning or device attestation.
- Do not extract or reuse private credentials, session tokens or signing keys.
- Do not access private user data.
- Do not evade API rate limits.
- If an integration is restricted, document the limitation and identify the official authorization route.

## PHASE 4: API ENDPOINT DISCOVERY

Start with the existing research repository:

[https://github.com/croyla/msrtc-gtfs](https://github.com/croyla/msrtc-gtfs)

Previously documented endpoint candidates:

GET /stop/getMatchingStops/{query}

POST /stop/getNearbyStops

POST /app/travel/getCurrentTripStatusAtStop.json

POST /stop/getStopByRoute

POST /trip/suggestTripsBetweenStopsV2

Previously identified host:

[https://mobileapi.msrtcvtspis.com](https://mobileapi.msrtcvtspis.com)

Verify each endpoint through available authorized interfaces.

Do not assume the endpoint still works.

For every endpoint, document:

- Endpoint name
- Base URL
- Path
- HTTP method
- Query parameters
- Path parameters
- Request body
- Headers
- Authentication
- Content type
- Response status
- Response schema
- Sample response with sensitive information removed
- Error responses
- Rate limits, if documented
- Data freshness
- Pagination
- Source of discovery
- Verification status
- Last verified date

Create an endpoint catalogue in CSV and Markdown.

## PHASE 5: COMPLETE TRANSPORT DATA DISCOVERY

Find all available information about:

1. Maharashtra divisions.
2. MSRTC depots.
3. Bus stands.
4. Bus stops.
5. Village stops.
6. City stops.
7. Route identifiers.
8. Route names.
9. Route source and destination.
10. Intermediate stops.
11. Trip identifiers.
12. Departure times.
13. Arrival times.
14. Service days.
15. Weekend schedules.
16. Holiday schedules.
17. Bus categories.
18. Vehicle identifiers.
19. Vehicle locations.
20. Fare information.
21. Route geometries.
22. Distance between stops.
23. Estimated travel durations.
24. Cancellations.
25. Diversions.
26. Passenger alerts.

Find out which data is:

- Publicly available.
- Available through an authenticated API.
- Available in static datasets.
- Available only through official authorization.
- Not found.

Do not manufacture missing records.

## PHASE 6: GPS AND LIVE TRACKING INVESTIGATION

Investigate MSRTC VTS-PIS and identify the actual vehicle-tracking data interface.

Find out:

- Whether GPS positions are available.
- Vehicle identifier format.
- Trip identifier format.
- Latitude and longitude fields.
- Position timestamp.
- Current speed.
- Bearing.
- Current and next stop.
- Vehicle-to-trip mapping.
- Refresh frequency.
- Historical GPS availability.
- Delay information.
- Predicted arrival information.
- Authentication requirements.
- Third-party access permissions.

Determine whether the interface uses REST, WebSockets, GTFS-Realtime, another protocol or an external vendor system.

If GPS access is unavailable, document this and propose a timetable/historical-data ETA fallback.

Never represent generated or estimated coordinates as actual GPS positions.

## PHASE 7: DATASET ANALYSIS

Analyze the available datasets from:

[https://github.com/croyla/msrtc-gtfs](https://github.com/croyla/msrtc-gtfs)

Inspect:

- msrtc-stops.geojson
- msrtc-routes.json
- msrtc-trips.json
- msrtc-trip-times.json
- msrtc-shapes.json
- gtfs.zip
- Collection scripts

Determine:

- Total unique stops.
- Total unique routes.
- Total trips.
- Geographic coverage.
- Missing coordinates.
- Duplicate stop records.
- Duplicate routes.
- Missing intermediate stops.
- Timetable completeness.
- Service-day coverage.
- Missing route geometries.
- Data collection limitations.

Produce an honest data-completeness report.

Do not claim complete Maharashtra coverage without measuring it.

## PHASE 8: DATA MODEL AND ARCHITECTURE

Propose a normalized PostgreSQL + PostGIS schema.

Include:

- divisions
- depots
- bus_stands
- stops
- stop_aliases
- routes
- route_stops
- trips
- trip_stop_times
- service_calendars
- vehicles
- vehicle_positions
- trip_updates
- service_alerts
- fares
- data_sources
- data_sync_logs

Provide:

- SQL schema.
- Primary keys.
- Foreign keys.
- Indexes.
- Geographic indexes.
- Data provenance.
- Update timestamps.
- Soft deletion strategy.
- Duplicate detection strategy.

Use GTFS Schedule wherever possible and GTFS-Realtime for compatible live data.

## PHASE 9: RESQROUTE REUSE ANALYSIS

Inspect the ResQRoute repository without modifying it.

[https://github.com/Parshv-sudo/ResqRoute](https://github.com/Parshv-sudo/ResqRoute)

Classify every reusable component:

A. Reuse without major changes.\
B. Reuse with modifications.\
C. Rebuild specifically for transit.\
D. Do not reuse.

Investigate:

- React frontend.
- TypeScript components.
- MapLibre integration.
- FastAPI backend.
- Existing C++ routing engine.
- Road network data.
- Database design.
- Traffic integration.
- Docker configuration.
- Deployment configuration.

Explain the difference between emergency road routing and public transit journey planning.

Recommend which transit algorithms to implement, including Dijkstra, RAPTOR and transfer-aware routing.

Do not rewrite working code unnecessarily.

## PHASE 10: FINAL DELIVERABLES

Create a folder named:

research/msrtc/

Inside it, create:

01_ecosystem_inventory.md\
02_website_reverse_engineering.md\
03_android_app_analysis.md\
04_api_endpoint_catalogue.md\
05_api_request_response_examples.md\
06_transport_data_inventory.md\
07_gps_vts_pis_investigation.md\
08_dataset_completeness_report.md\
09_database_schema.sql\
10_gtfs_mapping.md\
11_rural_transport_requirements.md\
12_resqroute_reuse_analysis.md\
13_system_architecture.md\
14_authorization_and_access_requirements.md\
15_implementation_roadmap.md

Also create:

api_endpoints.csv\
data_inventory.csv\
endpoint_test_results.csv\
known_api_hosts.csv

Create a master README explaining the research results.

## RESEARCH QUALITY RULES

1. Every finding must have a source.
2. Distinguish verified facts from assumptions.
3. Never invent API endpoints.
4. Never fabricate response JSON.
5. Do not claim live GPS access without verification.
6. Record failed tests and access restrictions.
7. Record data timestamps and freshness.
8. Preserve raw sample responses with secrets removed.
9. Prefer official sources and publicly available documentation.
10. Clearly identify third-party sources.
11. Do not download or crawl the entire system without authorization.
12. Do not modify the existing ResQRoute project.

## FINAL REPORT

At the end, provide:

1. What we discovered.
2. All verified API endpoints.
3. All unavailable or restricted endpoints.
4. All data we can collect.
5. Actual live tracking feasibility.
6. Dataset completeness.
7. Missing information.
8. Rural transport challenges.
9. Recommended system architecture.
10. Development priorities.

Do not begin full application development until the research and data-quality reports have been completed and reviewed.

The goal is to produce a technically accurate, evidence-based foundation for a Maharashtra-wide MSRTC transport platform.

# **9. Separate prompt for website-only reverse engineering**

Sometimes a coding agent performs better when the task is broken into smaller jobs.

Give this prompt first if you are using an agent with browser automation.

You are a Senior Website Reverse Engineering Engineer.

Investigate the official MSRTC websites and their publicly accessible passenger-facing features.

Your objective is to discover how the website works internally and identify its API integrations.

Do not redesign or recreate the website.

TASKS:

1. Identify all relevant pages and subdomains.
2. Build a complete website sitemap.
3. Open every relevant passenger workflow.
4. Inspect browser network requests using Playwright and browser developer tools.
5. Record all Fetch/XHR requests.
6. Identify API base URLs and endpoint paths.
7. Record request methods, parameters, headers and bodies.
8. Inspect JSON responses and document field meanings.
9. Investigate public JavaScript bundles and source maps.
10. Identify external API services, map providers and WebSocket connections.
11. Investigate stop search, route search, trip suggestions, schedules, tracking and alerts.
12. Compare responses for Pune, Mumbai, Nashik and rural Maharashtra locations.
13. Test Marathi and English search inputs.
14. Identify pagination and date-related limitations.
15. Identify authentication and access restrictions.

For every API endpoint, produce a record with:

- URL
- Method
- Parameters
- Request headers
- Request body
- Response status
- Response structure
- Example response
- Purpose
- Authentication requirements
- Source page
- Verification status

Deliver:

website_sitemap.md\
website_functionality.md\
website_api_catalogue.md\
website_network_analysis.md\
website_response_schemas.md\
website_missing_features.md

Use only authorized and publicly accessible functionality. Do not bypass authentication, CAPTCHA, access controls or security protections.

Do not invent endpoints or data. Clearly distinguish discovered endpoints from verified working endpoints.

# **10. Separate prompt for Android app reverse engineering**

You are a Senior Android Application Research and API Integration Engineer.

Investigate the official MSRTC passenger Android application.

The goal is to understand the application's features, architecture, backend integrations and transport-data structures.

Use an authorized APK and test environment.

TOOLS:

- Android Studio
- Android Emulator
- ADB
- APK Analyzer
- JADX
- MobSF
- Postman
- Permitted network inspection tools

TASKS:

1. Verify the official application publisher.
2. Record package name and version.
3. Inspect AndroidManifest.xml.
4. Inspect application resources and public configuration.
5. Identify public API base URLs.
6. Identify endpoint path references.
7. Identify request and response model classes.
8. Inspect screen navigation and workflows.
9. Run the application in an authorized emulator.
10. Investigate stop search.
11. Investigate nearby stops.
12. Investigate route discovery.
13. Investigate source-to-destination trip suggestions.
14. Investigate timetables.
15. Investigate current trip status.
16. Investigate live tracking.
17. Investigate map integrations.
18. Investigate notifications.
19. Investigate public booking-related features.
20. Record permitted network traffic.

For every network request, identify:

- Host
- Endpoint
- Method
- Headers
- Parameters
- Response type
- Response fields
- Request frequency
- Authentication requirements
- Related application screen

Compare the application API functionality with the website API functionality.

DELIVERABLES:

android_application_inventory.md\
android_screen_flow\.md\
android_api_catalogue.md\
android_network_analysis.md\
android_data_models.md\
android_feature_matrix.md\
android_integration_limitations.md

IMPORTANT:\
Do not bypass authentication, certificate pinning, device attestation or other access controls. Do not extract or reuse private tokens, signing keys, passwords or personal data. If an API cannot be accessed legitimately, document the limitation and recommend obtaining an authorized integration interface.

Do not modify the original application or publish modified APKs.

# **11. What the agent should do after reverse engineering**

This is where we convert research into something useful for development.

I would make the agent produce the following five important outputs before starting the application.

**A. API Collection**

All verified endpoints, request examples, response examples and authentication notes in a Postman collection or equivalent OpenAPI document.

**B. Maharashtra Transport Dataset**

Stops, routes, trip schedules, divisions, depots, bus stands, route geometries and data completeness information.

**C. Geographical Data**

GeoJSON for bus stops and route shapes, with Marathi names and rural location aliases.

**D. Live Tracking Feasibility Report**

Evidence of GPS accessibility, vehicle identifiers, timestamp freshness, trip mapping and required permissions.

**E. Development Specification**

Complete backend architecture, database schema, API contracts and ResQRoute reuse plan.

## **12. My proposed new project architecture**

After research, the new project should have its own repository.

Suggested name: `MahaTransit`.

```
MahaTransit/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── maps/
│   │   ├── search/
│   │   ├── tracking/
│   │   └── journey-planner/
│   │
│   └── public/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── collectors/
│   │   ├── predictions/
│   │   └── database/
│   │
│   └── tests/
│
├── data/
│   ├── raw/
│   ├── processed/
│   ├── gtfs/
│   ├── geojson/
│   └── historical/
│
├── research/
│   └── msrtc/
│
├── scripts/
│   ├── import_gtfs.py
│   ├── validate_data.py
│   └── sync_transport_data.py
│
├── docs/
├── docker-compose.yml
└── README.md
```

### **How data should flow**

\#chatgpt-mermaid-\_r_1bm\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_1bm\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1bm\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1bm\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_1bm\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_1bm\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_1bm\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_1bm\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_1bm\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_1bm\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_1bm\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_1bm\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_1bm\_ p{margin:0;}#chatgpt-mermaid-\_r_1bm\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_1bm\_ .label text,#chatgpt-mermaid-\_r_1bm\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .node rect,#chatgpt-mermaid-\_r_1bm\_ .node circle,#chatgpt-mermaid-\_r_1bm\_ .node ellipse,#chatgpt-mermaid-\_r_1bm\_ .node polygon,#chatgpt-mermaid-\_r_1bm\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .rough-node .label text,#chatgpt-mermaid-\_r_1bm\_ .node .label text,#chatgpt-mermaid-\_r_1bm\_ .image-shape .label,#chatgpt-mermaid-\_r_1bm\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_1bm\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .rough-node .label,#chatgpt-mermaid-\_r_1bm\_ .node .label,#chatgpt-mermaid-\_r_1bm\_ .image-shape .label,#chatgpt-mermaid-\_r_1bm\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_1bm\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_1bm\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_1bm\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_1bm\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_1bm\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_1bm\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_1bm\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_1bm\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_1bm\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_1bm\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_1bm\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_1bm\_ .icon-shape,#chatgpt-mermaid-\_r_1bm\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_1bm\_ .icon-shape p,#chatgpt-mermaid-\_r_1bm\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_1bm\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_1bm\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_1bm\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_1bm\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_1bm\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_1bm\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_1bm\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_1bm\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_1bm\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1bm\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_1bm\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1bm\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_1bm\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_1bm\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_1bm\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_1bm\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .node rect,#chatgpt-mermaid-\_r_1bm\_ .node circle,#chatgpt-mermaid-\_r_1bm\_ .node ellipse,#chatgpt-mermaid-\_r_1bm\_ .node polygon,#chatgpt-mermaid-\_r_1bm\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_1bm\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_1bm\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_1bm\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_1bm\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_1bm\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Authorized MSRTC DataSourcesAPI Collection LayerExisting MSRTC GTFS DataData Import PipelineValidation and NormalizationPostgreSQL + PostGISTransit Backend - FastAPIAuthorized GPS FeedLive Tracking ProcessorETA Prediction EnginePassenger Web App

The backend should be the single source of truth for the passenger application. It should not call an unofficial MSRTC endpoint directly from the browser or expose any credentials in frontend code.

# **13. How we handle the rural routes differently**

I want to highlight something important before implementation.

A Maharashtra-wide app cannot rely only on route names and major bus terminals.

We should build a proper rural connectivity layer.

For every rural stop, where data is available, maintain:

- Official MSRTC stop ID.
- Marathi name.
- English name.
- Alternative village spellings.
- Latitude and longitude.
- Nearby village.
- Nearest depot.
- Routes passing through it.
- First and last daily departure.
- Service-day availability.
- Average travel time to connected stops.
- Data source and verification date.

We should also distinguish a formal MSRTC boarding stop from an OSM village landmark. A landmark can help users locate a stop, but must not be presented as an official boarding location without verification.

For journey planning, the routing engine should consider both departure times and transfers. This is different from the existing ResQRoute shortest-road-path problem.

## **14. Recommended immediate execution order**

Don't ask the coding agent to do everything in one huge operation and return an enormous unverified report.

Run it in this sequence:

| Order | Task                             | Expected output              |
| ----- | -------------------------------- | ---------------------------- |
| 1     | Existing GitHub project analysis | Existing MSRTC data report   |
| 2     | Official website investigation   | Website API catalogue        |
| 3     | Android app investigation        | Mobile API catalogue         |
| 4     | API verification                 | Verified endpoint collection |
| 5     | Dataset extraction               | Stops/routes/trips           |
| 6     | GPS/VTS investigation            | Live tracking feasibility    |
| 7     | Data normalization               | PostgreSQL schema            |
| 8     | ResQRoute audit                  | Reusable components          |
| 9     | System architecture              | Implementation specification |
| 10    | Build new project                | MahaTransit foundation       |

**My recommendation is to start with the existing GitHub repository and dataset, then investigate the Android application.** The existing repository gives us a concrete starting point instead of spending time rediscovering known stop and trip functionality.

Useful starting resources:

- [MSRTC GTFS source](https://github.com/croyla/msrtc-gtfs?utm_source=chatgpt.com)
- [PMPML GTFS reference](https://github.com/croyla/pmpml-gtfs?utm_source=chatgpt.com)
- [GTFS Schedule specification](https://gtfs.org/documentation/schedule/reference/?utm_source=chatgpt.com)
- [GTFS-Realtime specification](https://gtfs.org/documentation/realtime/reference/?utm_source=chatgpt.com)
- [ResQRoute source](https://github.com/Parshv-sudo/ResqRoute?utm_source=chatgpt.com)

**One critical dependency remains:** we need MSRTC's cooperation or an authorized integration route for reliable statewide live GPS. The publicly documented mobile API endpoints are a promising starting point for route and trip data, but they do not prove that we can access every bus's actual live location.

My suggested first milestone: build a verified database of Maharashtra's MSRTC stops, routes and timetables, with clear coverage statistics. Then connect actual GPS tracking when access is established. This way, the project can become useful even before the live-tracking integration is available.