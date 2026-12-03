#pragma once
#include <string>
#include <unordered_map>
#include <vector>

namespace mahatransit {

constexpr int INF_TIME = 1000000000;

struct StopTimeEntry {
    int stop_idx;
    int arr_sec;
    int dep_sec;
};

struct TripData {
    std::string trip_id;
    std::string route_id;
    std::vector<StopTimeEntry> stop_times;
};

struct Connection {
    int trip_idx;
    int from_stop;
    int to_stop;
    int dep_sec;
    int arr_sec;
};

struct Footpath {
    int to_stop;
    int walk_sec;
};

struct JourneyLeg {
    std::string mode; // "BUS" or "WALK"
    std::string trip_id;
    std::string route_id;
    std::string from_stop_id;
    std::string to_stop_id;
    int dep_sec;
    int arr_sec;
};

struct JourneyResult {
    bool found = false;
    std::string algorithm;
    int arrival_sec = INF_TIME;
    int total_duration_sec = 0;
    int transfers = 0;
    double compute_ms = 0.0;
    std::vector<JourneyLeg> legs;
};

class TransitNetwork {
public:
    std::vector<std::string> stop_ids;
    std::unordered_map<std::string, int> stop_to_idx;

    std::vector<TripData> trips;
    // Per stop: list of (trip_idx, stop_seq_in_trip)
    std::vector<std::vector<std::pair<int, int>>> stop_trips;
    // Per stop: walking transfers
    std::vector<std::vector<Footpath>> footpaths;
    // Sorted elementary connections for CSA
    std::vector<Connection> connections;

    int getOrAddStop(const std::string& stop_id);
    void finalize();
};

JourneyResult run_raptor(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int max_transfers, int min_transfer_sec);
JourneyResult run_csa(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int min_transfer_sec);
JourneyResult run_td_dijkstra(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int min_transfer_sec);

} // namespace mahatransit
