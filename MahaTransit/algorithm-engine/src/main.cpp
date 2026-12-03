#include "TransitNetwork.hpp"
#include "nlohmann/json.hpp"
#include <iostream>
#include <string>

using json = nlohmann::json;
using namespace mahatransit;

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    json req;
    try {
        std::cin >> req;
    } catch (const std::exception& e) {
        std::cout << json({{"error", std::string("Invalid JSON input: ") + e.what()}}).dump() << "\n";
        return 1;
    }

    TransitNetwork net;
    for (const auto& t : req.value("trips", json::array())) {
        TripData td;
        td.trip_id = t.value("trip_id", "");
        td.route_id = t.value("route_id", "");
        for (const auto& st : t.value("stop_times", json::array())) {
            int s_idx = net.getOrAddStop(st.at("stop_id").get<std::string>());
            td.stop_times.push_back(StopTimeEntry{
                s_idx,
                st.at("arr_sec").get<int>(),
                st.at("dep_sec").get<int>()
            });
        }
        if (td.stop_times.size() >= 2) {
            net.trips.push_back(std::move(td));
        }
    }

    for (const auto& fp : req.value("footpaths", json::array())) {
        int u = net.getOrAddStop(fp.at("from_stop_id").get<std::string>());
        int v = net.getOrAddStop(fp.at("to_stop_id").get<std::string>());
        net.footpaths[u].push_back(Footpath{v, fp.at("walk_sec").get<int>()});
    }
    net.finalize();

    std::string origin_id = req.value("origin_stop_id", "");
    std::string dest_id = req.value("destination_stop_id", "");
    int dep_sec = req.value("departure_sec", 21600);
    int max_transfers = req.value("max_transfers", 3);
    int min_transfer_sec = req.value("min_transfer_sec", 300);
    std::string algo = req.value("algorithm", "raptor");

    int origin_idx = net.stop_to_idx.count(origin_id) ? net.stop_to_idx[origin_id] : -1;
    int dest_idx = net.stop_to_idx.count(dest_id) ? net.stop_to_idx[dest_id] : -1;

    JourneyResult res;
    if (algo == "csa") {
        res = run_csa(net, origin_idx, dest_idx, dep_sec, min_transfer_sec);
    } else if (algo == "td_dijkstra") {
        res = run_td_dijkstra(net, origin_idx, dest_idx, dep_sec, min_transfer_sec);
    } else {
        res = run_raptor(net, origin_idx, dest_idx, dep_sec, max_transfers, min_transfer_sec);
    }

    json legs_json = json::array();
    for (const auto& l : res.legs) {
        legs_json.push_back({
            {"mode", l.mode},
            {"trip_id", l.trip_id},
            {"route_id", l.route_id},
            {"from_stop_id", l.from_stop_id},
            {"to_stop_id", l.to_stop_id},
            {"dep_sec", l.dep_sec},
            {"arr_sec", l.arr_sec}
        });
    }

    json out = {
        {"found", res.found},
        {"algorithm", res.algorithm},
        {"arrival_sec", res.found ? res.arrival_sec : -1},
        {"total_duration_sec", res.found ? res.total_duration_sec : -1},
        {"transfers", res.found ? res.transfers : 0},
        {"compute_ms", res.compute_ms},
        {"legs", legs_json}
    };
    std::cout << out.dump() << "\n";
    return 0;
}
