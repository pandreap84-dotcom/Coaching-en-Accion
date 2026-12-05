export const virtues = [
  ['Sabiduría y conocimiento', ['Creatividad', 'Curiosidad', 'Juicio o pensamiento crítico', 'Amor por el aprendizaje', 'Perspectiva']],
  ['Coraje', ['Valentía', 'Perseverancia', 'Honestidad', 'Entusiasmo']],
  ['Humanidad', ['Amor', 'Bondad', 'Inteligencia social']],
  ['Justicia', ['Trabajo en equipo', 'Equidad', 'Liderazgo']],
  ['Templanza', ['Perdón', 'Humildad', 'Prudencia', 'Autorregulación']],
  ['Trascendencia', ['Apreciación de la belleza y la excelencia', 'Gratitud', 'Esperanza', 'Espiritualidad', 'Sentido del humor']],
];
export const strengths = virtues.flatMap(([, items]) => items);
export const strengthCount = 5;

export function strengthChoices(selected = []) {
  return '<fieldset class="virtue spaced"><legend>Tus cinco fortalezas de carácter</legend>' +
    '<p>Marca las cinco que más te representan.</p><p class="score-state" data-strength-progress role="status"></p>' +
    '<div class="reto-fields">' + strengths.map((name, index) =>
      '<label class="choice"><input type="checkbox" name="strength" value="' + index + '"' +
      (selected.includes(index) ? ' checked' : '') + '> ' + name + '</label>').join('') + '</div></fieldset>';
}

export function updateStrengthChoices(form) {
  const progress = form?.querySelector('[data-strength-progress]');
  if (!progress) return;
  const choices = [...form.querySelectorAll('[name="strength"]')];
  const count = choices.filter(input => input.checked).length;
  progress.textContent = count + ' de ' + strengthCount + ' seleccionadas';
  choices.forEach(input => { input.disabled = !input.checked && count >= strengthCount; });
}
