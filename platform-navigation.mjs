(() => {
    const navigation = document.getElementById('platformNav');
    const toggle = document.getElementById('platformToggle');
    function setExpanded(expanded) {
        navigation.classList.toggle('expanded', expanded);
        toggle.setAttribute('aria-expanded', String(expanded));
        const name = expanded ? 'Skupi traku' : 'Proširi traku';
        toggle.setAttribute('aria-label', name);
        toggle.title = name;
        toggle.querySelector('span').textContent = name;
    }
    setExpanded(false);
    toggle.addEventListener('click', () => setExpanded(toggle.getAttribute('aria-expanded') !== 'true'));
    navigation.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            setExpanded(false);
            toggle.focus();
        }
    });
    const clock = document.getElementById('platformClock');
    const format = new Intl.DateTimeFormat('sr-Latn-RS', { timeStyle: 'medium', timeZone: 'Europe/Belgrade' });
    function updateClock() {
        const now = new Date();
        clock.dateTime = now.toISOString();
        clock.textContent = format.format(now);
    }
    updateClock();
    setInterval(updateClock, 1000);
    document.getElementById('platformRefresh').addEventListener('click', () => location.reload());
})();
