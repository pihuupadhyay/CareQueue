#include <bits/stdc++.h>
using namespace std;

struct Patient { int id, arrival, severity, treatment; }; // arrival/treatment in minutes

struct ComparePatient {
    bool operator()(const Patient& a, const Patient& b) const {
        if (a.severity == b.severity) return a.arrival > b.arrival;
        return a.severity < b.severity;
    }
};

vector<pair<int,int>> schedulePatients(vector<Patient> patients, int doctors) {
    if (doctors <= 0) throw invalid_argument("Doctors must be positive.");
    sort(patients.begin(), patients.end(), [](const Patient& a, const Patient& b) {
        if (a.arrival == b.arrival) return a.id < b.id;
        return a.arrival < b.arrival;
    });
    priority_queue<Patient, vector<Patient>, ComparePatient> waiting;
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> doctor;
    for (int d = 0; d < doctors; ++d) doctor.push({0, d});
    vector<pair<int,int>> answer;
    int i = 0, n = (int)patients.size();
    while (i < n || !waiting.empty()) {
        auto cur = doctor.top(); doctor.pop();
        int now = cur.first;
        if (waiting.empty() && i < n && patients[i].arrival > now) now = patients[i].arrival;
        while (i < n && patients[i].arrival <= now) waiting.push(patients[i++]);
        if (waiting.empty()) { doctor.push({now, cur.second}); continue; }
        Patient p = waiting.top(); waiting.pop();
        int start = max(now, p.arrival);
        answer.push_back({p.id, start});
        doctor.push({start + p.treatment, cur.second});
    }
    return answer;
}

int main() {
    vector<Patient> patients = {
        {1, 15*60, 8, 45}, {2, 15*60+10, 4, 35}, {3, 15*60+20, 10, 30},
        {4, 15*60+40, 6, 25}, {5, 15*60+50, 8, 40}
    };
    auto result = schedulePatients(patients, 2);
    cout << "Patient ID    Start Time\\n";
    for (auto [id, t] : result) {
        int h = (t / 60) % 24, m = t % 60;
        string ampm = h >= 12 ? "PM" : "AM";
        h = h % 12; if (h == 0) h = 12;
        cout << id << "             " << h << ":" << setw(2) << setfill('0') << m << " " << ampm << "\\n";
    }
}
