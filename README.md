# CareQueue

**[Open the public demo](https://pihuupadhyay.github.io/CareQueue/)**

[![CareQueue's hospital workspace selection page](docs/carequeue-preview.jpg)](https://pihuupadhyay.github.io/CareQueue/)

## A new way to organize patient queues

CareQueue uses a heap-optimized scheduling algorithm to build a patient queue from **both severity and arrival time**. Patients enter the queue only after they arrive. When a doctor is free, the algorithm selects the most urgent patient already waiting and uses earlier arrival to break severity ties. Treatment duration determines when that doctor is available again.

## Features

- Build your own queue or try steady-arrival and arrival-surge examples in separate fictional hospital workspaces.
- Adjust doctor staffing and see how it changes wait times and workload.
- View all doctors or an individual doctor's timeline, then export the treatment schedule as CSV.
- Compare the arrival-aware queue against first-come, first-served using the same patients and staffing.

## Algorithm and time complexity

The [C++17 implementation](cpp/main.cpp) sorts patients by arrival time, uses a priority queue for waiting patients, and tracks doctor availability in a min-heap.

For **n** patients and **d** doctors, sorting and scheduling take **O(n log n + n log d)** time after doctor initialization, which is **O(d log d)** at worst. Space is **O(n + d)**. These bounds describe the C++ implementation; the browser demo applies the same queue policy in JavaScript using arrays.

## Uses

Try staffing and patient-arrival scenarios, compare queue policies, or use CareQueue to learn how priority queues and heaps work in a multi-doctor setting.

*For fictional data only. Not for clinical triage or real patient care.*
