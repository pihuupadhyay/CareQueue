# CareQueue — Hospital Patient Scheduling Simulator

A browser-based dashboard and C++ implementation of a multi-doctor, priority-based patient scheduling simulation.

## Features
- Add patients and select the number of doctors.
- Prioritize patients by severity, with arrival time as the tie-breaker.
- Enter arrival time using a 12-hour clock (for example, 3:45 PM).
- Enter treatment duration in minutes.
- View average and longest waiting times, severity distribution, doctor workload and a doctor timeline.

## Time conventions
Arrival times are entered as a local clock time and converted internally to minutes after midnight. Treatment duration and waiting time are measured in minutes and displayed as readable hours/minutes.

## Severity scale
The demo uses a simplified urgency score: 8–10 high, 5–7 moderate, and 1–4 lower urgency/stable. This is a project input only, not a clinical triage scale or medical recommendation.

## Run the frontend
Open `frontend/index.html` with VS Code Live Server, or open it directly in a browser. The browser demo uses JavaScript to mirror the scheduling policy; it does not execute the C++ binary.

## Run C++
From the project root:
```bash
g++ -std=c++17 cpp/main.cpp -o scheduler
./scheduler
```

## Complexity
The C++ implementation sorts arrivals in `O(n log n)`, and uses heaps for waiting-patient selection and doctor availability. Overall: `O(n log n + n log d)`, where `n` is patients and `d` is doctors.

## Limitations
No database, doctor specializations, preemption or priority aging. Not intended for real medical triage or clinical decisions.

## Stack
C++17 · HTML · CSS · JavaScript · Git · GitHub
