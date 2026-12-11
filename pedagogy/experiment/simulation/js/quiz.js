// Questions for the pretest and posttest.
// "answer" is the index of the correct option.

const pretestQuestions = [
  {
    text: 'The approximate value of the fine structure constant α is',
    options: ['1/37', '1/137', '1/237', '1/1370'],
    answer: 1,
    explanation: 'α ≈ 1/137.036.'
  },
  {
    text: 'Fine structure in hydrogen arises mainly from',
    options: [
      'Relativistic motion and spin–orbit coupling',
      'Nuclear spin only',
      'An external magnetic field',
      'Collisions between atoms'
    ],
    answer: 0,
    explanation: 'These effects make the energy depend on j as well as n.'
  },
  {
    text: 'The Hα line has a wavelength of about',
    options: ['434 nm', '486 nm', '656 nm', '1875 nm'],
    answer: 2,
    explanation: 'Hα is the n = 3 → 2 transition at 656.28 nm.'
  },
  {
    text: 'The fine structure splitting is proportional to',
    options: ['α', 'α²', '1/α', 'α³'],
    answer: 1,
    explanation: 'ΔE ∝ α² Ry.'
  },
  {
    text: 'Which instrument can resolve a splitting of about 16 pm?',
    options: ['A prism', 'A simple lens', 'A Fabry–Pérot etalon', 'A colour filter'],
    answer: 2,
    explanation: 'The etalon turns tiny wavelength differences into measurable ring shifts.'
  }
];

const posttestQuestions = [
  {
    text: 'For n = 2 the splitting between j = 3/2 and j = 1/2 is',
    options: ['α² Ry / 16', 'α Ry / 4', 'α² Ry', 'Ry / n²'],
    answer: 0,
    explanation: 'ΔE = α² Ry / n⁴, and n = 2.'
  },
  {
    text: 'Cooling the discharge gas mainly reduces',
    options: ['Doppler broadening', 'The Rydberg constant', 'The etalon gap', 'The speed of light'],
    answer: 0,
    explanation: 'The Doppler width scales as √T.'
  },
  {
    text: 'Increasing the etalon gap d makes the free spectral range',
    options: ['larger', 'smaller', 'unchanged', 'infinite'],
    answer: 1,
    explanation: 'FSR = λ² / 2d.'
  },
  {
    text: 'Without the Hα filter the rings are smeared because',
    options: ['the lens is dirty', 'other Balmer lines overlap', 'the etalon heats up', 'α changes'],
    answer: 1,
    explanation: 'Hβ and Hγ produce their own ring systems.'
  },
  {
    text: 'If ΔE = 4.5 × 10⁻⁵ eV, then α = 4√(ΔE/Ry) is about',
    options: ['1/37', '1/137', '1/537', '1/1037'],
    answer: 1,
    explanation: '4√(4.5 × 10⁻⁵ / 13.6) ≈ 7.3 × 10⁻³ ≈ 1/137.'
  }
];

// Builds a quiz inside the element with the given id.
function buildQuiz(containerId, questions) {
  const container = document.getElementById(containerId);
  let html = '';

  questions.forEach(function (q, i) {
    html += '<div class="question">';
    html += '<p><b>Q' + (i + 1) + '.</b> ' + q.text + '</p>';
    q.options.forEach(function (option, j) {
      html += '<label><input type="radio" name="' + containerId + i + '" value="' + j + '"> ' + option + '</label>';
    });
    html += '<div class="feedback" id="' + containerId + '-fb' + i + '"></div>';
    html += '</div>';
  });

  html += '<button class="btn" id="' + containerId + '-submit">Submit</button>';
  html += '<span class="score" id="' + containerId + '-score"></span>';
  container.innerHTML = html;

  document.getElementById(containerId + '-submit').addEventListener('click', function () {
    let score = 0;

    questions.forEach(function (q, i) {
      const chosen = container.querySelector('input[name="' + containerId + i + '"]:checked');
      const feedback = document.getElementById(containerId + '-fb' + i);
      const isCorrect = chosen !== null && Number(chosen.value) === q.answer;

      if (isCorrect) score++;
      feedback.className = 'feedback ' + (isCorrect ? 'correct' : 'wrong');
      feedback.textContent = (isCorrect ? 'Correct. ' : 'Not quite. ') + q.explanation;
    });

    document.getElementById(containerId + '-score').textContent = 'Score: ' + score + ' / ' + questions.length;
  });
}

buildQuiz('pretest-quiz', pretestQuestions);
buildQuiz('posttest-quiz', posttestQuestions);
