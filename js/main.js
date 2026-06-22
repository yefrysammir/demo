// ============================================
// APP INDEX - Home + Overlay
// ============================================
class App {
  constructor() {
    this.bannerVisual = document.getElementById('global-banner-visual');
    this.bannerContent = document.getElementById('global-banner-content');
    this.bannerBg = document.getElementById('global-banner-bg');
    this.sliderTrack = document.getElementById('global-slider-track');
    this.sliderDots = document.querySelectorAll('.global-slider-dot');
    this.pageOverlay = document.getElementById('global-page-overlay');
    this.pageTitle = document.getElementById('global-page-title');
    this.pageContent = document.getElementById('global-page-content');
    this.pageLoader = document.getElementById('global-page-loader');
    this.pageBackBtn = document.getElementById('global-page-back-btn');

    this.bannerHeight = 0;
    this.slideInterval = null;
    this.isTouching = false;
    this.direction = 1;
    this.currentSlide = 0; // SIEMPRE empieza en 0, NO guarda posición
    this.currentScript = null;

    this.slidesData = [
      { tab: 'channels', title: 'Canales', badge: 'En Vivo', subtitle: 'Accede a todos los canales en vivo', btn: 'Ver Canales', icon: 'live_tv', hasLive: true },
      { tab: 'movies', title: 'Películas', badge: 'Estrenos', subtitle: 'Lo mejor del cine exclusivo', btn: 'Ver Películas', icon: 'movie', hasLive: false },
      { tab: 'donate', title: 'Donar', badge: 'Apoya', subtitle: 'Tu ayuda nos impulsa a seguir', btn: 'Donar Ahora', icon: 'favorite', hasLive: false }
    ];

    this.init();
  }

  init() {
    this.calcBannerHeight();
    this.buildSlider();
    this.setupScrollEffect();
    this.setupSlider();
    this.setupPageNavigation();
    this.registerSW();
    window.addEventListener('resize', () => this.calcBannerHeight());
  }

  calcBannerHeight() {
    this.bannerHeight = Math.max(this.bannerVisual.offsetHeight, 280);
  }

  buildSlider() {
    const track = this.sliderTrack;
    track.innerHTML = this.slidesData.map((slide, idx) => this.createSlideHTML(slide, idx)).join('');
    const slides = track.querySelectorAll('.global-slide');
    slides[0].scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    this.updateActiveState();
    this.updateDots();
  }

  createSlideHTML(slide, idx) {
    const liveDot = slide.hasLive 
      ? '<span class="live-dot"></span>' 
      : '<span class="material-symbols-outlined" style="font-size:0.9rem;">' + slide.icon + '</span>';
    return `
      <div class="global-slide ${idx === 0 ? 'active' : 'inactive'}" data-slide="${idx}" data-tab="${slide.tab}">
        <div class="global-slide-inner">
          <div class="global-slide-badge">${liveDot}${slide.badge}</div>
          <h3 class="global-slide-title">${slide.title}</h3>
          <p class="global-slide-subtitle">${slide.subtitle}</p>
          <button class="global-slide-btn" data-tab="${slide.tab}">${slide.btn}</button>
        </div>
      </div>
    `;
  }

  setupScrollEffect() {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          const maxScroll = this.bannerHeight;
          if (scrollY <= maxScroll) {
            const progress = Math.min(scrollY / maxScroll, 1);
            this.bannerVisual.style.height = `${Math.max(maxScroll * (1 - progress), 0)}px`;
            this.bannerBg.style.transform = `translateY(${scrollY * 0.4}px)`;
            this.bannerContent.style.opacity = Math.max(1 - progress * 2, 0);
            this.bannerContent.style.transform = `translateY(${scrollY * 0.3}px) scale(${Math.max(1 - progress * 0.2, 0.8)})`;
          } else {
            this.bannerVisual.style.height = '0px';
            this.bannerContent.style.opacity = '0';
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  setupSlider() {
    this.sliderTrack.querySelectorAll('.global-slide-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tab = btn.dataset.tab;
        if (tab) this.openPage(tab);
      });
    });

    this.slideInterval = setInterval(() => this.autoAdvance(), 5000);

    this.sliderDots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        this.goToSlide(idx);
        this.resetInterval();
      });
    });

    let startX = 0;
    this.sliderTrack.addEventListener('touchstart', e => {
      this.isTouching = true;
      startX = e.touches[0].clientX;
      clearInterval(this.slideInterval);
    }, { passive: true });

    this.sliderTrack.addEventListener('touchend', e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        diff > 0 ? this.goToSlide(this.currentSlide + 1) : this.goToSlide(this.currentSlide - 1);
      }
      setTimeout(() => { this.isTouching = false; this.resetInterval(); }, 2000);
    }, { passive: true });

    this.sliderTrack.addEventListener('scroll', () => {
      if (!this.isTouching) return;
      this.detectCurrentSlide();
    }, { passive: true });
  }

  autoAdvance() {
    if (this.isTouching) return;
    const next = this.currentSlide + this.direction;
    if (next >= this.slidesData.length) { this.direction = -1; this.goToSlide(this.currentSlide - 1); }
    else if (next < 0) { this.direction = 1; this.goToSlide(this.currentSlide + 1); }
    else this.goToSlide(next);
  }

  goToSlide(index) {
    const maxIndex = this.slidesData.length - 1;
    if (index < 0) index = 0;
    if (index > maxIndex) index = maxIndex;
    if (index === this.currentSlide) return;
    this.currentSlide = index;
    const slides = this.sliderTrack.querySelectorAll('.global-slide');
    slides[this.currentSlide].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    this.updateActiveState();
    this.updateDots();
  }

  detectCurrentSlide() {
    const slides = this.sliderTrack.querySelectorAll('.global-slide');
    const centerX = this.sliderTrack.getBoundingClientRect().left + this.sliderTrack.offsetWidth / 2;
    let closest = this.currentSlide, minDist = Infinity;
    slides.forEach((slide, idx) => {
      const rect = slide.getBoundingClientRect();
      const dist = Math.abs(rect.left + rect.width / 2 - centerX);
      if (dist < minDist) { minDist = dist; closest = idx; }
    });
    if (closest !== this.currentSlide) {
      this.currentSlide = closest;
      this.updateActiveState();
      this.updateDots();
    }
  }

  updateActiveState() {
    this.sliderTrack.querySelectorAll('.global-slide').forEach((slide, idx) => {
      slide.classList.toggle('active', idx === this.currentSlide);
      slide.classList.toggle('inactive', idx !== this.currentSlide);
    });
  }

  updateDots() {
    this.sliderDots.forEach((dot, idx) => dot.classList.toggle('active', idx === this.currentSlide));
  }

  resetInterval() {
    clearInterval(this.slideInterval);
    this.slideInterval = setInterval(() => this.autoAdvance(), 5000);
  }

  setupPageNavigation() {
    this.pageBackBtn.addEventListener('click', () => this.closePage());
  }

  async openPage(tabName) {
    const titles = { channels: 'Canales', movies: 'Películas', donate: 'Donar' };
    this.pageTitle.textContent = titles[tabName] || tabName;
    this.pageContent.innerHTML = '';
    this.pageLoader.classList.add('visible');
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    this.pageOverlay.classList.add('visible');

    await this.delay(400);

    try {
      const res = await fetch(`pages/${tabName}.html`);
      const html = await res.text();
      this.pageContent.innerHTML = html;
      if (tabName === 'channels' || tabName === 'movies') {
        this.loadPageScript(tabName);
      }
    } catch (err) {
      this.pageContent.innerHTML = '<div class="tab-empty"><span class="material-symbols-outlined">error</span><p>Error al cargar</p></div>';
    }
    this.pageLoader.classList.remove('visible');
  }

  loadPageScript(tabName) {
    if (this.currentScript) { this.currentScript.remove(); this.currentScript = null; }
    const script = document.createElement('script');
    script.src = `js/${tabName}.js?v=${Date.now()}`;
    script.async = true;
    this.currentScript = script;
    this.pageContent.appendChild(script);
  }

  closePage() {
    this.pageOverlay.classList.remove('visible');
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    if (this.currentScript) { this.currentScript.remove(); this.currentScript = null; }
    setTimeout(() => { this.pageContent.innerHTML = ''; }, 350);
  }

  delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(() => console.log('SW ok')).catch(e => console.log('SW error', e));
    }
  }
}

document.addEventListener('DOMContentLoaded', () => new App());
