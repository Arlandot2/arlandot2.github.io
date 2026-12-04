const menuButton = document.querySelector('.menu-button');
const navigation = document.querySelector('.site-nav');
const themeButton = document.querySelector('.theme-button');
const year = document.getElementById('year');
const scrollTopButton = document.querySelector('.scroll-top');
const navLinks = navigation ? Array.from(navigation.querySelectorAll('a[href^="#"]')) : [];
const isEnglish = document.documentElement.lang === 'en';
const menuLabels = isEnglish
  ? { open: 'Open menu', close: 'Close menu' }
  : { open: 'Ouvrir le menu', close: 'Fermer le menu' };

const contactForm = document.querySelector('.contact-form[data-recaptcha-site-key]');

if (contactForm) {
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const errorMessage = contactForm.querySelector('.contact-form-error');
  const recaptchaScript = document.querySelector('script[data-recaptcha-script]');

  function waitForRecaptcha() {
    return new Promise((resolve, reject) => {
      let timeoutId;

      function cleanup() {
        clearTimeout(timeoutId);
        recaptchaScript?.removeEventListener('load', handleLoad);
        recaptchaScript?.removeEventListener('error', handleError);
      }

      function handleError() {
        cleanup();
        reject(new Error('reCAPTCHA unavailable'));
      }

      function handleLoad() {
        if (!window.grecaptcha || typeof window.grecaptcha.ready !== 'function') {
          handleError();
          return;
        }
        window.grecaptcha.ready(() => {
          cleanup();
          resolve();
        });
      }

      timeoutId = setTimeout(handleError, 20000);

      if (window.grecaptcha && typeof window.grecaptcha.ready === 'function') {
        handleLoad();
      } else if (recaptchaScript) {
        recaptchaScript.addEventListener('load', handleLoad, { once: true });
        recaptchaScript.addEventListener('error', handleError, { once: true });
      } else {
        handleError();
      }
    });
  }

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity() || submitButton.disabled) return;

    errorMessage.hidden = true;
    submitButton.disabled = true;

    try {
      await waitForRecaptcha();
      const token = await window.grecaptcha.execute(contactForm.dataset.recaptchaSiteKey, { action: 'contact' });
      if (!token) throw new Error('Empty reCAPTCHA token');

      let tokenField = contactForm.querySelector('[name="g-recaptcha-response"]');
      if (!tokenField) {
        tokenField = document.createElement('input');
        tokenField.type = 'hidden';
        tokenField.name = 'g-recaptcha-response';
        contactForm.appendChild(tokenField);
      }
      tokenField.value = token;
      contactForm.submit();
    } catch {
      errorMessage.hidden = false;
      submitButton.disabled = false;
    }
  });
}

document.querySelectorAll('.language-switch a').forEach((link) => {
  const destination = new URL(link.getAttribute('href'), document.baseURI);

  if (window.location.protocol === 'file:') {
    link.href = new URL('index.html', destination).href;
  }

  if (!link.hasAttribute('data-language-link')) return;

  link.addEventListener('click', () => {
    const target = new URL(link.href);
    target.hash = window.location.hash;
    link.href = target.href;
  });
});

function closeMenu() {
  if (!menuButton || !navigation) return;

  navigation.classList.remove('is-open');
  document.body.classList.remove('nav-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', menuLabels.open);
}

if (menuButton && navigation) {
  menuButton.addEventListener('click', () => {
    const isOpen = navigation.classList.toggle('is-open');
    document.body.classList.toggle('nav-open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? menuLabels.close : menuLabels.open);
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  if (themeButton) {
    themeButton.setAttribute(
      'aria-label',
      theme === 'dark'
        ? (isEnglish ? 'Switch to light mode' : 'Activer le thème clair')
        : (isEnglish ? 'Switch to dark mode' : 'Activer le thème sombre')
    );
  }
}

let savedTheme;

try {
  savedTheme = localStorage.getItem('portfolio-theme');
} catch (_) {
  savedTheme = null;
}

applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

if (themeButton) {
  themeButton.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);

    try {
      localStorage.setItem('portfolio-theme', nextTheme);
    } catch (_) {
      // Le thème reste appliqué même si le stockage local est indisponible.
    }
  });
}

if (year) {
  year.textContent = String(new Date().getFullYear());
}

function updateScrollProgress() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;

  if (scrollTopButton) {
    scrollTopButton.style.setProperty('--scroll-progress', `${Math.min(progress, 100)}%`);
    scrollTopButton.classList.toggle('is-visible', window.scrollY > 320);
  }
}

function updateActiveNavigation() {
  if (!navLinks.length) return;

  let activeId = navLinks[0].getAttribute('href');

  navLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;

    const rect = target.getBoundingClientRect();
    if (rect.top <= 140) {
      activeId = link.getAttribute('href');
    }
  });

  navLinks.forEach((link) => {
    const isActive = link.getAttribute('href') === activeId;
    link.classList.toggle('is-active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function handleScrollState() {
  updateScrollProgress();
  updateActiveNavigation();
}

window.addEventListener('scroll', handleScrollState, { passive: true });
window.addEventListener('resize', handleScrollState);
handleScrollState();

const workCarousel = document.getElementById('work-carousel');
const workPrevious = document.querySelector('.work-prev');
const workNext = document.querySelector('.work-next');

if (workCarousel && workPrevious && workNext) {
  const cards = Array.from(workCarousel.querySelectorAll('.work-card'));

  function updateWorkCarousel() {
    workPrevious.disabled = workCarousel.scrollLeft <= 1;
    workNext.disabled = workCarousel.scrollLeft + workCarousel.clientWidth >= workCarousel.scrollWidth - 1;
  }

  function moveWorkCarousel(direction) {
    if (cards.length < 2) return;
    const cardStep = cards[1].offsetLeft - cards[0].offsetLeft;
    workCarousel.scrollBy({ left: cardStep * direction, behavior: 'smooth' });
  }

  workPrevious.addEventListener('click', () => moveWorkCarousel(-1));
  workNext.addEventListener('click', () => moveWorkCarousel(1));
  workCarousel.addEventListener('scroll', updateWorkCarousel, { passive: true });
  window.addEventListener('resize', updateWorkCarousel);
  updateWorkCarousel();
}
