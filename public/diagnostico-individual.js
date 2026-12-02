const questions = [
  '¿Soy un apoyo para mis compañeros?',
  '¿Coopero con mis compañeros?',
  '¿Tengo confianza en mi equipo de trabajo?',
  '¿Me adapto con facilidad?',
  '¿Soy paciente con mis compañeros?',
  '¿Cultivo la amistad con mis compañeros?',
  '¿Estoy comprometido con mi trabajo y con mis compañeros?',
  '¿Actúo con coraje?',
  '¿Mantengo un humor sano en mi trabajo?',
  '¿Me entusiasma lo que hago?',
  '¿Me llevo bien con mis compañeros y manejo las diferencias cuando surgen?',
  '¿Actúo con generosidad?',
  '¿Soy tolerante frente a las situaciones que surgen?',
  '¿Siento felicidad y satisfacción en lo que hago?',
];

const frequencies = ['Siempre', 'En ocasiones', 'Rara vez', 'Nunca'];

const reflections = [
  '¿Qué descubrí sobre mí?',
  '¿Qué cambio haría la diferencia?',
  '¿Qué oportunidad de mejora veo?',
  '¿Qué acción concreta quiero tomar?',
];

export function setupDiagnosis(root) {
  const questionnaire = root.querySelector('#diagnosis-questionnaire');
  const result = root.querySelector('#diagnosis-result');
  const form = root.querySelector('#diagnosis-form');
  const answers = root.querySelector('#diagnosis-answers');

  root.querySelector('#diagnosis-questions').innerHTML = questions.map((question, index) =>
    '<fieldset class="virtue diagnosis-question"><legend>' + question + '</legend>' +
    '<div class="diagnosis-frequencies">' + frequencies.map((frequency, choice) =>
      '<label class="choice"><input type="radio" name="question-' + index + '" value="' + choice +
      '" required> ' + frequency + '</label>').join('') + '</div></fieldset>').join('');

  root.querySelector('#diagnosis-reflection').innerHTML = reflections.map(question =>
    '<label class="field">' + question + '<textarea rows="2" maxlength="2000" autocomplete="off"></textarea></label>').join('');

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const responses = new FormData(form);
    answers.innerHTML = questions.map((question, index) =>
      '<tr><th scope="row">' + question + '</th><td>' +
      frequencies[Number(responses.get('question-' + index))] + '</td></tr>').join('');
    questionnaire.hidden = true;
    result.hidden = false;
    result.querySelector('h2').focus();
  });

  root.querySelector('#diagnosis-edit').addEventListener('click', () => {
    result.hidden = true;
    questionnaire.hidden = false;
    questionnaire.querySelector('h2').focus();
  });

  form.querySelector('button[type="submit"]').disabled = false;
}
