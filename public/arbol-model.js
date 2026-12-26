export const treeParts = {
  roots: { label:"Raíces", meaning:"Valores", prompt:"¿Qué valor quieres cuidar en esta etapa de tu vida?", placeholder:"Ej. Autonomía", tone:"#e7bd79", pin:[.42,.87] },
  trunk: { label:"Tronco", meaning:"Fortalezas", prompt:"¿Qué fortaleza tuya te ha ayudado en una situación parecida?", placeholder:"Ej. Me organizo cuando hay poco tiempo", tone:"#c9e2a8", pin:[.55,.72] },
  branches: { label:"Ramas", meaning:"Aspiraciones", prompt:"¿Qué te gustaría ver crecer en los próximos meses?", placeholder:"Ej. Retomar mis estudios", tone:"#ecd093", pin:[.72,.31] },
  leaves: { label:"Hojas", meaning:"Personas y aprendizajes", prompt:"¿Quién te ha marcado y qué aprendizaje te dejó?", placeholder:"Ej. Mi mentora me enseñó a pedir ayuda", tone:"#b7d9a3", pin:[.29,.24] },
  fruits: { label:"Frutos", meaning:"Logros", prompt:"¿Qué logro o decisión importante te recuerda de lo que eres capaz?", placeholder:"Ej. Terminé un curso mientras trabajaba", tone:"#f3b49e", pin:[.32,.45] },
  center: { label:"Centro", meaning:"Mi conexión", prompt:"¿Qué palabra te recuerda cómo quieres vivir esta etapa? Si quieres, incluye tu nombre.", placeholder:"Ej. Laura · Valentía", tone:"#f5d995", pin:[.52,.57] }
};
export const treeOrder = Object.keys(treeParts);
export const treeLimits = Object.freeze({ name: 100, focus: 170, note: 130, reflection: 500, perPart: 20 });

export function treeStrengthLinks({ notes, experience, goal }) {
  return {
    used: [...notes.fruits, ...notes.leaves].find(item => item.id === experience)?.text,
    next: notes.branches.find(item => item.id === goal)?.text,
  };
}

export function emptyTreePayload() {
  return {
    focus: '', insight: '', step: '', strength: '', experience: '', goal: '',
    notes: Object.fromEntries(treeOrder.map(key => [key, []])),
  };
}
