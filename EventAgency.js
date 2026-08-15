/**
 * АРХИТЕКТУРА СОБЫТИЯ — front-end interactions
 * Vanilla JS, modular structure, no global pollution.
 */
(() => {
  'use strict';

  /* ===================================================================
     UTIL
     =================================================================== */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isCoarsePointer = window.matchMedia('(pointer: coarse)');

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ===================================================================
     MODULE: Header scroll state + active nav link
     =================================================================== */
  const HeaderModule = (() => {
    const header = document.getElementById('site-header');
    const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        if (header) {
          header.classList.toggle('is-scrolled', window.scrollY > 12);
        }
        updateActiveSection();
        ticking = false;
      });
    }

    function updateActiveSection() {
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      let activeId = null;

      sections.forEach((section) => {
        if (!section) return;
        const top = section.offsetTop;
        const bottom = top + section.offsetHeight;
        if (scrollPos >= top && scrollPos < bottom) {
          activeId = section.id;
        }
      });

      navLinks.forEach((link) => {
        const matches = activeId && link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-active', Boolean(matches));
      });
    }

    function init() {
      if (!header) return;
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Mobile menu
     =================================================================== */
  const MobileMenuModule = (() => {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    let isOpen = false;

    function setOpen(open) {
      isOpen = open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('menu-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    }

    function init() {
      if (!toggle || !menu) return;

      toggle.addEventListener('click', () => setOpen(!isOpen));

      menu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
      });

      window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen) setOpen(false);
      });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Smooth scroll for in-page anchors
     =================================================================== */
  const SmoothScrollModule = (() => {
    function init() {
      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (event) => {
          const targetId = anchor.getAttribute('href');
          if (!targetId || targetId === '#') return;
          const target = document.querySelector(targetId);
          if (!target) return;

          event.preventDefault();
          const headerOffset = 84;
          const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;

          window.scrollTo({
            top,
            behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
          });

          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        });
      });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Scroll reveal via IntersectionObserver
     =================================================================== */
  const RevealModule = (() => {
    function init() {
      const targets = document.querySelectorAll('[data-reveal]');
      if (!targets.length) return;

      if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('is-visible'));
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry, index) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const delay = Math.min(index % 6, 5) * 90;
            window.setTimeout(() => el.classList.add('is-visible'), delay);
            observer.unobserve(el);
          });
        },
        { threshold: 0, rootMargin: '0px 0px -8% 0px' }
      );

      targets.forEach((el) => observer.observe(el));
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Animated counters (Раздел 06 — Масштаб)
     =================================================================== */
  const CounterModule = (() => {
    function animateCounter(el) {
      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || '';
      const duration = 1600;
      const start = performance.now();

      if (prefersReducedMotion.matches) {
        el.textContent = `${target}${suffix}`;
        return;
      }

      function frame(now) {
        const elapsed = now - start;
        const progress = clamp(elapsed / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        const value = Math.round(lerp(0, target, eased));
        el.textContent = `${value}${suffix}`;

        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          el.textContent = `${target}${suffix}`;
        }
      }

      requestAnimationFrame(frame);
    }

    function init() {
      const counters = document.querySelectorAll('[data-counter]');
      if (!counters.length) return;

      if (!('IntersectionObserver' in window)) {
        counters.forEach(animateCounter);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.6 }
      );

      counters.forEach((el) => observer.observe(el));
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: FAQ accordion
     =================================================================== */
  const AccordionModule = (() => {
    function closePanel(trigger, panel) {
      trigger.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
    }

    function openPanel(trigger, panel) {
      trigger.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
    }

    function init() {
      const items = document.querySelectorAll('.accordion-item');
      if (!items.length) return;

      items.forEach((item) => {
        const trigger = item.querySelector('.accordion-trigger');
        const panel = item.querySelector('.accordion-panel');
        if (!trigger || !panel) return;

        trigger.addEventListener('click', () => {
          const isExpanded = trigger.getAttribute('aria-expanded') === 'true';

          items.forEach((other) => {
            if (other === item) return;
            const otherTrigger = other.querySelector('.accordion-trigger');
            const otherPanel = other.querySelector('.accordion-panel');
            if (otherTrigger && otherPanel) closePanel(otherTrigger, otherPanel);
          });

          if (isExpanded) {
            closePanel(trigger, panel);
          } else {
            openPanel(trigger, panel);
          }
        });
      });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Magnetic buttons (desktop only)
     =================================================================== */
  const MagneticButtonModule = (() => {
    const MAX_OFFSET = 8;

    function bind(el) {
      function onMove(event) {
        const rect = el.getBoundingClientRect();
        const relX = event.clientX - rect.left - rect.width / 2;
        const relY = event.clientY - rect.top - rect.height / 2;
        const offsetX = clamp(relX * 0.3, -MAX_OFFSET, MAX_OFFSET);
        const offsetY = clamp(relY * 0.3, -MAX_OFFSET, MAX_OFFSET);
        el.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      }

      function onLeave() {
        el.style.transform = 'translate(0, 0)';
      }

      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
    }

    function init() {
      if (isCoarsePointer.matches || prefersReducedMotion.matches) return;
      document.querySelectorAll('[data-magnetic]').forEach(bind);
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Cursor spotlight glow (desktop only)
     =================================================================== */
  const CursorGlowModule = (() => {
    const glow = document.querySelector('.cursor-glow');
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    function loop() {
      currentX = lerp(currentX, targetX, 0.15);
      currentY = lerp(currentY, targetY, 0.15);
      glow.style.setProperty('--cursor-x', `${currentX}px`);
      glow.style.setProperty('--cursor-y', `${currentY}px`);
      rafId = requestAnimationFrame(loop);
    }

    function onMove(event) {
      targetX = event.clientX;
      targetY = event.clientY;
      glow.classList.add('is-active');
    }

    function onLeave() {
      glow.classList.remove('is-active');
    }

    function init() {
      if (!glow || isCoarsePointer.matches || prefersReducedMotion.matches) return;

      window.addEventListener('mousemove', onMove, { passive: true });
      document.addEventListener('mouseleave', onLeave);
      rafId = requestAnimationFrame(loop);

      window.addEventListener('beforeunload', () => {
        if (rafId) cancelAnimationFrame(rafId);
      });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Subtle parallax on hero decorative layers
     =================================================================== */
  const ParallaxModule = (() => {
    const layers = [
      { el: document.querySelector('.hero-layer--back'), range: 25 },
      { el: document.querySelector('.hero-layer--particles'), range: 12 },
    ].filter((layer) => layer.el);

    let ticking = false;

    function onScroll() {
      if (ticking || !layers.length) return;
      ticking = true;
      requestAnimationFrame(() => {
        const progress = clamp(window.scrollY / window.innerHeight, 0, 1);
        layers.forEach(({ el, range }) => {
          el.style.transform = `translate3d(0, ${progress * range}px, 0)`;
        });
        ticking = false;
      });
    }

    function init() {
      if (!layers.length || prefersReducedMotion.matches) return;
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Contact form validation + submission feedback
     =================================================================== */
  const ContactFormModule = (() => {
    const form = document.getElementById('contact-form');

    function validateField(field) {
      const wrapper = field.closest('.form-field');
      const errorEl = wrapper ? wrapper.querySelector('.form-error') : null;
      if (!wrapper) return true;

      let message = '';

      if (field.required && !field.value.trim()) {
        message = 'Заполните это поле';
      } else if (field.type === 'email' && field.value.trim()) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(field.value.trim())) {
          message = 'Проверьте формат email';
        }
      }

      wrapper.classList.toggle('has-error', Boolean(message));
      if (errorEl) errorEl.textContent = message;

      return !message;
    }

    function init() {
      if (!form) return;

      const requiredFields = form.querySelectorAll('input[required], select[required]');

      requiredFields.forEach((field) => {
        field.addEventListener('blur', () => validateField(field));
        field.addEventListener('input', () => {
          if (field.closest('.form-field')?.classList.contains('has-error')) {
            validateField(field);
          }
        });
      });

      form.addEventListener('submit', (event) => {
        event.preventDefault();

        let isValid = true;
        requiredFields.forEach((field) => {
          if (!validateField(field)) isValid = false;
        });

        if (!isValid) {
          const firstError = form.querySelector('.has-error input, .has-error select');
          if (firstError) firstError.focus();
          return;
        }

        const successEl = form.querySelector('.contact-form-success');
        const submitBtn = form.querySelector('.btn-submit');

        Array.from(form.elements).forEach((el) => {
          if ('disabled' in el) el.disabled = true;
        });

        if (submitBtn) submitBtn.textContent = 'Отправлено';
        if (successEl) successEl.hidden = false;

        // In production this would POST to a backend endpoint.
        form.reset();
      });
    }

    return { init };
  })();

  /* ===================================================================
     MODULE: Preloader
     =================================================================== */
  const PreloaderModule = (() => {
    const CIRCUMFERENCE = 339.3;
    const MIN_DURATION = 1400;

    function init() {
      const preloader = document.getElementById('preloader');
      if (!preloader) return;

      if (prefersReducedMotion.matches) {
        preloader.classList.add('is-done');
        return;
      }

      const ring = preloader.querySelector('.preloader-ring-progress');
      const fill = preloader.querySelector('[data-preloader-fill]');
      const count = preloader.querySelector('[data-preloader-count]');
      document.body.classList.add('preloading');

      const start = performance.now();
      let realProgress = 0;
      let pageLoaded = false;
      let raf = null;

      function setProgress(value) {
        const offset = CIRCUMFERENCE * (1 - value / 100);
        if (ring) ring.style.strokeDashoffset = String(offset);
        if (fill) fill.style.width = `${value}%`;
        if (count) count.textContent = String(Math.round(value)).padStart(2, '0');
      }

      function finish() {
        setProgress(100);
        document.body.classList.remove('preloading');
        window.setTimeout(() => preloader.classList.add('is-done'), 180);
      }

      function frame(now) {
        const elapsed = now - start;

        // Simulated progress creeps toward 90% while real resources load,
        // then completes only once the page has actually finished loading.
        const simCeiling = pageLoaded ? 100 : 90;
        const simTarget = Math.min(simCeiling, (elapsed / MIN_DURATION) * 100);
        realProgress = Math.max(realProgress, simTarget);
        setProgress(Math.min(realProgress, simCeiling));

        if (pageLoaded && realProgress >= 100) {
          finish();
          return;
        }

        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);

      // Force all images (including lazy-loaded ones below the fold) to
      // start loading immediately, and wait for every one of them plus the
      // window 'load' event before considering the page ready. Without this,
      // 'load' can fire while lazy images haven't even started fetching,
      // letting the preloader finish before the page is actually visible.
      const images = Array.from(document.querySelectorAll('img'));
      images.forEach((img) => {
        if (img.loading === 'lazy') {
          img.loading = 'eager';
        }
      });

      const imagePromises = images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      });

      const windowLoaded = document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => {
            window.addEventListener('load', resolve, { once: true });
          });

      Promise.all([windowLoaded, ...imagePromises]).then(() => {
        pageLoaded = true;
      });
    }

    return { init };
  })();

  /* ===================================================================
     BOOTSTRAP
     =================================================================== */
  function bootstrap() {
    PreloaderModule.init();
    HeaderModule.init();
    MobileMenuModule.init();
    SmoothScrollModule.init();
    RevealModule.init();
    CounterModule.init();
    AccordionModule.init();
    MagneticButtonModule.init();
    CursorGlowModule.init();
    ParallaxModule.init();
    ContactFormModule.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
