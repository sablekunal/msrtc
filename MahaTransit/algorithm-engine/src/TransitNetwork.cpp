#include "TransitNetwork.hpp"
#include <algorithm>

namespace mahatransit {

int TransitNetwork::getOrAddStop(const std::string& stop_id) {
    auto it = stop_to_idx.find(stop_id);
    if (it != stop_to_idx.end()) return it->second;
    int idx = static_cast<int>(stop_ids.size());
    stop_ids.push_back(stop_id);
    stop_to_idx[stop_id] = idx;
    stop_trips.emplace_back();
    footpaths.emplace_back();
    return idx;
}

void TransitNetwork::finalize() {
    connections.clear();
    for (int t_idx = 0; t_idx < static_cast<int>(trips.size()); ++t_idx) {
        const auto& st = trips[t_idx].stop_times;
        for (int s = 0; s < static_cast<int>(st.size()); ++s) {
            stop_trips[st[s].stop_idx].emplace_back(t_idx, s);
            if (s + 1 < static_cast<int>(st.size())) {
                connections.push_back(Connection{
                    t_idx, st[s].stop_idx, st[s + 1].stop_idx, st[s].dep_sec, st[s + 1].arr_sec
                });
            }
        }
    }
    std::sort(connections.begin(), connections.end(), [](const Connection& a, const Connection& b) {
        if (a.dep_sec != b.dep_sec) return a.dep_sec < b.dep_sec;
        return a.arr_sec < b.arr_sec;
    });
}

} // namespace mahatransit
