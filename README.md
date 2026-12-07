# CareQueue — Hospital Patient Scheduling Simulator

A browser-based dashboard and C++ implementation of a multi-doctor, priority-based patient scheduling simulation.

## Features
- Add, edit, remove, search, filter, and sort fictional patients.
- Set the number of doctors or load a steady-arrival, arrival-surge, or empty scenario.
- Compare severity-first and first-come-first-served scheduling with the same queue and staffing.
- View all doctors or one doctor's timeline and assignments, and export that view to CSV.
- Switch between fictional hospital workspaces with separate queues and settings in this browser.

## Time conventions
Arrival times are entered as a local clock time and converted internally to minutes after midnight. Treatment duration and waiting time are measured in minutes. Times that extend past midnight are marked with a day offset.

## Severity scale
The demo uses a simplified urgency score: 8–10 high, 5–7 moderate, and 1–4 lower urgency/stable. This is a project input only, not a clinical triage scale or medical recommendation.

## Run the frontend
Open `frontend/index.html` with VS Code Live Server, or run `python3 -m http.server 8765` from the project root and visit `http://localhost:8765/`. Use a local server rather than opening files directly so browser storage is shared between pages.

The workspace has four pages: **Simulation setup**, **Patient queue**, **Doctor timeline**, and **Analytics**. Changing the queue or doctor count requires a fresh run. The JavaScript simulator includes the C++ implementation's severity-first policy and a first-come-first-served alternative; it does not execute the C++ binary.

The hospital sign-in is a demo workspace picker, not authentication. It has no user accounts, passwords, or access control. Do not enter real patient data.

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
