// Switches between the tabs in the left menu.
// The current tab is stored in the URL hash (for example index.html#theory).

const sections = ['aim', 'theory', 'pretest', 'procedure', 'simulation', 'posttest', 'references', 'feedback'];
const menuButton = document.getElementById('menu-button');
const sideMenu = document.getElementById('side-menu');

function showSection() {
  let current = location.hash.slice(1);
  if (!sections.includes(current)) {
    current = 'aim';
  }

  sections.forEach(function (id) {
    document.getElementById(id).hidden = (id !== current);
    document.querySelector('[data-tab="' + id + '"]').classList.toggle('active', id === current);
  });

  // close the menu on phones after choosing a tab
  sideMenu.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  window.scrollTo(0, 0);

  if (current === 'simulation') {
    drawSimulation();
  }
}

menuButton.addEventListener('click', function () {
  const isOpen = sideMenu.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', isOpen);
});

window.addEventListener('hashchange', showSection);

// Feedback form (nothing is sent anywhere, it only shows a message)
document.getElementById('fb-send').addEventListener('click', function () {
  document.getElementById('fb-thanks').textContent = 'Thank you for your feedback.';
  document.getElementById('fb-comments').value = '';
});

showSection();
