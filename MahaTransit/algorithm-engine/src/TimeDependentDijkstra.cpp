#include "TransitNetwork.hpp"
#include <algorithm>
#include <chrono>
#include <queue>

namespace mahatransit {

JourneyResult run_td_dijkstra(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int min_transfer_sec) {
    auto t0 = std::chrono::high_resolution_clock::now();
    JourneyResult res;
    res.algorithm = "td_dijkstra";

    const int n_stops = static_cast<int>(net.stop_ids.size());
    if (origin_idx < 0 || dest_idx < 0 || origin_idx >= n_stops || dest_idx >= n_stops) {
        return res;
    }

    std::vector<int> dist(n_stops, INF_TIME);
    std::vector<int> prev_stop(n_stops, -1);
    std::vector<int> prev_trip(n_stops, -1);
    std::vector<int> prev_dep(n_stops, 0);

    using PQItem = std::pair<int, int>;
    std::priority_queue<PQItem, std::vector<PQItem>, std::greater<PQItem>> pq;
    dist[origin_idx] = dep_sec;
    pq.emplace(dep_sec, origin_idx);

    while (!pq.empty()) {
        auto top = pq.top();
        pq.pop();
        int u_time = top.first;
        int u = top.second;
        if (u_time > dist[u]) continue;
        if (u == dest_idx) break;

        int ready = (u == origin_idx) ? u_time : u_time + min_transfer_sec;

        for (const auto& tp : net.stop_trips[u]) {
            int t_idx = tp.first;
            int seq = tp.second;
            const auto& st = net.trips[t_idx].stop_times;
            if (st[seq].dep_sec < ready) continue;
            for (int next_seq = seq + 1; next_seq < static_cast<int>(st.size()); ++next_seq) {
                int v = st[next_seq].stop_idx;
                int arr = st[next_seq].arr_sec;
                if (arr < dist[v]) {
                    dist[v] = arr;
                    prev_stop[v] = u;
                    prev_trip[v] = t_idx;
                    prev_dep[v] = st[seq].dep_sec;
                    pq.emplace(arr, v);
                }
            }
        }

        for (const auto& fp : net.footpaths[u]) {
            int arr = u_time + fp.walk_sec;
            if (arr < dist[fp.to_stop]) {
                dist[fp.to_stop] = arr;
                prev_stop[fp.to_stop] = u;
                prev_trip[fp.to_stop] = -1;
                prev_dep[fp.to_stop] = u_time;
                pq.emplace(arr, fp.to_stop);
            }
        }
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    res.compute_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();

    if (dist[dest_idx] >= INF_TIME) return res;

    std::vector<JourneyLeg> legs;
    int cur = dest_idx;
    while (cur != origin_idx && prev_stop[cur] != -1) {
        int p = prev_stop[cur];
        int tid = prev_trip[cur];
        if (tid == -1) {
            legs.push_back(JourneyLeg{"WALK", "", "", net.stop_ids[p], net.stop_ids[cur], prev_dep[cur], dist[cur]});
        } else {
            legs.push_back(JourneyLeg{"BUS", net.trips[tid].trip_id, net.trips[tid].route_id, net.stop_ids[p], net.stop_ids[cur], prev_dep[cur], dist[cur]});
        }
        cur = p;
    }
    std::reverse(legs.begin(), legs.end());

    res.found = !legs.empty();
    res.arrival_sec = dist[dest_idx];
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
