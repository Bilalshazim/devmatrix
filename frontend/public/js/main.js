// Login screen: toggle between login and signup forms
(function () {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const toSignup = document.getElementById('toggle-to-signup');
  const toLogin = document.getElementById('toggle-to-login');

  if (!loginForm || !signupForm) return;

  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const showSignup = btn.dataset.toggle === 'signup';
      loginForm.style.display = showSignup ? 'none' : 'block';
      signupForm.style.display = showSignup ? 'block' : 'none';
      toSignup.style.display = showSignup ? 'none' : 'block';
      toLogin.style.display = showSignup ? 'block' : 'none';
    });
  });
})();

// Client dashboard: order form service tabs
(function () {
  const tabs = document.getElementById('service-tabs');
  const hiddenInput = document.getElementById('service_type');
  if (!tabs || !hiddenInput) return;

  tabs.querySelectorAll('.service-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.querySelectorAll('.service-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      hiddenInput.value = tab.dataset.value;
    });
  });
})();

// Admin dashboard: live progress percentage label next to each slider
(function () {
  document.querySelectorAll('input[type="range"][name="progress_percentage"]').forEach((slider) => {
    slider.addEventListener('input', () => {
      const label = slider.nextElementSibling;
      if (label) label.textContent = slider.value + '%';
    });
  });
})();

// Site-wide backdrop: a faded, animated tech network (particles + connecting
// lines) in the brand's blue/amber/green accents. Pure canvas, no external
// image assets. Pauses for prefers-reduced-motion and when the tab is hidden.
(function () {
  const canvas = document.getElementById('tech-bg');
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['30, 115, 190', '255, 197, 110', '97, 206, 112'];
  const LINK_DISTANCE = 140;

  let width, height, particles, rafId, visible = true;

  function sizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function makeParticles() {
    const count = Math.min(70, Math.floor((width * height) / 18000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1 + Math.random() * 1.6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    }));
  }

  function step() {
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, 0.75)`;
      ctx.fill();
    }

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DISTANCE) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${a.color}, ${0.18 * (1 - dist / LINK_DISTANCE)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    if (!reduceMotion && visible) {
      rafId = requestAnimationFrame(step);
    }
  }

  function start() {
    sizeCanvas();
    makeParticles();
    if (rafId) cancelAnimationFrame(rafId);
    step();
  }

  window.addEventListener('resize', start);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible && !reduceMotion) start();
  });

  start();
})();
