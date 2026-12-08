const workspacePage = document.body.dataset.page;
const viewIcon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const iconPaths = {
  pulse: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  sliders: '<path d="M4 7h4m5 0h7M4 17h9m5 0h2"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 4a3 3 0 0 1 0 6m2 4a4 4 0 0 1 3 4v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4m-5 4h18m-13 5h3m3 0h2"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M10.4 4.8 3 18a1.4 1.4 0 0 0 1.2 2h15.6a1.4 1.4 0 0 0 1.2-2L13.6 4.8a1.8 1.8 0 0 0-3.2 0ZM12 9v4m0 3h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  edit: '<path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-7 4v5m3-5v5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const destinations = {
  setup: {title: "Simulation setup", href: "index.html", icon: "sliders", step: "01", stage: "Configure", intro: "Set up your scenario, choose how patients are prioritized, and see what happens when the queue starts moving."},
  queue: {title: "Patient queue", href: "queue.html", icon: "users", step: "02", stage: "Intake", intro: "Build your fictional patient roster and decide when each patient arrives, how urgent they are, and how long treatment takes."},
  timeline: {title: "Doctor timeline", href: "timeline.html", icon: "calendar", step: "03", stage: "Assignments", intro: "Follow every assignment through the shift. See when treatment starts, who handles it, and where gaps open up."},
  analytics: {title: "Analytics", href: "analytics.html", icon: "chart", step: "04", stage: "Results", intro: "Compare the trade-offs between scheduling policies and see where staffing makes a difference."}
};
const table = (label, columns, id) => `<div class="table-scroll" role="region" aria-label="${label}" tabindex="0">
  <table><thead><tr>${columns.map(column => `<th scope="col">${column}</th>`).join("")}</tr></thead><tbody id="${id}"></tbody></table></div>`;
const views = {
  setup: () => `<div class="setup-grid"><section class="panel setup-panel" aria-labelledby="simulation-title">
    <div class="panel-heading"><div><p class="eyebrow">SCENARIO SETTINGS</p><h2 id="simulation-title">Configure your run</h2></div></div>
    <div class="setup-fields">
      <label>Load scenario<select id="scenario" aria-describedby="scenarioNotice"><option value="" disabled>Custom queue</option><option value="steady">Steady arrivals</option><option value="surge">Arrival surge</option><option value="empty">Empty queue</option></select></label>
      <label>Doctors<input id="doctors" type="number" min="1" max="20" step="1" required></label>
      <label>Scheduling policy<select id="policy" aria-describedby="policyHelp"><option value="priority">Severity + arrival time</option><option value="fifo">First come, first served</option></select></label>
    </div>
    <p id="policyHelp" class="panel-copy">The <b>Severity + arrival time</b> policy considers only patients who have arrived. It prioritizes urgency and uses earlier arrival to break ties.</p>
    <div class="scenario-tip">
      <span class="scenario-icon">${viewIcon("info")}</span>
      <div><strong>What does Load scenario do?</strong><p id="scenarioNotice">It fills or clears the queue with fictional sample patients. It replaces any existing patients after confirmation, but keeps your doctor count and scheduling policy.</p>
      <ul class="scenario-examples">
        <li data-preset="steady"><b>Steady arrivals</b> — Six patients arrive over about 30 minutes.</li>
        <li data-preset="surge"><b>Arrival surge</b> — Eight patients arrive within 13 minutes, including several higher-urgency cases.</li>
        <li data-preset="empty"><b>Empty queue</b> — Start with no patients and add your own.</li>
      </ul></div>
    </div>
    <p class="panel-copy" id="setupQueue"></p>
    <div class="setup-actions"><button id="runButton" class="button primary" type="button">${viewIcon("play")} Run simulation</button>
      <a class="button quiet" id="openTimeline" href="timeline.html" hidden>View doctor timeline ${viewIcon("arrow")}</a></div>
    <p class="panel-footer" id="status" role="status"></p>
  </section>
  <aside class="panel guide" aria-labelledby="guide-title">
    <p class="eyebrow">QUICK START</p><h2 id="guide-title">From queue to results</h2>
    <ol>
      <li><span>${viewIcon("users")}</span><div><a href="queue.html">Build the roster ${viewIcon("arrow")}</a><p>Use the sample patients or add your own.</p></div></li>
      <li><span>${viewIcon("calendar")}</span><div><a href="timeline.html">Inspect the schedule ${viewIcon("arrow")}</a><p>After running, see when each doctor is busy.</p></div></li>
      <li><span>${viewIcon("chart")}</span><div><a href="analytics.html">Compare outcomes ${viewIcon("arrow")}</a><p>Check waiting times under both policies.</p></div></li>
    </ol>
  </aside></div>`,
  queue: () => `<div class="queue-grid"><section class="panel" aria-labelledby="queue-title">
    <div class="panel-heading"><h2 id="queue-title">Manage patients</h2><button id="addButton" class="button primary" type="button">${viewIcon("plus")} Add patient</button></div>
    <div class="toolbar">
      <label class="search">${viewIcon("search")}<input id="search" type="search" placeholder="Search patient ID" aria-label="Search patient ID"></label>
      <select id="band" aria-label="Filter by urgency"><option value="all">All urgency levels</option><option value="high">High</option><option value="mid">Moderate</option><option value="low">Low</option></select>
      <select id="sort" aria-label="Sort patient queue"><option value="arrival">Arrival order</option><option value="severity">Highest urgency</option><option value="treatment">Longest treatment</option></select>
    </div>
    ${table("Patient queue table", ["Patient", "Arrival", "Urgency", "Treatment", '<span class="sr-only">Actions</span>'], "patientRows")}
    <p id="queueCount" class="panel-footer" role="status"></p>
    <p id="status" class="panel-footer" role="status"></p>
  </section>
  <aside class="panel urgency-panel" aria-labelledby="urgency-title">
    <p class="eyebrow">CURRENT ROSTER</p><h2 id="urgency-title">Urgency mix</h2>
    <div id="urgencyBars" class="urgency-bars"></div>
    <p class="panel-copy">Scores are for this simulation only, not clinical triage.</p>
  </aside></div>`,
  timeline: () => `<section class="panel timeline-panel" aria-labelledby="schedule-title">
    <div class="panel-heading"><div><p class="eyebrow">SHIFT VIEW</p><h2 id="schedule-title">Doctor timeline</h2></div><span id="resultState" class="state pending">Awaiting run</span></div>
    <div class="timeline-toolbar">
      <label>View by doctor<select id="doctorFilter" aria-describedby="doctorFilterHelp"><option value="all">All doctors</option></select></label>
      <p id="doctorFilterHelp" class="panel-copy">Pick a doctor to show only their timeline and treatment schedule.</p>
    </div>
    <div class="shift-summary" id="shiftSummary" hidden></div>
    <p id="timelineHelp" class="panel-copy" hidden>Each row is a doctor. A block shows when a patient is in treatment; gaps mean the doctor is idle. The time axis is the same for every doctor.</p>
    <div id="timeline" class="timeline" role="region" aria-label="Visual treatment timeline" tabindex="0"></div>
    <div id="timelineLegend" class="legend" hidden><span>Patient urgency:</span><span><i class="high"></i> High</span><span><i class="mid"></i> Moderate</span><span><i class="low"></i> Low</span></div>
    <p id="resultHelp" class="panel-copy"><a href="index.html">Go to Simulation setup</a> to run or refresh the schedule.</p>
  </section>
  <section class="panel treatment-panel" aria-labelledby="treatment-title">
    <div class="panel-heading"><div><p class="eyebrow">ASSIGNMENT DETAILS</p><h2 id="treatment-title">Treatment schedule</h2></div><span id="scheduleScope" class="state pending">All doctors</span></div>
    <p class="panel-copy">One row per patient, ordered by treatment start. Wait time is the time from arrival until treatment begins.</p>
    ${table("Treatment schedule", ["Patient", "Doctor", "Arrival", "Treatment starts", "Treatment ends", "Wait time"], "scheduleRows")}
  </section>`,
  analytics: () => `<section class="metrics" aria-label="Simulation metrics">
    ${[["users", "purple", "Patients in queue", "metricPatients", '<small id="metricUrgent">—</small>'],
       ["pulse", "teal", "Doctors on duty", "metricDoctors", "<small>Available for assignments</small>"],
       ["clock", "blue", "Average wait", "metricAverage", "<small>Arrival to treatment start</small>"],
       ["alert", "orange", "Longest wait", "metricMax", '<small id="metricMaxDetail">—</small>']].map(([name, color, title, id, note]) =>
         `<article class="metric"><span class="metric-icon ${color}">${viewIcon(name)}</span><span>${title}</span><strong id="${id}">—</strong>${note}</article>`).join("")}
  </section>
  <p id="resultHelp" class="panel-copy"><a href="index.html">Go to Simulation setup</a> to calculate results.</p>
  <div class="analytics-grid">
    <section class="panel"><div class="panel-heading"><h2>Doctor workload</h2></div><p class="panel-copy">Share of the simulation window spent treating patients.</p><div id="workload" class="workload"></div></section>
    <section class="panel"><div class="panel-heading"><h2>Compare scheduling policies</h2></div><p class="panel-copy">Same patients and doctors, different ways to choose the next patient.</p>
      ${table("Policy comparison table", ["Policy", "Average", "High urgency average", "Longest"], "comparison")}</section>
  </div>`
};
const patientDialogView = `<dialog id="patientDialog" aria-labelledby="dialogTitle">
  <form id="patientForm">
    <div class="dialog-heading"><div><p class="eyebrow">PATIENT INTAKE</p><h2 id="dialogTitle">Add patient</h2></div><button id="closeDialog" class="icon-button" aria-label="Close patient form" type="button">×</button></div>
    <p class="muted">Use a fictional ID. Urgency is a simulation input, not a clinical score.</p>
    <div class="form-grid">
      <label>Patient ID<input id="patientId" type="number" min="1" max="999999" step="1" required autofocus></label>
      <label>Arrival time<input id="arrival" type="time" value="09:00" required></label>
      <label>Urgency score<select id="severity"></select></label>
      <label>Treatment (minutes)<input id="treatment" type="number" min="1" max="1440" step="1" value="30" required></label>
    </div>
    <div class="dialog-actions"><button id="cancelDialog" class="button quiet" type="button">Cancel</button><button class="button primary" id="savePatient" type="submit">Add patient</button></div>
  </form>
</dialog>`;

const activeDestination = destinations[workspacePage];
const headerActions = {
  queue: `<a class="button quiet" href="index.html">Simulation setup ${viewIcon("arrow")}</a>`,
  timeline: `<button class="button quiet" id="exportButton" type="button">${viewIcon("download")} <span id="exportLabel">Export schedule CSV</span></button>`,
  analytics: `<a class="button quiet" href="timeline.html">Doctor timeline ${viewIcon("arrow")}</a>`
};
if (workspaceHospital) document.body.insertAdjacentHTML("beforeend", `
  <svg class="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${Object.entries(iconPaths).map(([name, path]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${path}</symbol>`).join("")}</svg>
  <a class="skip" href="#content">Skip to content</a>
  <aside class="sidebar" id="workspaceSidebar">
    <div class="sidebar-heading">
      <a class="brand" href="index.html"><span class="brand-mark">${viewIcon("pulse")}</span><span>CareQueue<small>SIMULATION LAB</small></span></a>
      <button class="drawer-close" type="button" id="closeMenu" aria-label="Close navigation">${viewIcon("close")}</button>
    </div>
    <nav aria-label="Workspace pages"><p>WORKSPACE</p>
      ${Object.entries(destinations).map(([key, item]) => `<a href="${item.href}"${key === workspacePage ? ' aria-current="page"' : ""}>${viewIcon(item.icon)} ${item.title}</a>`).join("")}
    </nav>
    <div class="sidebar-note">${viewIcon("info")}<div><b>Simulation only</b><small>Use fictional records, never real patient information.</small></div></div>
  </aside>
  <div class="drawer-scrim" id="drawerScrim" aria-hidden="true"></div>
  <div class="shell">
    <header class="topbar">
      <div class="topbar-location">
        <button class="drawer-toggle" type="button" id="openMenu" aria-label="Open navigation" aria-expanded="false" aria-controls="workspaceSidebar">${viewIcon("menu")}</button>
        <span><span class="topbar-prefix">Workspace <span class="slash">/</span> </span><b>${activeDestination.title}</b></span>
      </div>
      <div class="hospital-bar"><span class="sandbox"><i></i> ${hospitals[workspaceHospital].name}</span><a class="switch-hospital" href="login.html" id="switchHospital">Switch hospital</a></div>
    </header>
    <main id="content" tabindex="-1">
      <header class="hero">
        <div class="hero-content">
          <div class="hero-marker"><span>${activeDestination.step} / 04</span> ${activeDestination.stage}</div>
          <h1>${activeDestination.title}</h1>
          <p>${activeDestination.intro}</p>
          <div class="hero-steps" aria-hidden="true">${Object.keys(destinations).map(key => `<i${key === workspacePage ? ' class="current"' : ""}></i>`).join("")}</div>
        </div>
        <div class="hero-art" aria-hidden="true"><img src="art/${workspacePage}.jpg" width="960" height="640" alt="" fetchpriority="high"></div>
      </header>
      <div class="page-body">
        ${headerActions[workspacePage] ? `<div class="page-actions">${headerActions[workspacePage]}</div>` : ""}
        ${views[workspacePage]()}
      </div>
      <footer><span><b>CareQueue</b> · Simulation Lab</span><span>A scheduling simulator, not a clinical decision tool.</span></footer>
    </main>
  </div>
  ${workspacePage === "queue" ? patientDialogView : ""}
`);

document.getElementById("switchHospital")?.addEventListener("click", () => {
  try { sessionStorage.removeItem(activeHospitalKey); } catch { /* Storage is unavailable. */ }
});

if (workspaceHospital) {
  const mobile = matchMedia("(max-width: 820px)");
  const openMenu = document.getElementById("openMenu");
  const closeMenu = document.getElementById("closeMenu");
  const sidebar = document.getElementById("workspaceSidebar");
  const shell = document.querySelector(".shell");
  const skip = document.querySelector(".skip");

  function setDrawer(open, returnFocus = false) {
    document.body.classList.toggle("drawer-open", open);
    openMenu.setAttribute("aria-expanded", String(open));
    shell.inert = open;
    skip.inert = open;
    sidebar.inert = mobile.matches && !open;
    if (open) {
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
      sidebar.setAttribute("aria-label", "Workspace navigation");
      closeMenu.focus();
    } else {
      for (const attribute of ["role", "aria-modal", "aria-label"]) sidebar.removeAttribute(attribute);
      if (returnFocus && mobile.matches) openMenu.focus();
    }
  }

  openMenu.addEventListener("click", () => {
    if (mobile.matches) setDrawer(true);
  });
  closeMenu.addEventListener("click", () => setDrawer(false, true));
  document.getElementById("drawerScrim").addEventListener("click", () => setDrawer(false, true));
  mobile.addEventListener("change", () => {
    if (openMenu.getAttribute("aria-expanded") === "true") {
      setDrawer(false);
      if (!mobile.matches) sidebar.querySelector('[aria-current="page"]')?.focus();
    } else {
      sidebar.inert = mobile.matches;
    }
  });
  sidebar.addEventListener("keydown", event => {
    if (openMenu.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      event.preventDefault();
      setDrawer(false, true);
    }
    if (event.key === "Tab") {
      const focusable = [...sidebar.querySelectorAll("a[href], button:not([disabled])")];
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) setDrawer(false);
  });
  setDrawer(false);
}
