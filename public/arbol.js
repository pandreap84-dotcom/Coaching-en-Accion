import { virtues } from './strengths.js';
import { treeParts as parts, treeOrder as order, treeLimits } from './arbol-model.js';
import { drawTree } from './arbol-ilustracion.js';
import { downloadTreePdf } from './arbol-pdf.js';

const el = id => document.getElementById(id);
const newSession = () => ({
  focus:"", notes:Object.fromEntries(order.map(key=>[key,[]])),
  drafts:Object.fromEntries(order.map(key=>[key,""])), active:"roots",
  insight:"", step:"", strength:"", experience:"", goal:"", editId:"", sent:false
});
let nextId = 0;
const note = text => ({id:String(++nextId),text});
const ownSession = newSession();
function sample() {
  const demo = newSession();
  demo.focus = "Quiero retomar mis estudios y entender cómo hacerlo con mi horario actual.";
  demo.notes.roots = [note("Autonomía"),note("Equilibrio")];
  demo.notes.trunk = [note("Organizo mi tiempo cuando tengo varias responsabilidades")];
  demo.notes.branches = [note("Retomar mis estudios")];
  demo.notes.leaves = [note("Mi mentora me enseñó a pedir ayuda")];
  demo.notes.fruits = [note("Terminé un curso mientras trabajaba")];
  demo.notes.center = [note("Laura · Confianza")];
  demo.strength = "Perseverancia";
  demo.experience = demo.notes.fruits[0].id;
  demo.goal = demo.notes.branches[0].id;
  demo.insight = "Ya he sostenido el estudio mientras trabajo. Puedo volver a reservar los sábados.";
  demo.step = "El sábado voy a comparar dos programas y anotar cuántas horas requiere cada uno.";
  return demo;
}
let session = ownSession;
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
  button.addEventListener("click",()=>selectPart(key,true));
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
  if (!reviewing && key !== session.active && !commitPhrase()) return;
  reviewing = false;
  session.active = key;
  el("note-status").textContent = "";
  el("closing").hidden = true;
  el("editor").hidden = false;
  renderEditor();
  renderCards();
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
function showReview() {
  if (!commitPhrase()) return;
  reviewing = true;
  el("editor").hidden = true;
  el("closing").hidden = false;
  el("insight").value = session.insight;
  el("step").value = session.step;
  renderCards();
  updateClosing();
  el("share-tree").hidden = session !== ownSession;
  el("map").setAttribute("tabindex","-1");
  el("map").focus({preventScroll:true});
  window.scrollTo(0,0);
}

el("form").addEventListener("submit",event=>{
  event.preventDefault();
  if (commitPhrase()) {
    renderEditor();
    renderCards();
  }
  el("phrase").focus();
});
el("session-focus").addEventListener("input",event=>{session.focus=event.target.value});
el("phrase").addEventListener("input",event=>{session.drafts[session.active]=event.target.value});
el("insight").addEventListener("input",event=>{session.insight=event.target.value});
el("step").addEventListener("input",event=>{session.step=event.target.value});
strengthSelect.addEventListener("change",event=>{
  session.strength=event.target.value;
  if (!session.strength) {
    session.experience="";
    session.goal="";
  }
  renderEditor();
  renderCards();
});
el("experience").addEventListener("change",event=>{session.experience=event.target.value;renderCards()});
el("goal").addEventListener("change",event=>{session.goal=event.target.value;renderCards()});
el("cancel-note").addEventListener("click",()=> {
  session.editId = "";
  session.drafts[session.active] = "";
  el("note-status").textContent = "";
  renderEditor();
  el("phrase").focus();
});
el("previous").addEventListener("click",()=>selectPart(order[order.indexOf(session.active)-1],true));
el("next").addEventListener("click",()=>selectPart(order[order.indexOf(session.active)+1],true));
el("review").addEventListener("click",showReview);
el("edit").addEventListener("click",()=>selectPart(session.active,true));
function resultPayload() {
  const { focus, insight, step, notes, strength, experience, goal } = session;
  return structuredClone({ focus, insight, step, notes, strength, experience, goal });
}
el("print").addEventListener("click",async ()=> {
  el("print").disabled = true;
  el("pdf-status").textContent = "Preparando el PDF…";
  try {
    await downloadTreePdf(resultPayload(), {
      name: session === ownSession ? el("participant-name").value.trim() : "Laura",
      treeCanvas: el("tree")
    });
    el("pdf-status").textContent = "PDF preparado.";
  } catch {
    el("pdf-status").textContent = "No pudimos preparar el PDF. Intenta nuevamente.";
  } finally {
    el("print").disabled = false;
  }
});
const invitation = new URLSearchParams(location.hash.slice(1)).get("codigo");
if (invitation) el("invite-code").value = invitation;
el("send-tree").addEventListener("submit",async event=> {
  event.preventDefault();
  if (session !== ownSession || ownSession.sent) return;
  const button = el("send-result");
  const status = el("send-status");
  button.disabled = true;
  status.textContent = "Enviando al coach…";
  try {
    const response = await fetch("/api/life-tree-submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: el("invite-code").value, name: el("participant-name").value, payload: resultPayload() })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No pudimos enviar tu árbol.");
    ownSession.sent = true;
    status.textContent = "Tu Árbol de la Vida ya está en el panel del coach.";
  } catch (error) {
    status.textContent = error instanceof TypeError ? "No pudimos conectar. Intenta enviar el árbol nuevamente." : error.message;
  } finally {
    button.disabled = ownSession.sent;
  }
});
el("example").addEventListener("click",()=>{
  session = session === ownSession ? sample() : ownSession;
  const isSample = session !== ownSession;
  el("example-banner").hidden = !isSample;
  el("example").textContent = isSample ? "Volver a mi árbol" : "Ver un ejemplo";
  el("session-focus").value = session.focus;
  if (isSample) showReview();
  else {
    reviewing = true;
    selectPart(session.active,false);
    window.scrollTo(0,0);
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
