const hospitals = {
  demo: {name: "CareQueue Hospital", icon: "carequeue", preset: "empty", doctors: 3, description: "Build your own scenario from an empty queue."},
  harbor: {name: "Mapleford Medical Center", icon: "mapleford", preset: "steady", doctors: 3, description: "Start with steady arrivals and three doctors."},
  cedar: {name: "Brookmere General Hospital", icon: "brookmere", preset: "surge", doctors: 2, description: "Try an arrival surge with two doctors."}
};
const activeHospitalKey = "carequeue-active-demo-hospital";

function activeHospital() {
  try {
    const id = sessionStorage.getItem(activeHospitalKey);
    return Object.hasOwn(hospitals, id) ? id : null;
  } catch {
    return null;
  }
}

const workspaceHospital = activeHospital();

if (document.body.dataset.page === "login") {
  const choices = document.getElementById("hospitalChoices");
  choices.innerHTML = Object.entries(hospitals).map(([id, hospital]) => `
    <button class="hospital-option hospital-${id}" type="submit" name="hospital" value="${id}">
      <span class="hospital-icon"><img src="art/hospital-${hospital.icon}.svg" width="23" height="23" alt=""></span>
      <span><strong>${hospital.name}</strong><small>${hospital.description}</small></span>
      <span class="hospital-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span>
    </button>`).join("");
  choices.addEventListener("submit", event => {
    event.preventDefault();
    const id = event.submitter?.value;
    if (!Object.hasOwn(hospitals, id)) return;
    try {
      sessionStorage.setItem(activeHospitalKey, id);
      location.assign("index.html");
    } catch {
      document.getElementById("loginStatus").textContent = "Browser storage is blocked. Enable it to open a demo workspace.";
    }
  });
} else {
  if (!workspaceHospital) location.replace("login.html");
  window.addEventListener("pageshow", event => {
    if (event.persisted && activeHospital() !== workspaceHospital) {
      if (activeHospital()) location.reload();
      else location.replace("login.html");
    }
  });
}
