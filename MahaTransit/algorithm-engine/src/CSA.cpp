#include "TransitNetwork.hpp"
#include <algorithm>
#include <chrono>

namespace mahatransit {

JourneyResult run_csa(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int min_transfer_sec) {
    auto t0 = std::chrono::high_resolution_clock::now();
    JourneyResult res;
    res.algorithm = "csa";

    const int n_stops = static_cast<int>(net.stop_ids.size());
    if (origin_idx < 0 || dest_idx < 0 || origin_idx >= n_stops || dest_idx >= n_stops) {
        return res;
    }

    std::vector<int> S(n_stops, INF_TIME);
    std::vector<int> T(net.trips.size(), -1); // First boarded stop for trip
    std::vector<int> T_dep(net.trips.size(), 0);
    std::vector<int> prev_stop(n_stops, -1);
    std::vector<int> prev_trip(n_stops, -1);
    std::vector<int> prev_dep(n_stops, 0);

    S[origin_idx] = dep_sec;
    for (const auto& fp : net.footpaths[origin_idx]) {
        int arr = dep_sec + fp.walk_sec;
        if (arr < S[fp.to_stop]) {
            S[fp.to_stop] = arr;
            prev_stop[fp.to_stop] = origin_idx;
            prev_trip[fp.to_stop] = -1;
            prev_dep[fp.to_stop] = dep_sec;
        }
    }

    for (const auto& c : net.connections) {
        if (c.dep_sec < dep_sec) continue;
        if (c.dep_sec > S[dest_idx]) break;

        bool can_board = false;
        if (T[c.trip_idx] != -1) {
            can_board = true;
        } else if (S[c.from_stop] < INF_TIME) {
            int ready = (c.from_stop == origin_idx && prev_stop[origin_idx] == -1) ? S[c.from_stop] : S[c.from_stop] + min_transfer_sec;
            if (c.dep_sec >= ready) {
                can_board = true;
                T[c.trip_idx] = c.from_stop;
                T_dep[c.trip_idx] = c.dep_sec;
            }
        }

        if (can_board && c.arr_sec < S[c.to_stop]) {
            S[c.to_stop] = c.arr_sec;
            prev_stop[c.to_stop] = T[c.trip_idx];
            prev_trip[c.to_stop] = c.trip_idx;
            prev_dep[c.to_stop] = T_dep[c.trip_idx];

            for (const auto& fp : net.footpaths[c.to_stop]) {
                int walk_arr = c.arr_sec + fp.walk_sec;
                if (walk_arr < S[fp.to_stop]) {
                    S[fp.to_stop] = walk_arr;
                    prev_stop[fp.to_stop] = c.to_stop;
                    prev_trip[fp.to_stop] = -1;
                    prev_dep[fp.to_stop] = c.arr_sec;
                }
            }
        }
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    res.compute_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();

    if (S[dest_idx] >= INF_TIME) return res;

    std::vector<JourneyLeg> legs;
    int cur = dest_idx;
    while (cur != origin_idx && prev_stop[cur] != -1) {
        int p = prev_stop[cur];
        int tid = prev_trip[cur];
        if (tid == -1) {
            legs.push_back(JourneyLeg{"WALK", "", "", net.stop_ids[p], net.stop_ids[cur], prev_dep[cur], S[cur]});
        } else {
            legs.push_back(JourneyLeg{"BUS", net.trips[tid].trip_id, net.trips[tid].route_id, net.stop_ids[p], net.stop_ids[cur], prev_dep[cur], S[cur]});
        }
        cur = p;
    }
    std::reverse(legs.begin(), legs.end());

    res.found = !legs.empty();
    res.arrival_sec = S[dest_idx];
    res.total_duration_sec = res.arrival_sec - dep_sec;
    int bus_legs = 0;
    for (const auto& l : legs) {
        if (l.mode == "BUS") ++bus_legs;
    }
    res.transfers = std::max(0, bus_legs - 1);
    res.legs = std::move(legs);
    return res;
}

} // namespace mahatransit
