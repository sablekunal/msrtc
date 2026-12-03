# MSRTC Website Reverse Engineering

**Verification Date:** `2026-12-03`  
**Method:** Live HTTP/HTML inspection + controlled PrimeFaces AJAX probing (`inspect_websites.py`, `test_websites_live.py`).  
**Note on `chrome_devtools` MCP:** Remote debugging connected to `HomeE.aspx`, however the session's `chrome_devtools` MCP toolset only had 5 tools enabled (`list_pages`, `get_css_styles`, `screencast_start`, `screencast_stop`, `set_logpoints`), with navigation/network tools disabled. Therefore, live XHR/HTML inspection was executed via Python HTTP/cookie-session requests.

---

## 1. Official Corporate Portal — `https://msrtc.maharashtra.gov.in/`

- **Landing URL:** `https://msrtc.maharashtra.gov.in/GeneralPages/HomeE.aspx` (`HTTP 200 OK`, ASP.NET WebForms).
- **Discovered Passenger & Data Pages:**
  - `Bus-Stands-Depots.aspx` (`HTTP 200`, `343,036` bytes, **857 `<tr>` rows** — full public Bus Stands & Depots directory)
  - `Divisional_Offices.aspx` (`HTTP 200`, `72,775` bytes, **32 `<tr>` rows** — Divisional Offices directory)
  - `Timetabel.aspx` (`HTTP 200`, `84,553` bytes, `0` direct `.pdf` links in initial HTML; uses ASP.NET postback controls)
  - `BusTimeTable_TermsandCondition.aspx`, `NewsInDetails.aspx?Type=All`, `CentralDivisional_Offices_Depots_BusStands.aspx`
  - Outbound links: `https://npublic.msrtcors.com/reservation-home?faces-redirect=true&deviceType=browser`, `https://msrtc.indiagis.org`, `https://play.google.com/store/apps/details?id=com.itms_consumer.msrtc.msrtc`

---

## 2. Official Online Reservation Portal — `https://npublic.msrtcors.com/`

- **URL:** `https://npublic.msrtcors.com/reservation-home;jsessionid=<SESSION>.jvm2?faces-redirect=true&deviceType=browser` (`HTTP 200 OK`)
- **Title:** `MSRTC Online Booking | MSRTC Bus Routes | Timetable and Fares`
- **Technology Stack:** **JavaServer Faces (JSF / `javax.faces`) + PrimeFaces 12.0.0** (`primefaces&v=12.0.0`).
- **Search Form Inputs:**
  - `search:fromStopPojo_input` / `search:fromStopPojo_hinput` (`AutoComplete`, `delay: 300`, `forceSelection: true`)
  - `search:toStopPojo_input` / `search:toStopPojo_hinput` (`AutoComplete`, `delay: 300`, `forceSelection: true`)
  - `search:popup2_input` (`DatePicker`, `dd/mm/yy`)
  - `search:j_idt174` (`CommandButton` submit)
  - `javax.faces.ViewState` (1,024-char hidden state token)

### Controlled PrimeFaces AJAX Autocomplete & Live Trip Search (`npublic.msrtcors.com`)

In addition to inspecting the user-provided HAR captures in `rough/` (`msrtc.indiagis.org.har` with 17 entries; `npublic.msrtcors.com.har` with 42 entries showing `fromStopPojo=200002` `PUNE` and `search:j_idt174` submission), we executed a full controlled bus search (`PUNE` `200002` → `MUMBAI` `200001`, date `04/12/2026`) **without login or CAPTCHA**:

- **Endpoint:** `POST /reservation-home;jsessionid=<SESSION>.jvm2?faces-redirect=true&deviceType=browser`
- **Form Payload:** `search=search`, `search:fromStopPojo_input=PUNE`, `search:fromStopPojo_hinput=200002`, `search:toStopPojo_input=MUMBAI`, `search:toStopPojo_hinput=200001`, `search:popup2_input=04/12/2026`, `search:j_idt174=`, `javax.faces.ViewState=<TOKEN>`
- **Result:** Redirects to `https://npublic.msrtcors.com/view/secure/reservation.xhtml` (`HTTP 200 OK`, Title: `Trip Schedule - MSRTC`, `2,606,512` bytes, **389 trip rows**, no login/CAPTCHA gate).
- **Extracted Trip Card Schema (Sample Row 0):**
  - **Trip/Service Code:** `M7057/0`
  - **Service Category:** `AC-SHIVNERI`
  - **Fare:** `₹ 615.0`
  - **Route Name:** `SWARGATE, PUNE TO DADAR EAST VIA CHANDANI CHOWK`
  - **Starting / Ending Point:** `SWARGATE, PUNE` → `KOKAN BHAVAN`
  - **Timing & Duration:** `05:00 - 07:45` (`02:45HRS`)
  - **Seat Counts:** `4 Seats` booked / `39 Seats` available

Headers for Autocomplete (`POST /reservation-home`): `Content-Type: application/x-www-form-urlencoded; charset=UTF-8`, `Faces-Request: partial/ajax`, `X-Requested-With: XMLHttpRequest`

| Query | HTTP Status | Items Returned | Sample `data-item-value` & `data-item-label` |
| :--- | :--- | ---: | :--- |
| `pun` | `200 OK` | 50 | `16508` (`पुर्णगड PUNG-PURNAGAD-RATNAGIRI-RATNAGIRI`), `200002` (`PUNE`), `8888` (`पुणे रेल्वे स्टेशन PNESTN-PUNE RLY. STN.-HAVELI-PUNE`) |
| `mum` | `200 OK` | 50 | `4409` (`मुंब्रा पोलीस स्टेशन MUMP-MUMBRA POLICE STN.-THANE-THANE`), `9240` (`मोसम पुल MUMVS-MOUSAM BRIDGE-VAIBHAVWADI-SINDHUDURG`) |
| `nas` | `200 OK` | 50 | `70423` (`नाशिक NASIK-NASHIK-NASHIK-NASHIK`), `70436` (`नाशिक सी.बी.एस NSKCBS-NASHIK CBS-NASHIK-NASHIK`) |
| `baramati` | `200 OK` | 50 | `4803` (`बारामती BMT-BARAMATI-BARAMATI-PUNE`), `4805` (`बारामती एम आय डी सी BMTMID-BARAMATI MIDC-BARAMATI-PUNE`) |
| `पुणे` (Marathi) | `200 OK` | 9 | `8934` (`स्वारगेट पुणे SWR-SWARGATE, PUNE-HAVELI-PUNE`), `8922` (`नविन शिवाजीनगर पुणे SNGR-NEW SHIVAJI NAGAR PUNE-HAVELI-PUNE`) |
| `zzzzzz` | `200 OK` | 0 | `[]` |
| `""` (empty) | `200 OK` | 0 | `[]` |

**Critical Cross-System Discovery:**
- In `npublic.msrtcors.com`, Swargate Pune has ID **`8934`** and label `स्वारगेट पुणे SWR-SWARGATE, PUNE-HAVELI-PUNE`.
- In `mobileapi.msrtcvtspis.com` (`msrtc-stops.geojson`), Swargate Pune has `stop_id`: **`87079`** and `stop_code`: **`SWR`**.
- **Conclusion:** The Ebix reservation backend (`npublic.msrtcors.com`) and the Rosmerta VTS-PIS backend (`mobileapi.msrtcvtspis.com`) use **different internal numeric `stop_id`s**, but **share the same alphanumeric `stop_code`** (e.g., `SWR`, `SNGR`, `PNESTN`) plus Taluka/District hierarchy in the label (`<MARATHI> <CODE>-<ENGLISH>-<TALUKA>-<DISTRICT>`).

---

## 3. Official GIS Portal — `https://msrtc.indiagis.org/`

- **Landing URL:** `https://msrtc.indiagis.org/msrtc/pages/home.jsp` (`HTTP 200 OK`, Title: `: MSRTC :`)
- **Stack:** Legacy Java/JSP + Struts (`.do`) + jQuery (`dataPopulator.js`, `easySlider1.7.js`).
- **Discovered Endpoints/Paths in HTML & `dataPopulator.js`:**
  - `GET /msrtc/Admn.pop?lvl=<lvl>` (JSON/array populator for administrative levels: `dv`, `bdP`, `cw`, `ro`, `co`)
  - `/File.do`, `/map/index.jsp`, `/msrtc/address.jsp`, `/msrtc/info.jsp`, `http://msrtc.indiagis.org/vms`

---

## 4. Unofficial Target — `https://www.msrtcbooking.com/`
- **Probe Result:** `URLError: [Errno 11001] getaddrinfo failed` (DNS does not resolve; confirmed non-official).
