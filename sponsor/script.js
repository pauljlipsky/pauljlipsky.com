(() => {
  const html = document.documentElement;
  const header = document.getElementById('site-header');
  const themeSwitch = document.getElementById('theme-switch');
  const themeColorMeta = document.getElementById('theme-color-meta');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  // 1. Scroll-aware header separation
  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // 2. Theme toggle (Slate Dark default, Light mode supported across Safari/iOS/desktop)
  const applyTheme = (theme) => {
    const isDark = theme === 'dark';
    html.setAttribute('data-theme', theme);
    html.classList.toggle('dark', isDark);
    html.classList.toggle('light', !isDark);
    if (document.body) {
      document.body.classList.toggle('dark', isDark);
      document.body.classList.toggle('light', !isDark);
    }
    html.style.colorScheme = theme;

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#121212' : '#FFFFFF');
    }

    if (themeSwitch) {
      themeSwitch.setAttribute('aria-pressed', String(isDark));
      themeSwitch.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }

    // Force synchronous style flush so WebKit/Safari repaints custom properties immediately
    void html.offsetHeight;
  };

  let initialTheme = 'dark';
  try {
    const savedTheme = localStorage.getItem('pjl-sponsor-theme-v3');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      initialTheme = savedTheme;
    }
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
  applyTheme(initialTheme);

  if (themeSwitch) {
    themeSwitch.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('pjl-sponsor-theme-v3', next);
      } catch (e) {
        // Ignore storage write errors
      }
    });
  }

  // 3. Mobile navigation drawer
  if (menuToggle && mobileDrawer) {
    const closeMenu = () => {
      mobileDrawer.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
    };

    menuToggle.addEventListener('click', () => {
      const opening = mobileDrawer.hidden;
      mobileDrawer.hidden = !opening;
      menuToggle.setAttribute('aria-expanded', String(opening));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 720 && !mobileDrawer.hidden) {
        closeMenu();
      }
    });
  }

  // 4. Interactive 4-step workflow tablist + SVG scene sync
  const tabs = Array.from(document.querySelectorAll('[role="tab"][data-step]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"][data-panel]'));
  const scenes = Array.from(document.querySelectorAll('.diagram-scene[data-scene]'));

  const activateStep = (index, focusTab = false) => {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) {
        tab.focus();
      }
    });

    panels.forEach((panel, i) => {
      const active = i === index;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });

    scenes.forEach((scene, i) => {
      scene.classList.toggle('is-active', i === index);
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateStep(index));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        activateStep((index + 1) % tabs.length, true);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        activateStep((index - 1 + tabs.length) % tabs.length, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        activateStep(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        activateStep(tabs.length - 1, true);
      }
    });
  });

  // 5. Copy email utility
  const copyBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');

  if (copyBtn) {
    let resetTimer = null;

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email') || 'paul@pauljlipsky.com';
      let copied = false;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch (e) {
          copied = false;
        }
      }

      if (!copied) {
        const helper = document.createElement('textarea');
        helper.value = email;
        helper.setAttribute('readonly', '');
        helper.style.position = 'absolute';
        helper.style.left = '-9999px';
        document.body.appendChild(helper);
        helper.select();
        try {
          copied = document.execCommand('copy');
        } catch (e) {
          copied = false;
        }
        document.body.removeChild(helper);
      }

      if (copied) {
        copyBtn.textContent = 'Copied';
        if (copyStatus) {
          copyStatus.textContent = 'Email address copied to clipboard.';
        }
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.textContent = 'Copy email';
          if (copyStatus) {
            copyStatus.textContent = '';
          }
        }, 2200);
      }
    });
  }

  // 6. On-page Video Lightbox Modal (never sends visitors off the page)
  const videoModal = document.getElementById('video-modal');
  const videoIframe = document.getElementById('video-modal-iframe');
  const videoModalTitle = document.getElementById('video-modal-title');
  const videoModalMeta = document.getElementById('video-modal-meta');
  const videoModalClose = document.getElementById('video-modal-close');
  const videoTriggers = Array.from(document.querySelectorAll('.video-trigger[data-video-id]'));

  if (videoModal && videoIframe) {
    let lastTrigger = null;

    const openVideoModal = (trigger) => {
      const videoId = trigger.getAttribute('data-video-id');
      if (!videoId) return;
      const title = trigger.getAttribute('data-video-title') || 'Example Integration';
      const meta = trigger.getAttribute('data-video-meta') || '';

      lastTrigger = trigger;
      if (videoModalTitle) videoModalTitle.textContent = title;
      if (videoModalMeta) videoModalMeta.textContent = meta;
      videoIframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1`;

      videoModal.hidden = false;
      document.body.classList.add('modal-open');
      if (videoModalClose) videoModalClose.focus();
    };

    const closeVideoModal = () => {
      if (videoModal.hidden) return;
      videoModal.hidden = true;
      document.body.classList.remove('modal-open');
      videoIframe.src = '';
      if (lastTrigger) {
        lastTrigger.focus();
        lastTrigger = null;
      }
    };

    videoTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => openVideoModal(trigger));
    });

    if (videoModalClose) {
      videoModalClose.addEventListener('click', closeVideoModal);
    }

    videoModal.addEventListener('click', (event) => {
      if (event.target && event.target.getAttribute('data-close-modal') === 'true') {
        closeVideoModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !videoModal.hidden) {
        closeVideoModal();
      }
    });
  }
})();
