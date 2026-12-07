let patients=[
{id:1,arrival:900,severity:8,treatment:45},{id:2,arrival:910,severity:4,treatment:35},
{id:3,arrival:920,severity:10,treatment:30},{id:4,arrival:940,severity:6,treatment:25},
{id:5,arrival:950,severity:8,treatment:40}];
const samples=patients.map(p=>({...p}));const $=id=>document.getElementById(id);
function clock(t){t=((t%1440)+1440)%1440;let h=Math.floor(t/60),m=t%60;return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`}
function selectedArrival(){
 const h=Number($("arrivalHour").value),m=Number($("arrivalMinute").value),period=$("arrivalPeriod").value;
 return ((h%12)+(period==="PM"?12:0))*60+m;
}
function setupTimePicker(){
 const hours=$("arrivalHour"),minutes=$("arrivalMinute");
 if(!hours || !minutes) return;
 hours.innerHTML=Array.from({length:12},(_,i)=>`<option value="${i+1}">${String(i+1).padStart(2,"0")}</option>`).join("");
 minutes.innerHTML=Array.from({length:60},(_,i)=>`<option value="${i}">${String(i).padStart(2,"0")}</option>`).join("");
 hours.value="3";minutes.value="45";$("arrivalPeriod").value="PM";
}
function duration(n){let h=Math.floor(n/60),m=n%60;return h&&m?`${h}h ${m}m`:h?`${h}h`:`${m} min`}
function severity(s){return s>=8?["High","high"]:s>=5?["Moderate","mid"]:["Stable","low"]}
function renderPatients(){
 $("patientTable").innerHTML=[...patients].sort((a,b)=>a.arrival-b.arrival||a.id-b.id).map(p=>{let [name,cls]=severity(p.severity);return `<tr><td><span class="patient">Patient #${p.id}</span><span class="sub">Emergency register</span></td><td>${clock(p.arrival)}</td><td><span class="pill"><i class="${cls}"></i>${p.severity}/10 · ${name}</span></td><td>${duration(p.treatment)}</td></tr>`}).join("");
 $("totalPatients").textContent=patients.length;$("donutTotal").textContent=patients.length;$("patientCount").textContent=String(patients.length).padStart(2,"0")+" patients";renderDonut();
}
$("patientForm").addEventListener("submit",e=>{e.preventDefault();let id=+$("patientId").value,t=selectedArrival(),s=+$("severity").value,d=+$("treatment").value;
 if(!Number.isInteger(id)||id<1||!Number.isInteger(d)||d<1||d>1440){alert("Please enter valid patient details.");return}
 if(patients.some(p=>p.id===id)){alert("Patient ID already exists.");return}
 patients.push({id,arrival:t,severity:s,treatment:d});renderPatients();clearOutput("Patient added. Run scheduling to refresh the results.");$("patientForm").reset();$("arrivalHour").value="3";$("arrivalMinute").value="45";$("arrivalPeriod").value="PM";$("severity").value="8";$("treatment").value="45";
});
function renderDonut(){let h=patients.filter(p=>p.severity>=8).length,m=patients.filter(p=>p.severity>=5&&p.severity<=7).length,l=patients.length-h-m,total=patients.length||1,a=h/total*100,b=m/total*100;$("donut").style.background=`conic-gradient(#c9796c 0 ${a}%,#d4a153 ${a}% ${a+b}%,#77a78a ${a+b}% 100%)`;$("highCount").textContent=h;$("midCount").textContent=m;$("lowCount").textContent=l}
function run(){
 let count=+$("doctors").value;if(!Number.isInteger(count)||count<1||count>20){alert("Choose 1–20 doctors.");return}if(!patients.length){alert("Add a patient first.");return}
 let docs=Array.from({length:count},(_,i)=>({id:i+1,free:0})),arr=[...patients].sort((a,b)=>a.arrival-b.arrival||a.id-b.id),q=[],i=0,out=[];
 while(i<arr.length||q.length){docs.sort((a,b)=>a.free-b.free||a.id-b.id);let doc=docs.shift(),now=doc.free;
  if(!q.length&&i<arr.length&&arr[i].arrival>now)now=arr[i].arrival;
  while(i<arr.length&&arr[i].arrival<=now)q.push(arr[i++]);
  q.sort((a,b)=>b.severity-a.severity||a.arrival-b.arrival||a.id-b.id);let p=q.shift(),start=Math.max(now,p.arrival),finish=start+p.treatment;
  out.push({id:p.id,doctor:doc.id,start,finish,wait:start-p.arrival,treatment:p.treatment});doc.free=finish;docs.push(doc);
 }
 showResults(out,count);
}
function showResults(out,count){
 $("scheduleTable").innerHTML=out.map(x=>`<tr><td><span class="patient">Patient #${x.id}</span></td><td>Doctor ${x.doctor}</td><td>${clock(x.start)}</td><td>${clock(x.finish)}</td><td>${duration(x.wait)}</td></tr>`).join("");
 let total=out.reduce((s,x)=>s+x.wait,0),max=Math.max(...out.map(x=>x.wait));$("averageWait").textContent=duration(Math.round(total/out.length));$("maxWait").textContent=duration(max);$("totalDoctors").textContent=count;$("scheduleStatus").textContent="SIMULATION COMPLETE";$("scheduleStatus").classList.add("done");
 renderWork(out,count);renderTimeline(out,count);$("statusMessage").textContent=`Simulation complete · ${out.length} patients scheduled across ${count} doctor${count===1?"":"s"}.`;
}
function renderWork(out,count){$("workload").innerHTML=Array.from({length:count},(_,i)=>({id:i+1,mins:out.filter(x=>x.doctor===i+1).reduce((s,x)=>s+x.treatment,0)})).map(x=>`<div class="work-row"><span class="work-label">Doctor ${x.id}</span><div class="track"><div class="fill" style="width:${Math.max(2,x.mins/Math.max(1,...out.map(v=>out.filter(z=>z.doctor===v.doctor).reduce((s,z)=>s+z.treatment,0)))*100)}%"></div></div><span class="work-value">${duration(x.mins)}</span></div>`).join("")}
function renderTimeline(out,count){let min=Math.min(...out.map(x=>x.start)),max=Math.max(...out.map(x=>x.finish)),span=Math.max(1,max-min),html="";for(let d=1;d<=count;d++){let blocks=out.filter(x=>x.doctor===d).map((x,i)=>{let left=(x.start-min)/span*100,w=Math.max(7,x.treatment/span*100);return `<div class="block ${i%3===1?"alt":i%3===2?"blue":""}" style="left:${left}%;width:${Math.min(w,100-left)}%" title="Patient ${x.id}: ${clock(x.start)} to ${clock(x.finish)}">#${x.id} · ${clock(x.start)}</div>`}).join("");html+=`<div class="timeline-row"><span class="timeline-doctor">Doctor ${d}</span><div class="trackline">${blocks}</div></div>`}$("timeline").innerHTML=html}
function clearOutput(msg){$("scheduleTable").innerHTML='<tr><td colspan="5" class="empty">Run scheduling to generate an updated schedule.</td></tr>';$("timeline").innerHTML='<p class="empty">The doctor timeline will appear here after simulation.</p>';$("workload").innerHTML='<p class="empty">Run the simulation to see doctor workload.</p>';$("averageWait").textContent="—";$("maxWait").textContent="—";$("scheduleStatus").textContent="NOT RUN";$("scheduleStatus").classList.remove("done");$("statusMessage").textContent=msg}
function reset(){patients=samples.map(p=>({...p}));$("doctors").value=2;$("totalDoctors").textContent=2;$("patientId").value="";$("arrivalHour").value="3";$("arrivalMinute").value="45";$("arrivalPeriod").value="PM";$("severity").value=8;$("treatment").value=45;renderPatients();clearOutput("Sample patients restored. Ready for a fresh simulation.")}
$("runButton").addEventListener("click",run);$("resetButton").addEventListener("click",reset);$("doctors").addEventListener("change",()=>$("totalDoctors").textContent=$("doctors").value||"—");setupTimePicker();renderPatients();
