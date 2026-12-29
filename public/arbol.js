import { explorerStages } from './explorador.js';
import { virtues } from './strengths.js';
import { treeParts as parts, treeOrder as order, treeLimits, emptyTreePayload } from './arbol-model.js';
import { drawTree } from './arbol-ilustracion.js';
import { downloadTreePdf } from './arbol-pdf.js';
import { coachingShowConfirmToast } from './coaching-ui.js';

const el = id => document.getElementById(id);
const session = {
  ...emptyTreePayload(),
  drafts: Object.fromEntries(order.map(key => [key, ""])),
  active: "roots",
  editId: "",
};
let nextId = 0;
const note = text => ({ id: String(++nextId), text });
let invitationCode = "";
let participantKey = "";
let revision = 0;
let completed = false;
let practice = false;
let explore;
let finalizing = false;
let savedSignature = "";
let saveTimer;
let saving;
let retrySnapshot;
let finalAttempt;
let reviewing = false;
const cards = {};
const rails = {left:["leaves","fruits","roots"],right:["branches","center","trunk"]};

Object.entries(rails).forEach(([side,keys]) => keys.forEach(key => {
  const part = parts[key];
  const card = document.createElement("article");
  card.className = "card";
  card.style.setProperty("--tone",part.tone);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-head";
  button.setAttribute("aria-controls","editor");
  button.setAttribute("aria-label",part.label + " · " + part.meaning);
  const marker = document.createElement("span");
  marker.className = "card-marker";
  marker.setAttribute("aria-hidden","true");
  const title = document.createElement("span");
  title.className = "card-title";
  const label = document.createElement("strong");
  label.textContent = part.label;
  const meaning = document.createElement("small");
  meaning.textContent = part.meaning;
  title.append(label,meaning);
  button.append(marker,title);
  button.addEventListener("click",()=>explore ? explore(key) : selectPart(key,true));
  const list = document.createElement("ul");
  list.className = "card-items";
  const empty = document.createElement("p");
  empty.className = "card-empty";
  empty.textContent = "Añadir respuesta";
  card.append(button,list,empty);
  el(side).append(card);
  cards[key] = {card,button,list,empty,side};
}));

const strengthSelect = el("strength");
strengthSelect.add(new Option("Elige una fortaleza",""));
virtues.forEach(([virtue, strengths]) => {
  const group = document.createElement("optgroup");
  group.label = virtue;
  strengths.forEach(strength => group.append(new Option(strength,strength)));
  strengthSelect.append(group);
});

function linkedNote(keys,id) {
  return keys.flatMap(key=>session.notes[key]).find(item=>item.id===id);
}
const experienceKeys = ["fruits","leaves"];

function renderCards() {
  let completed = 0;
  const highlightedExperience = session.strength && session.experience;
  const highlightedGoal = session.strength && session.goal;
  order.forEach(key => {
    const {card,button,list,empty} = cards[key];
    const hasStrength = key === "trunk" && Boolean(session.strength);
    const responses = session.notes[key];
    const complete = hasStrength || responses.length > 0;
    const active = !reviewing && key === session.active;
    if (complete) completed++;
    card.classList.toggle("complete",complete);
    card.classList.toggle("active",active);
    const linked = hasStrength || responses.some(item=>item.id===highlightedExperience || item.id===highlightedGoal);
    card.classList.toggle("linked",linked);
    button.setAttribute("aria-expanded",String(active));
    button.disabled = (!practice && completed) || finalizing || Boolean(finalAttempt);
    list.replaceChildren();
    if (hasStrength) {
      const item = document.createElement("li");
      item.className = "strength-tag";
      item.textContent = session.strength;
      list.append(item);
    }
    responses.forEach(response => {
      const item = document.createElement("li");
      item.textContent = response.text;
      if (response.id === highlightedExperience || response.id === highlightedGoal) item.className = "strength-tag";
      list.append(item);
    });
    empty.hidden = complete;
    list.hidden = !complete;
  });
  el("progress").value = completed;
  el("progress-caption").textContent = completed + " de 6 con respuestas";
  drawLinks();
}

function commitPhrase() {
  const key = session.active;
  const draft = session.drafts[key].trim();
  if (!draft) {
    if (!session.editId) return true;
    el("note-status").textContent = "Escribe el cambio o pulsa Cancelar. Usa Borrar para quitar la nota.";
    return false;
  }
  if (session.editId) {
    const entry = session.notes[key].find(item => item.id === session.editId);
    if (entry) entry.text = draft;
    el("note-status").textContent = "Nota actualizada en " + parts[key].label + ".";
  } else {
    if (session.notes[key].length >= treeLimits.perPart) {
      el("note-status").textContent = "Esta parte admite hasta " + treeLimits.perPart + " notas. Puedes editar una existente.";
      return false;
    }
    session.notes[key].push(note(draft));
    el("note-status").textContent = "Respuesta añadida a " + parts[key].label + ".";
  }
  session.editId = "";
  session.drafts[key] = "";
  scheduleSave();
  return true;
}

function fillLinkSelect(select,keys,current,empty,createFirst) {
  const hasNotes = keys.some(key=>session.notes[key].length);
  select.replaceChildren(new Option(hasNotes ? empty : createFirst,""));
  keys.forEach(key => {
    const entries = session.notes[key];
    if (!entries.length) return;
    const group = document.createElement("optgroup");
    group.label = parts[key].label;
    entries.forEach(item=>group.append(new Option(item.text,item.id)));
    select.append(group);
  });
  select.value = current;
  select.disabled = !session.strength || !hasNotes;
}

function renderEditor() {
  const key = session.active;
  const part = parts[key];
  el("section-title").textContent = part.label + " · " + part.meaning;
  el("prompt").textContent = part.prompt;
  el("phrase").placeholder = part.placeholder;
  el("phrase").value = session.drafts[key];
  el("previous").hidden = key === order[0];
  el("next").hidden = key === order.at(-1);
  el("save-note").textContent = session.editId ? "Guardar cambio" : "Añadir a la nota";
  el("cancel-note").hidden = !session.editId;
  el("bridge").hidden = key !== "trunk";
  const list = el("answers");
  list.replaceChildren();
  session.notes[key].forEach((item,index) => {
    const row = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = item.text;
    const remove = document.createElement("button");
    remove.className = "remove";
    remove.type = "button";
    remove.setAttribute("aria-label","Borrar " + item.text);
    remove.textContent = "Borrar";
    const edit = document.createElement("button");
    edit.className = "remove";
    edit.type = "button";
    edit.setAttribute("aria-label","Editar " + item.text);
    edit.textContent = "Editar";
    edit.addEventListener("click",()=> {
      if (session.editId === item.id) {
        el("phrase").focus();
        return;
      }
      if (!commitPhrase()) return;
      session.editId = item.id;
      session.drafts[key] = item.text;
      renderEditor();
      renderCards();
      el("phrase").focus();
      el("phrase").select();
    });
    remove.addEventListener("click",()=> {
      session.notes[key].splice(index,1);
      if (session.editId === item.id) {
        session.editId = "";
        session.drafts[key] = "";
      }
      if (session.experience === item.id) session.experience = "";
      if (session.goal === item.id) session.goal = "";
      el("note-status").textContent = "Nota borrada de " + parts[key].label + ".";
      scheduleSave();
      renderEditor();
      renderCards();
      el("phrase").focus();
    });
    row.append(text,edit,remove);
    list.append(row);
  });
  if (key === "trunk") {
    strengthSelect.value = session.strength;
    fillLinkSelect(el("experience"),experienceKeys,session.experience,"Elige un fruto o una hoja","Agrega primero un fruto o una hoja");
    fillLinkSelect(el("goal"),["branches"],session.goal,"Elige una aspiración","Agrega primero una rama");
  }
}
function selectPart(key,moveFocus) {
  if (completed || finalizing || finalAttempt) return;
  if (!reviewing && key !== session.active && !commitPhrase() && !practice) return;
  reviewing = false;
  session.active = key;
  el("note-status").textContent = "";
  el("closing").hidden = true;
  el("editor").hidden = false;
  renderEditor();
  renderCards();
  scheduleSave();
  if (moveFocus) {
    el("section-title").focus({preventScroll:true});
    el("editor").scrollIntoView({block:"nearest"});
  }
}
function updateClosing() {
  const connection = el("connection");
  connection.hidden = !session.strength;
  const chosen = document.createElement("strong");
  chosen.textContent = session.strength;
  const used = linkedNote(experienceKeys,session.experience);
  const goal = linkedNote(["branches"],session.goal);
  connection.replaceChildren(chosen);
  if (used) connection.append(" · La usé cuando: " + used.text);
  if (goal) connection.append(" · Quiero aplicarla para: " + goal.text);
}
function showReview(moveFocus = true) {
  if (!commitPhrase() && !practice) return;
  reviewing = true;
  el("editor").hidden = true;
  el("closing").hidden = false;
  el("insight").value = session.insight;
  el("step").value = session.step;
  renderCards();
  updateClosing();
  scheduleSave();
  if (moveFocus) {
    el("map").setAttribute("tabindex","-1");
    el("map").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

el("form").addEventListener("submit",event=>{
  event.preventDefault();
  if (commitPhrase()) {
    renderEditor();
    renderCards();
  }
  el("phrase").focus();
});
el("session-focus").addEventListener("input",event=>{session.focus=event.target.value;scheduleSave()});
el("participant-name").addEventListener("input",()=>scheduleSave());
el("phrase").addEventListener("input",event=>{session.drafts[session.active]=event.target.value});
el("insight").addEventListener("input",event=>{session.insight=event.target.value;scheduleSave()});
el("step").addEventListener("input",event=>{session.step=event.target.value;scheduleSave()});
strengthSelect.addEventListener("change",event=>{
  session.strength=event.target.value;
  if (!session.strength) {
    session.experience="";
    session.goal="";
  }
  renderEditor();
  renderCards();
  scheduleSave();
});
el("experience").addEventListener("change",event=>{session.experience=event.target.value;renderCards();scheduleSave()});
el("goal").addEventListener("change",event=>{session.goal=event.target.value;renderCards();scheduleSave()});
el("cancel-note").addEventListener("click",()=> {
  session.editId = "";
  session.drafts[session.active] = "";
  el("note-status").textContent = "";
  renderEditor();
  el("phrase").focus();
});
const browsePart = key => explore ? explore(key) : selectPart(key,true);
el("previous").addEventListener("click",()=>browsePart(order[order.indexOf(session.active)-1]));
el("next").addEventListener("click",()=>browsePart(order[order.indexOf(session.active)+1]));
el("review").addEventListener("click",()=>explore ? explore("closing") : showReview());
el("edit").addEventListener("click",()=>browsePart(session.active));
function resultPayload() {
  const { focus, insight, step, notes, strength, experience, goal } = session;
  return structuredClone({ focus, insight, step, notes, strength, experience, goal });
}
el("print").addEventListener("click",async ()=> {
  el("print").disabled = true;
  el("pdf-status").textContent = "Preparando el PDF…";
  try {
    await downloadTreePdf(resultPayload(), {
      name: el("participant-name").value.trim(),
      treeCanvas: el("tree")
    });
    el("pdf-status").textContent = "PDF preparado.";
  } catch {
    el("pdf-status").textContent = "No pudimos preparar el PDF. Intenta nuevamente.";
  } finally {
    el("print").disabled = false;
  }
});
async function participantRequest(action, data) {
  const response = await fetch("/api/life-tree-" + action, {
    method: action === "progress" ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({ ...data, code: invitationCode, key: participantKey }),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || "No pudimos conectar con la sesión."), { status: response.status });
  return result;
}

function browserKey() {
  const storageKey = "arbol-de-la-vida-participante";
  try {
    const existing = localStorage.getItem(storageKey);
    if (/^[a-f0-9]{32}$/.test(existing || "")) return existing;
    const key = crypto.randomUUID().replaceAll("-", "");
    localStorage.setItem(storageKey, key);
    return key;
  } catch {
    return crypto.randomUUID().replaceAll("-", "");
  }
}

function snapshot() {
  return {
    name: el("participant-name").value.trim(),
    payload: resultPayload(),
    stage: reviewing ? "closing" : session.active,
  };
}

function flush() {
  if (saving) return saving;
  const pending = retrySnapshot || snapshot();
  const signature = JSON.stringify(pending);
  if (signature === savedSignature) return Promise.resolve();
  retrySnapshot = pending;
  saving = participantRequest("progress", { ...pending, revision }).then(result => {
    revision = result.revision;
    savedSignature = signature;
    retrySnapshot = null;
  }).finally(() => { saving = null; });
  return saving;
}

function scheduleSave(delay = 600) {
  if (!invitationCode || el("tree-activity").hidden || completed || finalizing || finalAttempt) return;
  clearTimeout(saveTimer);
  el("sync-status").textContent = "Guardando avance…";
  saveTimer = setTimeout(async () => {
    try {
      await flush();
      if (JSON.stringify(snapshot()) !== savedSignature) scheduleSave(0);
      else el("sync-status").textContent = "Avance visible en el panel del coach.";
    } catch (error) {
      if (!error.status || error.status >= 500) {
        scheduleSave(3000);
        el("sync-status").textContent = "Se perdió la conexión. Volveremos a intentar guardar.";
      } else {
        el("sync-status").textContent = error.message;
      }
    }
  }, delay);
}

function showCompleted() {
  completed = true;
  clearTimeout(saveTimer);
  el("participant-name").readOnly = true;
  el("session-focus").readOnly = true;
  el("insight").readOnly = true;
  el("step").readOnly = true;
  el("edit").hidden = true;
  el("finish-tree").hidden = true;
  el("sharing-notice").hidden = true;
  el("sync-status").textContent = practice ? "Exploración finalizada. Puedes descargar el PDF." :
    "Árbol finalizado. Disponible en los resultados del coach.";
  showReview(false);
}

async function enterTree() {
  const button = el("enter-tree");
  if (button.disabled) return;
  invitationCode = el("invite-code").value.replace(/[-\s]/g, "").toLowerCase();
  participantKey ||= browserKey();
  button.disabled = true;
  el("access-status").textContent = "Validando la invitación…";
  try {
    const data = await participantRequest("access", {});
    revision = data.revision;
    if (data.payload) Object.assign(session, data.payload);
    nextId = Math.max(0, ...Object.values(session.notes).flat().map(item => Number(item.id)));
    reviewing = data.stage === "closing";
    if (order.includes(data.stage)) session.active = data.stage;
    el("participant-name").value = data.name;
    el("session-focus").value = session.focus;
    el("tree-access").hidden = true;
    el("tree-activity").hidden = false;
    savedSignature = JSON.stringify(snapshot());
    history.replaceState(null, "", location.pathname + location.search + "#codigo=" + invitationCode);
    if (data.submittedAt) showCompleted();
    else if (reviewing) showReview(false);
    else {
      renderEditor();
      renderCards();
    }
    if (!completed) {
      el("sync-status").textContent = "Sesión conectada al panel del coach.";
      el("participant-name").focus({ preventScroll: true });
    }
  } catch (error) {
    invitationCode = "";
    el("access-status").textContent = error.status ? error.message : "No pudimos validar la invitación. Intenta nuevamente.";
  } finally {
    button.disabled = false;
  }
}
el("tree-access-form").addEventListener("submit", event => {
  event.preventDefault();
  if (explore) explore(order[0]);
  else enterTree();
});
const linkCode = new URLSearchParams(location.hash.slice(1)).get("codigo") ||
  new URLSearchParams(location.search).get("codigo");
if (linkCode) el("invite-code").value = linkCode.slice(0, 36);

el("finish-tree").addEventListener("click", async () => {
  if (completed || finalizing) return;
  const status = el("finish-status");
  if (practice) {
    explore("closing");
    return;
  }
  if (!el("participant-name").value.trim()) {
    status.textContent = "Escribe tu nombre antes de finalizar.";
    el("participant-name").focus();
    return;
  }
  finalizing = true;
  clearTimeout(saveTimer);
  el("finish-tree").disabled = true;
  el("edit").disabled = true;
  for (const id of ["participant-name", "session-focus", "insight", "step"]) el(id).readOnly = true;
  renderCards();
  status.textContent = "Finalizando el árbol…";
  try {
    if (saving) await saving;
    if (retrySnapshot) await flush();
    finalAttempt ||= { ...snapshot(), revision };
    const result = await participantRequest("submit", finalAttempt);
    revision = result.revision;
    finalAttempt = null;
    status.textContent = "El resultado ya está disponible en el panel del coach.";
    showCompleted();
    coachingShowConfirmToast({ title: 'Se envió con éxito', message: 'Tu Árbol de la Vida fue enviado correctamente al coach.', variant: 'sent' });
  } catch (error) {
    if (error.status && error.status < 500) finalAttempt = null;
    status.textContent = error.status ? error.message : "No pudimos confirmar el envío. Pulsa Finalizar para comprobarlo nuevamente.";
  } finally {
    finalizing = false;
    el("finish-tree").disabled = completed;
    el("edit").disabled = completed || Boolean(finalAttempt);
    if (!completed && !finalAttempt) {
      for (const id of ["participant-name", "session-focus", "insight", "step"]) el(id).readOnly = false;
      if (JSON.stringify(snapshot()) !== savedSignature) scheduleSave();
    }
    renderCards();
  }
});

function drawLinks() {
  const canvas = el("links");
  const map = el("map").getBoundingClientRect();
  const tree = el("tree-frame").getBoundingClientRect();
  if (!map.width || !tree.width || getComputedStyle(canvas).display === "none") return;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(map.width * ratio);
  canvas.height = Math.round(map.height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio,ratio);
  order.forEach(key => {
    const {card,button,side} = cards[key];
    const rect = button.getBoundingClientRect();
    const left = side === "left";
    const x = (left ? rect.right : rect.left) - map.left;
    const y = (rect.top + rect.height/2) - map.top;
    const [px,py] = parts[key].pin;
    const tx = tree.left-map.left + px*tree.width;
    const ty = tree.top-map.top + py*tree.height;
    const bend = x + (tx-x)*.52;
    const strong = card.classList.contains("linked") || card.classList.contains("active");
    ctx.strokeStyle = parts[key].tone;
    ctx.globalAlpha = strong ? .94 : .56;
    ctx.lineWidth = strong ? 1.6 : 1.05;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(bend,y,bend,ty,tx,ty);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.fillStyle = "#263c30";
    ctx.arc(tx,ty,strong ? 5.4 : 4,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    if (strong) {
      ctx.beginPath();
      ctx.fillStyle = parts[key].tone;
      ctx.arc(tx,ty,2.2,0,Math.PI*2);
      ctx.fill();
    }
  });
}

drawTree(el("tree"));
renderEditor();
renderCards();
const resize = new ResizeObserver(drawLinks);
resize.observe(el("map"));
Object.values(cards).forEach(({card})=>resize.observe(card));
async function openPractice() {
  el("tree-access-form").hidden = true;
  el("tree-access-help").hidden = true;
  el("access-title").textContent = "Explorar Árbol de la Vida";
  el("access-status").textContent = "Verificando el acceso al panel…";
  try {
    const response = await fetch("/api/coach-practice");
    if (response.status === 401) {
      location.replace("/coach?explorar=arbol");
      return;
    }
    if (!response.ok) throw new Error();
    practice = true;
    el("tree-access").hidden = true;
    el("tree-practice").hidden = false;
    el("sharing-notice").hidden = true;
    el("tree-activity").hidden = false;
    const activity = el("tree-activity");
    const access = el("tree-access");
    const content = document.createElement("div");
    access.before(content);
    content.append(access, activity);
    el("tree-access-form").hidden = false;
    el("tree-access-form").noValidate = true;
    el("tree-access-help").hidden = false;
    el("access-title").textContent = "Entra con tu código";
    el("access-status").textContent = "";
    explore = explorerStages(content, [["access", "Acceso"], ...order.map(key => [key, parts[key].label]),
      ["closing", "Cierre"]], stage => {
      access.hidden = stage !== "access";
      activity.hidden = stage === "access";
      if (stage === "closing") showReview(false);
      else if (stage !== "access") selectPart(stage,false);
    }, order[0]);
  } catch {
    el("access-status").textContent = "No pudimos abrir la exploración. Recarga la página para volver a intentarlo.";
  }
}

if (new URLSearchParams(location.search).get("explorar") === "1") openPractice();
else if (linkCode) enterTree();
