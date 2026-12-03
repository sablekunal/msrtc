#include "TransitNetwork.hpp"
#include <algorithm>
#include <chrono>
#include <unordered_set>

namespace mahatransit {

namespace {
struct Label {
    int arr_sec = INF_TIME;
    int prev_stop = -1;
    int trip_idx = -1; // -1 for walk, >=0 for bus
    int board_stop = -1;
    int board_dep_sec = 0;
};
} // namespace

JourneyResult run_raptor(const TransitNetwork& net, int origin_idx, int dest_idx, int dep_sec, int max_transfers, int min_transfer_sec) {
    auto t0 = std::chrono::high_resolution_clock::now();
    JourneyResult res;
    res.algorithm = "raptor";

    const int n_stops = static_cast<int>(net.stop_ids.size());
    if (origin_idx < 0 || dest_idx < 0 || origin_idx >= n_stops || dest_idx >= n_stops) {
        return res;
    }

    const int rounds = max_transfers + 1;
    std::vector<std::vector<Label>> tau(rounds + 1, std::vector<Label>(n_stops));
    std::vector<int> best_arr(n_stops, INF_TIME);

    tau[0][origin_idx].arr_sec = dep_sec;
    best_arr[origin_idx] = dep_sec;

    std::vector<int> marked;
    marked.push_back(origin_idx);

    // Relax initial footpaths from origin
    for (const auto& fp : net.footpaths[origin_idx]) {
        int arr = dep_sec + fp.walk_sec;
        if (arr < best_arr[fp.to_stop]) {
            best_arr[fp.to_stop] = arr;
            tau[0][fp.to_stop] = Label{arr, origin_idx, -1, origin_idx, dep_sec};
            marked.push_back(fp.to_stop);
        }
    }

    int best_round = -1;
    for (int k = 1; k <= rounds; ++k) {
        tau[k] = tau[k - 1];
        std::vector<int> next_marked;
        std::vector<bool> is_next_marked(n_stops, false);
        std::unordered_set<int> candidate_trips;

        for (int s : marked) {
            for (const auto& tp : net.stop_trips[s]) {
                candidate_trips.insert(tp.first);
            }
        }

        for (int t_idx : candidate_trips) {
            const auto& trip = net.trips[t_idx];
            int board_seq = -1;
            int board_stop = -1;
            int board_dep = 0;

            for (int seq = 0; seq < static_cast<int>(trip.stop_times.size()); ++seq) {
                const auto& st = trip.stop_times[seq];
                if (board_seq != -1) {
                    int arr = st.arr_sec;
                    if (arr < std::min(best_arr[st.stop_idx], best_arr[dest_idx])) {
                        best_arr[st.stop_idx] = arr;
                        tau[k][st.stop_idx] = Label{arr, board_stop, t_idx, board_stop, board_dep};
                        if (!is_next_marked[st.stop_idx]) {
                            is_next_marked[st.stop_idx] = true;
                            next_marked.push_back(st.stop_idx);
                        }
                        if (st.stop_idx == dest_idx) {
                            best_round = k;
                        }
                    }
                }
                int req_time = tau[k - 1][st.stop_idx].arr_sec;
                if (req_time < INF_TIME) {
                    int ready = (k == 1 && st.stop_idx == origin_idx) ? req_time : req_time + min_transfer_sec;
                    if (st.dep_sec >= ready) {
                        if (board_seq == -1 || ready < board_dep) {
                            board_seq = seq;
                            board_stop = st.stop_idx;
                            board_dep = st.dep_sec;
                        }
                    }
                }
            }
        }

        // Relax footpaths from newly marked stops
        std::vector<int> walk_marked = next_marked;
        for (int s : walk_marked) {
            for (const auto& fp : net.footpaths[s]) {
                int arr = tau[k][s].arr_sec + fp.walk_sec;
                if (arr < std::min(best_arr[fp.to_stop], best_arr[dest_idx])) {
                    best_arr[fp.to_stop] = arr;
                    tau[k][fp.to_stop] = Label{arr, s, -1, s, tau[k][s].arr_sec};
                    if (!is_next_marked[fp.to_stop]) {
                        is_next_marked[fp.to_stop] = true;
                        next_marked.push_back(fp.to_stop);
                    }
                    if (fp.to_stop == dest_idx) {
                        best_round = k;
                    }
                }
            }
        }

        if (next_marked.empty()) break;
        marked.swap(next_marked);
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    res.compute_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();

    if (best_round == -1 || best_arr[dest_idx] >= INF_TIME) {
        return res;
    }

    // Reconstruct legs backwards
    std::vector<JourneyLeg> legs;
    int cur = dest_idx;
    int k = best_round;
    while (cur != origin_idx && k >= 0) {
        const Label& lbl = tau[k][cur];
        if (lbl.prev_stop == -1) {
            --k;
            continue;
        }
        if (lbl.trip_idx == -1) {
            legs.push_back(JourneyLeg{
                "WALK", "", "", net.stop_ids[lbl.prev_stop], net.stop_ids[cur], lbl.board_dep_sec, lbl.arr_sec
            });
        } else {
            const auto& trip = net.trips[lbl.trip_idx];
            legs.push_back(JourneyLeg{
                "BUS", trip.trip_id, trip.route_id, net.stop_ids[lbl.board_stop], net.stop_ids[cur], lbl.board_dep_sec, lbl.arr_sec
            });
        }
        cur = lbl.prev_stop;
        if (lbl.trip_idx >= 0) --k;
    }
    std::reverse(legs.begin(), legs.end());

    res.found = !legs.empty();
    res.arrival_sec = best_arr[dest_idx];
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
