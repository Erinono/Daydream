(() => {
  const moods = ['Shocked', 'Disgusted'];
  const cssLink = document.createElement('link');
  cssLink.rel = 'stylesheet';
  cssLink.href = 'requested-features.css';
  document.head.append(cssLink);

  function normalizeExistingMoods() {
    const mood = document.querySelector('#dream-mood');
    if (!mood) return;
    moods.forEach((name) => {
      if (![...mood.options].some((option) => option.value === name)) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        mood.append(option);
      }
    });
  }

  normalizeExistingMoods();
})();
