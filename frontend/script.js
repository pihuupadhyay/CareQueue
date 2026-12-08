const $ = id => document.getElementById(id);
const on = (id, event, handler) => $(id)?.addEventListener(event, handler);
const presets = {
  steady: [[101, 540, 8, 35], [102, 543, 4, 28], [103, 553, 6, 32], [104, 560, 5, 20], [105, 565, 10, 27], [106, 571, 3, 22]],
  surge: [[201, 540, 4, 35], [202, 540, 5, 40], [203, 541, 2, 25], [204, 545, 3, 35], [205, 547, 9, 30], [206, 549, 10, 22], [207, 550, 4, 24], [208, 553, 8, 17]],
  empty: []
};
const storageKey = workspaceHospital === "demo" ? "carequeue-workspace-v1" : `carequeue-workspace-v1:${workspaceHospital}`;
const workspaceVersion = 2;
const legacyHospitalPresets = {demo: "steady", harbor: "surge", cedar: "empty"};
const policyNames = {priority: "Severity + arrival time", fifo: "First come, first served"};
const bandNames = {high: "High", mid: "Moderate", low: "Low"};
const fromPreset = name => presets[name].map(([id, arrival, severity, treatment]) => ({id, arrival, severity, treatment}));
const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const validPatient = p => p && inRange(p.id, 1, 999999) && inRange(p.arrival, 0, 1439) &&
  inRange(p.severity, 1, 10) && inRange(p.treatment, 1, 1440);

function matchesPreset(entries, name) {
  return entries.length === presets[name].length && entries.every((p, i) => {
    const [id, arrival, severity, treatment] = presets[name][i];
    return p.id === id && p.arrival === arrival && p.severity === severity && p.treatment === treatment;
  });
}

function storeWorkspace(state) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({...state, version: workspaceVersion}));
  } catch {
    // Saving is optional.
  }
}

function restore() {
  const hospital = hospitals[workspaceHospital] ?? hospitals.demo;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.patients) && saved.patients.every(validPatient) &&
      new Set(saved.patients.map(p => p.id)).size === saved.patients.length &&
      inRange(saved.doctors, 1, 20) && Object.hasOwn(policyNames, saved.policy)) {
      const state = {...saved, scenario: Object.hasOwn(presets, saved.scenario) ? saved.scenario : "", hasRun: saved.hasRun === true};
      if (state.version !== workspaceVersion) {
        const oldPreset = legacyHospitalPresets[workspaceHospital];
        // Replace retired samples, but leave custom queues and staffing untouched.
        if (oldPreset && state.scenario === oldPreset && matchesPreset(state.patients, oldPreset)) {
          Object.assign(state, {scenario: hospital.preset, patients: fromPreset(hospital.preset), hasRun: false});
        }
        storeWorkspace(state);
      }
      return state;
    }
  } catch {
    // Storage may be disabled; the simulator still works for this session.
  }
  return {patients: fromPreset(hospital.preset), doctors: hospital.doctors, policy: "priority", scenario: hospital.preset, hasRun: false};
}

let {patients, doctors, policy, scenario, hasRun} = restore();
let result = null;
let editing = null;
let doctorScope = "all";

function saveWorkspace() {
  storeWorkspace({patients, doctors, policy, scenario, hasRun});
}

const pad = n => String(n).padStart(2, "0");
function clock(minutes) {
  const hours = Math.floor(minutes / 60) % 24;
  const days = Math.floor(minutes / 1440);
  return `${hours % 12 || 12}:${pad(minutes % 60)} ${hours < 12 ? "AM" : "PM"}${days ? ` +${days}d` : ""}`;
}
function duration(minutes) {
  if (minutes === null) return "—";
  minutes = Math.round(minutes);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes} min`;
}
const band = severity => severity >= 8 ? "high" : severity >= 5 ? "mid" : "low";
const arrivalOrder = (a, b) => a.arrival - b.arrival || a.id - b.id;
const priorityOrder = (a, b) => b.severity - a.severity || arrivalOrder(a, b);
const patientLabel = id => `CQ-${pad(id)}`;
const emptyRow = (columns, message) => `<tr><td class="empty" colspan="${columns}">${message}</td></tr>`;

function simulate(entries, count, mode) {
  const arrivals = [...entries].sort(arrivalOrder);
  const available = Array.from({length: count}, () => 0);
  const waiting = [];
  const assignments = [];
  let next = 0;
  let time = 0;
  while (next < arrivals.length || waiting.length) {
    let doctor = 0;
    for (let i = 1; i < available.length; i++) {
      if (available[i] < available[doctor]) doctor = i;
    }
    time = Math.max(time, available[doctor]);
    if (!waiting.length && next < arrivals.length) time = Math.max(time, arrivals[next].arrival);
    while (next < arrivals.length && arrivals[next].arrival <= time) waiting.push(arrivals[next++]);
    waiting.sort(mode === "priority" ? priorityOrder : arrivalOrder);
    const patient = waiting.shift();
    const finish = time + patient.treatment;
    assignments.push({...patient, doctor: doctor + 1, start: time, finish, wait: time - patient.arrival});
    available[doctor] = finish;
  }
  return assignments;
}

function summarize(schedule) {
  const average = entries => entries.length ? entries.reduce((sum, p) => sum + p.wait, 0) / entries.length : null;
  return {
    average: average(schedule),
    high: average(schedule.filter(p => p.severity >= 8)),
    longest: schedule.reduce((max, p) => !max || p.wait > max.wait ? p : max, null)
  };
}

function renderQueue() {
  if (!$("patientRows")) return;
  const counts = {high: 0, mid: 0, low: 0};
  for (const patient of patients) counts[band(patient.severity)]++;
  $("urgencyBars").innerHTML = Object.entries(counts).map(([level, count]) =>
    `<div class="urgency-row"><div><span class="badge ${level}">${bandNames[level]}</span><strong>${count}</strong></div>
    <span class="urgency-track" aria-hidden="true"><i class="${level}" style="width:${100 * count / (patients.length || 1)}%"></i></span></div>`).join("");
  const query = $("search").value.trim().toLowerCase();
  const filter = $("band").value;
  const order = $("sort").value;
  const displayed = patients.filter(p => (filter === "all" || band(p.severity) === filter) &&
    (String(p.id).includes(query) || patientLabel(p.id).toLowerCase().includes(query)));
  displayed.sort(order === "severity" ? priorityOrder : order === "treatment"
    ? (a, b) => b.treatment - a.treatment || arrivalOrder(a, b) : arrivalOrder);
  $("patientRows").innerHTML = displayed.map(p => {
    const level = band(p.severity);
    return `<tr><td><span class="patient-label"><small aria-hidden="true">CQ</small>${patientLabel(p.id)}</span></td>
      <td>${clock(p.arrival)}</td><td><span class="badge ${level}">${p.severity} · ${bandNames[level]}</span></td>
      <td>${duration(p.treatment)}</td><td><div class="row-actions">
      <button class="icon-button" type="button" data-action="edit" data-id="${p.id}" aria-label="Edit ${patientLabel(p.id)}">${viewIcon("edit")}</button>
      <button class="icon-button" type="button" data-action="remove" data-id="${p.id}" aria-label="Remove ${patientLabel(p.id)}">${viewIcon("trash")}</button>
      </div></td></tr>`;
  }).join("") || emptyRow(5, patients.length ? "No patients match these filters." : "No patients yet. Add one or load a sample scenario.");
  $("queueCount").textContent = `Showing ${displayed.length} of ${patients.length} patients`;
}

function renderResults() {
  if ($("setupQueue")) {
    $("setupQueue").innerHTML = `<a href="queue.html">Patient queue</a>: ${patients.length} ${patients.length === 1 ? "patient" : "patients"} ready to schedule.`;
    $("openTimeline").hidden = !result;
    document.querySelectorAll("[data-preset]").forEach(item => {
      if (item.dataset.preset === scenario) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
  }
  if ($("doctorFilter")) {
    if (doctorScope !== "all" && !inRange(Number(doctorScope), 1, doctors)) doctorScope = "all";
    const select = $("doctorFilter");
    if (select.options.length !== doctors + 1) {
      select.innerHTML = '<option value="all">All doctors</option>' +
        Array.from({length: doctors}, (_, i) => `<option value="${i + 1}">Doctor ${pad(i + 1)}</option>`).join("");
    }
    select.value = doctorScope;
    select.disabled = !result;
    const label = doctorScope === "all" ? "All doctors" : `Doctor ${pad(doctorScope)}`;
    $("scheduleScope").textContent = label;
    $("exportLabel").textContent = doctorScope === "all" ? "Export schedule CSV" : `Export ${label} CSV`;
    $("exportButton").disabled = !result || !visibleAssignments().length;
    $("timelineHelp").hidden = $("timelineLegend").hidden = !result;
  }
  if ($("resultState")) {
    $("resultState").textContent = result ? policyNames[policy] : "Awaiting run";
    $("resultState").classList.toggle("pending", !result);
  }
  if ($("resultHelp")) $("resultHelp").hidden = Boolean(result);
  const current = result?.summaries[policy];
  if ($("metricPatients")) {
    $("metricPatients").textContent = patients.length;
    $("metricDoctors").textContent = doctors;
    $("metricUrgent").textContent = `${patients.filter(p => p.severity >= 8).length} high urgency`;
    $("metricAverage").textContent = duration(current?.average ?? null);
    $("metricMax").textContent = duration(current?.longest?.wait ?? null);
    $("metricMaxDetail").textContent = current ? `${patientLabel(current.longest.id)} · ${policyNames[policy]}` : "Run a simulation to calculate";
  }
  if (!$("timeline") && !$("workload")) return;
  if (!result) {
    if ($("timeline")) {
      $("shiftSummary").hidden = true;
      $("timeline").innerHTML = '<p class="empty">No schedule has been generated for this queue.</p>';
      $("scheduleRows").innerHTML = emptyRow(6, "Run a simulation to see patient assignments.");
    }
    if ($("workload")) {
      $("workload").innerHTML = '<p class="empty">Doctor utilization will appear here.</p>';
      $("comparison").innerHTML = emptyRow(4, "Run the simulation to compare both policies.");
    }
    return;
  }

  const schedule = result.schedules[policy];
  const start = schedule[0].start;
  const end = schedule.reduce((latest, p) => Math.max(latest, p.finish), start);
  const span = end - start;
  const byDoctor = Array.from({length: doctors}, () => []);
  schedule.forEach(p => byDoctor[p.doctor - 1].push(p));
  if ($("timeline")) {
    const assignments = visibleAssignments();
    const displayedDoctors = doctorScope === "all" ? byDoctor.map((entries, index) => ({entries, number: index + 1})) :
      [{entries: byDoctor[Number(doctorScope) - 1], number: Number(doctorScope)}];
    $("shiftSummary").hidden = false;
    const summary = doctorScope === "all" ? [["Assigned patients", schedule.length], ["First treatment starts", clock(start)], ["Last treatment ends", clock(end)]] :
      [["Assigned patients", assignments.length], ["Total treatment time", duration(assignments.reduce((sum, p) => sum + p.treatment, 0))],
        ["First treatment starts", assignments.length ? clock(assignments[0].start) : "—"]];
    $("shiftSummary").innerHTML = summary
      .map(([label, value]) => `<div><small>${label}</small><strong>${value}</strong></div>`).join("");
    $("timeline").innerHTML = `<div class="timing-grid"><div class="timing-row"><span></span><div class="axis">
    ${[start, Math.round(start + span / 2), end].map(t => `<span>${clock(t)}</span>`).join("")}</div></div>
    ${displayedDoctors.map(({entries, number}) => `<div class="timing-row"><span class="timing-label">Dr. ${pad(number)}</span><div class="lane">
      ${entries.map(p => `<span class="slot ${band(p.severity)}" style="left:${100 * (p.start - start) / span}%;width:${100 * p.treatment / span}%"
      title="${patientLabel(p.id)} · ${clock(p.start)} to ${clock(p.finish)}">${patientLabel(p.id)}</span>`).join("")}</div></div>`).join("")}</div>`;
    $("scheduleRows").innerHTML = assignments.map(p => `<tr><td>${patientLabel(p.id)}</td><td>Dr. ${pad(p.doctor)}</td>
      <td>${clock(p.arrival)}</td><td>${clock(p.start)}</td><td>${clock(p.finish)}</td><td>${duration(p.wait)}</td></tr>`).join("") ||
      emptyRow(6, "This doctor has no assigned patients in this run.");
  }
  if (!$("workload")) return;
  $("workload").innerHTML = byDoctor.map((entries, index) => {
    const busy = entries.reduce((sum, p) => sum + p.treatment, 0);
    const share = Math.round(busy / span * 100);
    return `<div class="work-row"><span>Doctor ${index + 1}</span><span class="bar" aria-hidden="true"><i style="width:${share}%"></i></span><span>${share}% · ${duration(busy)}</span></div>`;
  }).join("");
  $("comparison").innerHTML = Object.entries(result.summaries).map(([mode, stats]) =>
    `<tr class="${mode === policy ? "selected-policy" : ""}"><td>${policyNames[mode]}${mode === policy ? " •" : ""}</td>
    <td>${duration(stats.average)}</td><td>${duration(stats.high)}</td><td>${duration(stats.longest.wait)}</td></tr>`).join("");
}

function setStatus(message) {
  if ($("status")) $("status").textContent = message;
}

function invalidate(message, persist = true) {
  result = null;
  if (persist) {
    hasRun = false;
    saveWorkspace();
  }
  setStatus(message);
  renderResults();
}

function calculateResults() {
  const schedules = Object.fromEntries(Object.keys(policyNames).map(mode => [mode, simulate(patients, doctors, mode)]));
  return {schedules, summaries: Object.fromEntries(Object.entries(schedules).map(([mode, schedule]) => [mode, summarize(schedule)]))};
}

function runSimulation() {
  if (!$("doctors").reportValidity()) return;
  doctors = $("doctors").valueAsNumber;
  if (!patients.length) {
    invalidate("Add a patient or load a scenario to run.");
    return;
  }
  hasRun = true;
  result = calculateResults();
  saveWorkspace();
  setStatus(`${patients.length} scheduled · ${policyNames[policy]}`);
  renderResults();
}

function updateQueue(message) {
  scenario = "";
  renderQueue();
  invalidate(message);
}

function openPatient(patient) {
  editing = patient?.id ?? null;
  const nextId = patients.reduce((max, entry) => Math.max(max, entry.id), 100) + 1;
  $("patientForm").reset();
  $("patientId").setCustomValidity("");
  $("patientId").value = patient?.id ?? (nextId <= 999999 ? nextId : "");
  $("arrival").value = patient ? `${pad(Math.floor(patient.arrival / 60))}:${pad(patient.arrival % 60)}` : "09:00";
  $("severity").value = patient?.severity ?? 5;
  $("treatment").value = patient?.treatment ?? 30;
  $("dialogTitle").textContent = $("savePatient").textContent = patient ? "Save patient changes" : "Add patient";
  $("patientDialog").showModal();
}

on("patientId", "input", () => $("patientId").setCustomValidity(""));
on("patientForm", "submit", event => {
  event.preventDefault();
  const id = $("patientId").valueAsNumber;
  if (patients.some(p => p.id === id && p.id !== editing)) {
    $("patientId").setCustomValidity("That patient ID is already in use.");
    $("patientId").reportValidity();
    return;
  }
  const [hours, minutes] = $("arrival").value.split(":").map(Number);
  const patient = {id, arrival: hours * 60 + minutes, severity: Number($("severity").value), treatment: $("treatment").valueAsNumber};
  if (!validPatient(patient)) return;
  const wasEditing = editing !== null;
  patients = wasEditing ? patients.map(p => p.id === editing ? patient : p) : [...patients, patient];
  $("patientDialog").close();
  updateQueue(`${patientLabel(id)} ${wasEditing ? "updated" : "added"}. Run to refresh results.`);
  $("addButton").focus();
});
on("addButton", "click", () => openPatient());
for (const id of ["closeDialog", "cancelDialog"]) on(id, "click", () => $("patientDialog").close());
on("patientRows", "click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const patient = patients.find(p => p.id === Number(button.dataset.id));
  if (!patient) return;
  if (button.dataset.action === "edit") openPatient(patient);
  else if (window.confirm(`Remove ${patientLabel(patient.id)} from this queue?`)) {
    patients = patients.filter(p => p.id !== patient.id);
    updateQueue(`${patientLabel(patient.id)} removed. Run to refresh results.`);
    $("addButton").focus();
  }
});

on("search", "input", renderQueue);
for (const id of ["band", "sort"]) on(id, "change", renderQueue);
on("scenario", "change", () => {
  const selected = $("scenario").value;
  if (!Object.hasOwn(presets, selected)) {
    $("scenario").value = scenario;
    return;
  }
  if (patients.length && !window.confirm("Replace the current queue with this scenario?")) {
    $("scenario").value = scenario;
    return;
  }
  scenario = selected;
  patients = fromPreset(scenario);
  invalidate("Scenario loaded. Run to generate results.");
});
on("doctors", "input", () => {
  if ($("doctors").validity.valid) {
    doctors = $("doctors").valueAsNumber;
    invalidate("Doctor count changed. Run to refresh results.");
  } else {
    invalidate("Enter between 1 and 20 doctors.", false);
  }
});
on("policy", "change", () => {
  policy = $("policy").value;
  saveWorkspace();
  if (result) {
    setStatus(`${patients.length} scheduled · ${policyNames[policy]}`);
    renderResults();
  } else {
    invalidate("Policy selected. Run to generate results.");
  }
});
on("runButton", "click", runSimulation);
on("doctorFilter", "change", () => {
  doctorScope = $("doctorFilter").value;
  renderResults();
});
on("exportButton", "click", () => {
  const assignments = visibleAssignments();
  if (!assignments.length) return;
  const rows = [["Patient ID", "Doctor", "Urgency", "Arrival (min from midnight)", "Start (min from midnight)", "Finish (min from midnight)", "Wait (min)", "Treatment (min)", "Policy"],
    ...assignments.map(p => [p.id, p.doctor, p.severity, p.arrival, p.start, p.finish, p.wait, p.treatment, policy])];
  const url = URL.createObjectURL(new Blob([rows.map(row => row.join(",")).join("\r\n") + "\r\n"], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = `carequeue-${policy}${doctorScope === "all" ? "" : `-doctor-${pad(doctorScope)}`}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function syncWorkspace() {
  ({patients, doctors, policy, scenario, hasRun} = restore());
  if ($("scenario")) {
    $("scenario").value = scenario;
    $("doctors").value = doctors;
    $("policy").value = policy;
  }
  result = hasRun && patients.length ? calculateResults() : null;
  if ($("scenario")) setStatus(result ? `${patients.length} scheduled · ${policyNames[policy]}` : "Ready when you are.");
  if ($("patientRows")) setStatus("");
  renderQueue();
  renderResults();
}

function visibleAssignments() {
  const schedule = result?.schedules[policy] || [];
  return doctorScope === "all" ? schedule : schedule.filter(patient => patient.doctor === Number(doctorScope));
}

if ($("severity")) $("severity").innerHTML = Array.from({length: 10}, (_, i) => `<option value="${i + 1}">${i + 1} · ${bandNames[band(i + 1)]}</option>`).join("");
window.addEventListener("pageshow", event => { if (event.persisted) syncWorkspace(); });
window.addEventListener("storage", event => { if (event.key === storageKey) syncWorkspace(); });
if (workspaceHospital) syncWorkspace();
