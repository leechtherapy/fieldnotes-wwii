'use strict';
(() => {
  const { chapters, terms, connections } = window.STUDY_DATA;
  const $ = (id) => document.getElementById(id);
  const icons = {
    book: '<path d="M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
    flag: '<path d="M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
    maple: '<path d="m12 2 2.5 5 2-1-.5 5 3-2 1 3 2-1-2 6-6 1v4h-4v-4l-6-1-2-6 2 1 1-3 3 2-.5-5 2 1L12 2Z"/>',
    candle: '<path d="M9 11h6v10H9zM6 21h12M12 2c0 3-3 4-2 6 1 2 4 2 4-1 0-2-2-3-2-5Z"/>',
    atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    bulb: '<path d="M9 18h6m-5 3h4M8 14c-4-4-2-11 4-11s8 7 4 11l-1 2H9l-1-2Z"/>',
    quiz: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2h6v4H9zM9 11h6M9 15h4"/>'
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const chapterById = (id) => chapters.find((chapter) => chapter.id === id);
  const storageKey = 'fieldnotes-wwii-learned-v1';
  let learned = new Set();
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) learned = new Set(saved.filter((id) => terms.some((term) => term.id === id)));
  } catch { storageAvailable = false; }
  let selectedChapter = 'all';
  let currentView = 'study';
  let deck = [...terms];
  let cardIndex = 0;
  let flipped = false;
  let quiz = null;
  let toastTimer;

  function notify(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
  }

  function updateProgress() {
    $('progress-fraction').textContent = `${learned.size} / ${terms.length}`;
    $('progress-fill').style.width = `${learned.size / terms.length * 100}%`;
    $('reset-progress').hidden = learned.size === 0;
  }

  function persistProgress() {
    try { localStorage.setItem(storageKey, JSON.stringify([...learned])); }
    catch { storageAvailable = false; }
    updateProgress();
  }

  function toggleLearned(id) {
    const isLearned = learned.has(id);
    if (isLearned) learned.delete(id);
    else learned.add(id);
    persistProgress();
    renderTerms();
    renderFlashcard();
    notify(isLearned ? 'Added back to your review list.' : storageAvailable ? 'Term learned. One more connection made.' : 'Term learned for this visit. Browser storage is unavailable.');
  }

  function renderNavigation() {
    $('study-chapter').value = selectedChapter;
    $('chapter-nav').innerHTML = `<button data-chapter="all" class="${selectedChapter === 'all' ? 'active' : ''}" aria-pressed="${selectedChapter === 'all'}">${icon('book')}<span>All terms</span><span class="nav-count">38</span></button>` + chapters.map((chapter) => `<button data-chapter="${chapter.id}" class="${selectedChapter === chapter.id ? 'active' : ''}" aria-pressed="${selectedChapter === chapter.id}">${icon(chapter.icon)}<span>${escape(chapter.title)}</span><span class="nav-count">${terms.filter((term) => term.chapter === chapter.id).length}</span></button>`).join('');
    $('chapter-strip').innerHTML = chapters.map((chapter, index) => `<button class="chapter-tile ${selectedChapter === chapter.id ? 'active' : ''}" data-chapter="${chapter.id}" data-color="${chapter.color}" aria-pressed="${selectedChapter === chapter.id}"><span class="tile-top"><span class="tile-icon">${icon(chapter.icon)}</span><span class="tile-number">0${index + 1} ↗</span></span><span class="tile-title">${escape(chapter.title)}</span><span class="tile-caption">${terms.filter((term) => term.chapter === chapter.id).length} essential terms</span></button>`).join('');
  }

  function renderTerms() {
    const query = $('term-search').value.trim().toLocaleLowerCase();
    const reviewOnly = $('unlearned-only').checked;
    const visible = terms.filter((term) => (selectedChapter === 'all' || term.chapter === selectedChapter) && (!reviewOnly || !learned.has(term.id)) && `${term.term} ${term.date || ''} ${term.definition} ${term.clue}`.toLocaleLowerCase().includes(query));
    $('terms-grid').innerHTML = visible.map((term) => {
      const chapter = chapterById(term.chapter);
      const known = learned.has(term.id);
      return `<article class="term-card ${known ? 'learned' : ''}"><div class="card-top"><span class="card-number">${String(terms.indexOf(term) + 1).padStart(2, '0')}</span><span class="card-chapter">${escape(chapter.short)}</span><button class="learn-button" data-learn="${term.id}" aria-pressed="${known}" aria-label="${known ? 'Mark as still to learn' : 'Mark as learned'}: ${escape(term.term)}" title="${known ? 'Mark as still to learn' : 'Mark as learned'}">${icon('check')}</button></div><h3>${escape(term.term)}</h3>${term.date ? `<span class="term-date">${escape(term.date)}</span>` : ''}<p>${escape(term.definition)}</p><div class="memory-clue">${icon('bulb')}<span>${escape(term.clue)}</span></div></article>`;
    }).join('');
    $('term-count').textContent = `${visible.length} ${visible.length === 1 ? 'TERM' : 'TERMS'}`;
    $('empty-state').hidden = visible.length > 0;
    $('empty-message').textContent = reviewOnly && !query ? 'All terms in this selection are learned. Try another chapter or turn off “Still to learn.”' : 'Try a different search or chapter. Search checks definitions, dates, and memory clues, too.';
    const chapter = chapterById(selectedChapter);
    $('section-eyebrow').textContent = chapter ? `CHAPTER 0${chapters.indexOf(chapter) + 1} / THE STUDY GUIDE` : 'THE STUDY GUIDE';
    $('terms-heading').textContent = chapter ? chapter.title : 'A little context. A lasting connection.';
    $('section-description').textContent = chapter ? chapter.description : 'Short, quiz-ready definitions. No unnecessary detours.';
  }

  function selectChapter(id, scroll = true) {
    if (id !== 'all' && !chapterById(id)) return;
    selectedChapter = id;
    $('term-search').value = '';
    $('unlearned-only').checked = false;
    renderNavigation();
    renderTerms();
    if (currentView !== 'study') { location.hash = 'study'; changeView(); }
    if (scroll) $('terms').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function changeView() {
    const hash = location.hash.slice(1);
    const view = ['flashcards', 'quiz', 'connections'].includes(hash) ? hash : 'study';
    const changed = currentView !== view;
    currentView = view;
    document.querySelectorAll('.view').forEach((section) => { section.hidden = section.id !== `${view}-view`; });
    document.querySelectorAll('[data-view]').forEach((link) => {
      const active = link.dataset.view === view;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (view === 'flashcards') renderFlashcard();
    if (changed && hash !== 'terms') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      $('main-content').focus({ preventScroll: true });
    }
    if (hash === 'terms') $('terms').scrollIntoView({ block: 'start' });
    document.title = `${({ study: 'WWII Study Guide', flashcards: 'WWII Flashcards', quiz: 'WWII Practice Quiz', connections: 'WWII Memory Links' })[view]} — Fieldnotes`;
  }

  function shuffled(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [result[index], result[swap]] = [result[swap], result[index]];
    }
    return result;
  }

  function resetDeck() {
    deck = terms.filter((term) => $('flashcard-chapter').value === 'all' || term.chapter === $('flashcard-chapter').value);
    cardIndex = 0;
    flipped = false;
    renderFlashcard();
  }

  function renderFlashcard() {
    const term = deck[cardIndex];
    $('flashcard-category').textContent = chapterById(term.chapter).title;
    $('flashcard-position').textContent = `${cardIndex + 1} / ${deck.length}`;
    $('flashcard').classList.toggle('is-flipped', flipped);
    $('flashcard').setAttribute('aria-label', flipped ? `Definition of ${term.term}: ${term.definition} Click to show the term.` : `${term.term}. Click to reveal the definition.`);
    $('flashcard-label').textContent = flipped ? 'THE DEFINITION' : 'THE TERM';
    $('flashcard-content').innerHTML = flipped ? escape(term.definition) : `${escape(term.term)}${term.date ? `<span class="flashcard-date">${escape(term.date)}</span>` : ''}`;
    $('flashcard-hint').textContent = flipped ? `Memory clue: ${term.clue}` : 'Think it through. Click to reveal the definition.';
    $('know-card').innerHTML = learned.has(term.id) ? 'Learned · undo <span aria-hidden="true">✓</span>' : 'Mark as learned <span aria-hidden="true">✓</span>';
    $('know-card').setAttribute('aria-pressed', String(learned.has(term.id)));
    $('previous-card').disabled = cardIndex === 0;
    $('next-card').disabled = cardIndex === deck.length - 1;
    $('previous-card').style.opacity = cardIndex === 0 ? '.4' : '1';
    $('next-card').style.opacity = cardIndex === deck.length - 1 ? '.4' : '1';
  }

  function moveCard(direction) {
    const next = cardIndex + direction;
    if (next < 0 || next >= deck.length) return;
    cardIndex = next;
    flipped = false;
    renderFlashcard();
  }

  const quizEligible = terms.filter((term) => term.id !== 'war-atlantic');
  function updateQuizLength() {
    const pool = quizEligible.filter((term) => $('quiz-chapter').value === 'all' || term.chapter === $('quiz-chapter').value);
    $('quiz-length').textContent = Math.min(10, pool.length);
  }

  function showQuizSetup() {
    quiz = null;
    $('quiz-setup').hidden = false;
    $('quiz-active').hidden = true;
    $('quiz-results').hidden = true;
    updateQuizLength();
  }

  function startQuiz() {
    const chapter = $('quiz-chapter').value;
    const pool = quizEligible.filter((term) => chapter === 'all' || term.chapter === chapter);
    const questions = shuffled(pool).slice(0, 10).map((term) => {
      const distractors = shuffled(quizEligible.filter((other) => other.chapter === term.chapter && other.id !== term.id)).slice(0, 3);
      return { term, options: shuffled([term, ...distractors]), answer: null };
    });
    quiz = { questions, index: 0, correct: 0, answered: false };
    $('quiz-setup').hidden = true;
    $('quiz-results').hidden = true;
    $('quiz-active').hidden = false;
    renderQuestion();
    $('quiz-active').scrollIntoView({ block: 'start' });
  }

  function renderQuestion() {
    const question = quiz.questions[quiz.index];
    quiz.answered = false;
    $('quiz-position').textContent = `Question ${quiz.index + 1} of ${quiz.questions.length}`;
    $('quiz-score').textContent = `${quiz.correct} correct`;
    $('quiz-fill').style.width = `${quiz.index / quiz.questions.length * 100}%`;
    $('quiz-question').textContent = question.term.definition;
    $('quiz-options').innerHTML = question.options.map((option, index) => `<button class="quiz-option" data-answer="${option.id}"><span class="option-letter" aria-hidden="true">${'ABCD'[index]}</span><span>${escape(option.term)}${option.date ? ` <small>(${escape(option.date)})</small>` : ''}</span></button>`).join('');
    $('quiz-feedback').hidden = true;
    $('quiz-next').hidden = true;
  }

  function answerQuestion(answer) {
    if (!quiz || quiz.answered) return;
    const question = quiz.questions[quiz.index];
    if (!question.options.some((option) => option.id === answer)) return;
    question.answer = answer;
    quiz.answered = true;
    const correct = answer === question.term.id;
    if (correct) quiz.correct++;
    $('quiz-options').querySelectorAll('button').forEach((button) => {
      button.disabled = true;
      if (button.dataset.answer === question.term.id) button.classList.add('correct');
      else if (button.dataset.answer === answer) button.classList.add('incorrect');
    });
    $('quiz-score').textContent = `${quiz.correct} correct`;
    $('quiz-fill').style.width = `${(quiz.index + 1) / quiz.questions.length * 100}%`;
    $('quiz-feedback').classList.toggle('wrong', !correct);
    $('quiz-feedback').innerHTML = `<strong>${correct ? 'That’s right. A connection made.' : `Not quite. The answer is ${escape(question.term.term)}.`}</strong><p>${escape(question.term.clue)}</p>`;
    $('quiz-feedback').hidden = false;
    $('quiz-next').innerHTML = `${quiz.index === quiz.questions.length - 1 ? 'See your results' : 'Next question'} <span aria-hidden="true">→</span>`;
    $('quiz-next').hidden = false;
    $('quiz-next').focus({ preventScroll: true });
  }

  function finishQuiz() {
    const missed = quiz.questions.filter((question) => question.answer !== question.term.id);
    $('quiz-active').hidden = true;
    $('quiz-results').hidden = false;
    const perfect = missed.length === 0;
    $('quiz-results').innerHTML = `<span class="eyebrow">YOUR KNOWLEDGE CHECK / COMPLETE</span><div class="result-score">${quiz.correct}<span> / ${quiz.questions.length}</span></div><h2>${perfect ? 'A clearer picture. Nicely done.' : quiz.correct >= quiz.questions.length / 2 ? 'The connections are coming together.' : 'A good place to keep learning.'}</h2><p>${perfect ? 'You matched every definition correctly. Keep reviewing to make it stick.' : `${missed.length} ${missed.length === 1 ? 'term deserves' : 'terms deserve'} another look. Review them below, then give it another try.`}</p><div class="result-actions"><button id="retry-quiz" class="button primary">Try another quiz <span aria-hidden="true">↻</span></button><a class="button secondary" href="#flashcards">Review with flashcards <span aria-hidden="true">→</span></a></div>${missed.length ? `<div class="review-list"><h3>Your next connections</h3>${missed.map((question) => `<div class="review-item"><strong>${escape(question.term.term)}${question.term.date ? ` (${escape(question.term.date)})` : ''}</strong><span>You chose: ${escape(terms.find((term) => term.id === question.answer).term)}</span><p>${escape(question.term.definition)}</p></div>`).join('')}</div>` : ''}`;
    $('quiz-results').scrollIntoView({ block: 'start' });
    $('retry-quiz').focus({ preventScroll: true });
  }

  function renderConnections() {
    $('connections-grid').innerHTML = connections.map((connection, index) => `<article class="connection-card"><div class="connection-meta"><span>${escape(chapterById(connection.chapter).title)}</span><span>LINK 0${index + 1}</span></div><div class="connection-steps">${connection.steps.map((step, stepIndex) => `${stepIndex ? '<span class="step-arrow" aria-hidden="true">→</span>' : ''}<span>${escape(step)}</span>`).join('')}</div><p>${escape(connection.detail)}</p></article>`).join('');
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('.brand, [data-view]')) window.scrollTo({ top: 0, behavior: 'instant' });
    const chapterButton = event.target.closest('[data-chapter]');
    if (chapterButton) selectChapter(chapterButton.dataset.chapter);
    const learnButton = event.target.closest('[data-learn]');
    if (learnButton) {
      const id = learnButton.dataset.learn;
      toggleLearned(id);
      const replacement = document.querySelector(`[data-learn="${id}"]`);
      if (replacement) replacement.focus({ preventScroll: true });
      else $('unlearned-only').focus({ preventScroll: true });
    }
    const answer = event.target.closest('[data-answer]');
    if (answer) answerQuestion(answer.dataset.answer);
    if (event.target.closest('#retry-quiz')) showQuizSetup();
  });
  $('study-chapter').addEventListener('change', () => selectChapter($('study-chapter').value, false));
  $('term-search').addEventListener('input', renderTerms);
  $('unlearned-only').addEventListener('change', renderTerms);
  $('clear-filters').addEventListener('click', () => { selectChapter('all', false); $('term-search').focus(); });
  $('reset-progress').addEventListener('click', () => {
    if (!confirm('Reset your learned terms? Your study guide will stay unchanged.')) return;
    learned.clear();
    persistProgress();
    renderTerms();
    renderFlashcard();
    notify('A fresh start. Your progress has been reset.');
  });
  $('flashcard-chapter').addEventListener('change', resetDeck);
  $('shuffle-cards').addEventListener('click', () => { deck = shuffled(deck); cardIndex = 0; flipped = false; renderFlashcard(); notify('Cards shuffled. A fresh perspective.'); });
  $('flashcard').addEventListener('click', () => { flipped = !flipped; renderFlashcard(); });
  $('previous-card').addEventListener('click', () => moveCard(-1));
  $('next-card').addEventListener('click', () => moveCard(1));
  $('know-card').addEventListener('click', () => toggleLearned(deck[cardIndex].id));
  $('quiz-chapter').addEventListener('change', updateQuizLength);
  $('start-quiz').addEventListener('click', startQuiz);
  $('quit-quiz').addEventListener('click', showQuizSetup);
  $('quiz-next').addEventListener('click', () => { if (!quiz || !quiz.answered) return; if (quiz.index === quiz.questions.length - 1) finishQuiz(); else { quiz.index++; renderQuestion(); $('quiz-active').scrollIntoView({ block: 'start' }); } });
  $('study-holocaust').addEventListener('click', () => selectChapter('holocaust'));
  $('back-top').addEventListener('click', (event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('photo-credit').addEventListener('click', () => $('credit-dialog').showModal());
  $('close-credit').addEventListener('click', () => $('credit-dialog').close());
  $('credit-dialog').addEventListener('click', (event) => { if (event.target === $('credit-dialog')) { const box = $('credit-dialog').getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $('credit-dialog').close(); } });
  $('print-button').addEventListener('click', () => {
    const previous = { chapter: selectedChapter, query: $('term-search').value, review: $('unlearned-only').checked };
    selectedChapter = 'all';
    $('term-search').value = '';
    $('unlearned-only').checked = false;
    renderTerms();
    window.addEventListener('afterprint', () => { selectedChapter = previous.chapter; $('term-search').value = previous.query; $('unlearned-only').checked = previous.review; renderTerms(); }, { once: true });
    window.print();
  });
  document.addEventListener('keydown', (event) => {
    if ($('credit-dialog').open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input, select, textarea')) return;
    if (event.key === '/') {
      event.preventDefault();
      if (currentView !== 'study') { location.hash = 'study'; changeView(); }
      $('terms').scrollIntoView({ block: 'start' });
      $('term-search').focus({ preventScroll: true });
    }
    if (currentView === 'flashcards') {
      if (event.key === 'ArrowRight') { event.preventDefault(); moveCard(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); moveCard(-1); }
      if (event.code === 'Space' && !event.target.closest('button, a')) { event.preventDefault(); flipped = !flipped; renderFlashcard(); }
    }
  });
  window.addEventListener('hashchange', changeView);
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey) return;
    try { const saved = JSON.parse(event.newValue || '[]'); if (!Array.isArray(saved)) return; learned = new Set(saved.filter((id) => terms.some((term) => term.id === id))); updateProgress(); renderTerms(); renderFlashcard(); } catch { return; }
  });
  const options = '<option value="all">All chapters</option>' + chapters.map((chapter) => `<option value="${chapter.id}">${escape(chapter.title)}</option>`).join('');
  $('study-chapter').innerHTML = options;
  $('flashcard-chapter').innerHTML = options;
  $('quiz-chapter').innerHTML = options;
  $('quiz-icon').innerHTML = icon('quiz');
  renderNavigation();
  renderTerms();
  renderConnections();
  updateProgress();
  resetDeck();
  updateQuizLength();
  changeView();
})();
