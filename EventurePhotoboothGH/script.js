// Mobile Menu Toggle
const navMenu = document.querySelector('.nav-menu');
const menuToggle = document.querySelector('.menu-toggle');

function setMenu(open) {
  navMenu.classList.toggle('active', open);
  document.body.classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menuToggle.textContent = open ? '✕' : '≡';
}

menuToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
navMenu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
document.addEventListener('click', (e) => {
  if (navMenu.classList.contains('active') && !e.target.closest('.nav-menu') && !e.target.closest('.menu-toggle')) {
    setMenu(false);
  }
});
window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// Initialize GSAP Animations
gsap.registerPlugin(ScrollTrigger);

// ======================
// 1. 3D PHOTO CAROUSEL
// ======================
function init3DCarousel() {
  const carousel = document.querySelector('.carousel-3d');
  const photos = [
    'https://images.unsplash.com/photo-1529631488991-1b83a3a3b7c4?w=500',
    'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=500',
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500',
    'https://images.unsplash.com/photo-1511578314322-379afb476865?w=500',
    'https://images.unsplash.com/photo-1492681290082-e932832941e6?w=500'
  ];

  const items = photos.map((photo) => {
    const item = document.createElement('div');
    item.className = 'carousel-item';
    const img = document.createElement('div');
    img.className = 'carousel-img';
    img.style.backgroundImage = `url("${photo}")`;
    item.appendChild(img);

    // Interactive effects (mouse only; touch screens simply skip these)
    item.addEventListener('mouseenter', () => gsap.to(item, { scale: 1.2, zIndex: 100, duration: 0.3 }));
    item.addEventListener('mouseleave', () => gsap.to(item, { scale: 1, zIndex: 1, duration: 0.3 }));

    carousel.appendChild(item);
    return item;
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let radius = 400;
  let angle = 0;
  let inView = true;
  let rafId = null;

  // Ring size follows the screen: card size comes from CSS, radius from the box width
  function layout() {
    items.forEach((item, i) => {
      const a = (i / items.length) * Math.PI * 2 + angle;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      item.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${a}rad)`;
    });
  }

  function measure() {
    const cardW = items[0].offsetWidth || 250;
    radius = Math.min(400 * (cardW / 250), Math.max(cardW * 1.1, carousel.clientWidth * 0.3));
    layout();
  }

  function tick() {
    angle += 0.002;
    layout();
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (rafId === null && !reduceMotion && inView && !document.hidden) rafId = requestAnimationFrame(tick);
  }
  function stop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }

  measure();
  window.addEventListener('resize', measure);

  // Save battery: pause when scrolled away or when the tab is hidden
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? start() : stop();
    }).observe(carousel);
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  start();
}

// ======================
// 2. HOLOGRAPHIC GALLERY
// ======================
function initHolographicGallery() {
  const galleryItems = document.querySelectorAll('.gallery-item');
  
  galleryItems.forEach(item => {
    // Add holographic effect on hover
    item.addEventListener('mousemove', (e) => {
      const rect = item.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      // Calculate tilt angles
      const tiltX = (y - centerY) / 20;
      const tiltY = (centerX - x) / 20;
      
      // Apply 3D tilt
      gsap.to(item, {
        rotateX: tiltX,
        rotateY: tiltY,
        transformPerspective: 1000,
        duration: 0.5
      });
      
      // Dynamic holographic glow
      const glow = item.querySelector('.hologram-effect');
      const glowX = (x / rect.width) * 100;
      const glowY = (y / rect.height) * 100;
      glow.style.background = `radial-gradient(circle at ${glowX}% ${glowY}%, 
        rgba(141, 225, 252, 0.4), 
        rgba(177, 139, 255, 0.3), 
        transparent 70%)`;
    });
    
    // Reset on mouse leave
    item.addEventListener('mouseleave', () => {
      gsap.to(item, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.7
      });
      
      const glow = item.querySelector('.hologram-effect');
      glow.style.background = `linear-gradient(135deg, 
        rgba(141, 225, 252, 0.2), 
        rgba(177, 139, 255, 0.2))`;
    });
  });
}

// ======================
// 3. VOICE-ACTIVATED SEARCH
// ======================
function initVoiceSearch() {
  const voiceBtn = document.querySelector('.voice-search');
  const feedback = document.querySelector('.voice-feedback');
  
  // Check browser support
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    voiceBtn.style.display = 'none';
    return;
  }
  
  const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';
  
  voiceBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    
    if (voiceBtn.classList.contains('active')) {
      recognition.stop();
      voiceBtn.classList.remove('active');
      feedback.textContent = '';
      feedback.classList.remove('show');
    } else {
      try {
        recognition.start();
      } catch (err) {
        return; // already listening
      }
      voiceBtn.classList.add('active');
      feedback.textContent = 'Listening... Say "wedding", "corporate" or "party"';
      feedback.classList.add('show');
    }
  });
  
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase();
    feedback.textContent = `Showing: ${transcript}`;
    
    // Filter gallery
    const galleryItems = document.querySelectorAll('.gallery-item');
    galleryItems.forEach(item => {
      const category = item.dataset.category;
      const keywords = item.dataset.keywords.split(' ');
      
      if (transcript.includes('all') || keywords.some(keyword => transcript.includes(keyword))) {
        gsap.to(item, { 
          opacity: 1,
          scale: 1,
          display: 'block',
          duration: 0.5
        });
      } else {
        gsap.to(item, {
          opacity: 0,
          scale: 0.8,
          duration: 0.5,
          onComplete: () => {
            item.style.display = 'none';
          }
        });
      }
    });
    
    // Update active filter button
    document.querySelectorAll('.gallery-filter').forEach(btn => {
      btn.classList.toggle('active', 
        transcript.includes(btn.dataset.filter) || 
        transcript.includes('all')
      );
    });
    
    setTimeout(() => {
      feedback.classList.remove('show');
      voiceBtn.classList.remove('active');
    }, 3000);
  };
  
  recognition.onend = () => voiceBtn.classList.remove('active');

  recognition.onerror = (event) => {
    feedback.textContent = event.error === 'not-allowed'
      ? 'Microphone access is blocked.'
      : 'Voice search failed. Please try again.';
    voiceBtn.classList.remove('active');
    setTimeout(() => feedback.classList.remove('show'), 3000);
  };
}

// ======================
// EXISTING ANIMATIONS
// ======================
function initBaseAnimations() {
  // Hero Animation
  gsap.from(".hero-line-1", {
    opacity: 0,
    y: 30,
    duration: 1,
    delay: 0.3
  });
  
  gsap.from(".hero-line-2", {
    opacity: 0,
    y: 40,
    duration: 1,
    delay: 0.6
  });
  
  gsap.from(".hero-line-3", {
    opacity: 0,
    y: 30,
    duration: 1,
    delay: 0.9
  });
  
  gsap.from(".hero-subtext", {
    opacity: 0,
    y: 20,
    duration: 1,
    delay: 1.2
  });
  
  gsap.from(".hero-buttons", {
    opacity: 0,
    y: 20,
    duration: 1,
    delay: 1.5
  });
  
  // Section Animations
  gsap.utils.toArray("section").forEach((section) => {
    gsap.from(section, {
      opacity: 0,
      y: 50,
      duration: 1,
      scrollTrigger: {
        trigger: section,
        start: "top 80%",
        toggleActions: "play none none none",
      }
    });
  });
  
  // Experience Cards Animation
  gsap.from(".experience-card", {
    opacity: 0,
    y: 30,
    stagger: 0.2,
    duration: 0.8,
    scrollTrigger: {
      trigger: ".experience-showcase",
      start: "top 70%",
    }
  });
  
  // Gallery Items Animation
  gsap.from(".gallery-item", {
    opacity: 0,
    scale: 0.9,
    stagger: 0.1,
    duration: 0.6,
    scrollTrigger: {
      trigger: ".gallery-section",
      start: "top 70%",
    }
  });
  
  // Pricing Cards Animation
  gsap.from(".pricing-card", {
    opacity: 0,
    y: 30,
    stagger: 0.2,
    duration: 0.8,
    scrollTrigger: {
      trigger: ".pricing-section",
      start: "top 70%",
    }
  });
  
  // CTA Animation
  gsap.from(".cta-content", {
    opacity: 0,
    y: 30,
    duration: 1,
    scrollTrigger: {
      trigger: ".cta-section",
      start: "top 80%",
    }
  });
}

// ======================
// INITIALIZE EVERYTHING
// ======================
// Waits for extras.js (it fires this once the "Say cheese" loader finishes)
window.addEventListener('eventure:ready', () => {
  initBaseAnimations();
  init3DCarousel();
  initHolographicGallery();
  initVoiceSearch();
  
  // Manual gallery filtering
  document.querySelectorAll('.gallery-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      
      // Update active button
      document.querySelectorAll('.gallery-filter').forEach(b => 
        b.classList.remove('active')
      );
      btn.classList.add('active');
      
      // Filter items
      document.querySelectorAll('.gallery-item').forEach(item => {
        if (filter === 'all' || item.classList.contains(filter)) {
          gsap.to(item, {
            opacity: 1,
            scale: 1,
            display: 'block',
            duration: 0.5
          });
        } else {
          gsap.to(item, {
            opacity: 0,
            scale: 0.8,
            duration: 0.5,
            onComplete: () => {
              item.style.display = 'none';
            }
          });
        }
      });
    });
  });
});