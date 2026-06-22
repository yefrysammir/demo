// ============================================
// APP PELÍCULAS - v3.0 Final Simplificado
// Solo favoritos persisten. Todo lo demás reset al entrar.
// ============================================
class MoviesApp {
  constructor() {
    this.data = [];
    this.favorites = JSON.parse(localStorage.getItem('mv_favorites') || '[]');
    this.currentFilter = 'all';
    this.selectedMovieId = null; // Película con sheet abierto
    this.activeOptionUrl = null;   // URL de la opción actualmente reproduciéndose

    this.player = document.getElementById('mv-player');
    this.grid = document.getElementById('mv-grid');
    this.tabs = document.getElementById('mv-tabs');
    this.backdrop = document.getElementById('mv-backdrop');
    this.sheet = document.getElementById('mv-options-sheet');
    this.sheetTitle = document.getElementById('mv-options-title');
    this.sheetList = document.getElementById('mv-options-list');
    this.sheetClose = document.getElementById('mv-options-close');

    this.init();
  }

  async init() {
    await this.loadData();
    this.setupTabs();
    this.setupSheet();
    this.render();
  }

  async loadData() {
    try {
      const res = await fetch('data/movies.json');
      this.data = await res.json();
    } catch (e) {
      this.grid.innerHTML = '<div class="mv-empty"><span class="material-symbols-outlined">error</span><p>Error al cargar películas</p></div>';
    }
  }

  setupTabs() {
    this.tabs.querySelectorAll('.mv-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.tabs.querySelectorAll('.mv-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentFilter = tab.dataset.filter;
        this.render();
      });
    });
  }

  setupSheet() {
    this.sheetClose.addEventListener('click', () => this.closeSheet());
    this.backdrop.addEventListener('click', () => this.closeSheet());
  }

  getFiltered() {
    if (this.currentFilter === 'favs') {
      return this.data.filter(mv => this.favorites.includes(mv.id));
    }
    return this.data;
  }

  render() {
    const movies = this.getFiltered();
    if (movies.length === 0) {
      this.grid.innerHTML = '<div class="mv-empty"><span class="material-symbols-outlined">star</span><p>No hay favoritos guardados</p></div>';
      return;
    }
    this.grid.innerHTML = movies.map(mv => this.renderMovie(mv)).join('');
    this.attachEvents();
  }

  renderMovie(mv) {
    const isFav = this.favorites.includes(mv.id);
    return `
      <div class="mv-card" data-id="${mv.id}">
        <img class="mv-poster" src="${mv.poster}" alt="${mv.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/300/1a1a1a/FFFFFF?text=MOVIE'">
        <div class="mv-overlay">
          <div class="mv-title">${mv.title}</div>
          <div class="mv-year">${mv.year}</div>
        </div>
        <button class="mv-fav ${isFav ? 'active' : ''}" data-id="${mv.id}">
          <span class="material-symbols-outlined">star</span>
        </button>
      </div>
    `;
  }

  attachEvents() {
    this.grid.querySelectorAll('.mv-fav').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFav(btn.dataset.id);
      });
    });

    this.grid.querySelectorAll('.mv-card').forEach(card => {
      card.addEventListener('click', () => this.openMovie(card.dataset.id));
    });
  }

  toggleFav(id) {
    if (this.favorites.includes(id)) {
      this.favorites = this.favorites.filter(f => f !== id);
    } else {
      this.favorites.push(id);
    }
    localStorage.setItem('mv_favorites', JSON.stringify(this.favorites));
    this.render();
  }

  openMovie(id) {
    const movie = this.data.find(m => m.id === id);
    if (!movie) return;

    this.selectedMovieId = id;
    this.sheetTitle.textContent = movie.title;

    // Renderizar opciones - NINGUNA pre-seleccionada al abrir
    this.sheetList.innerHTML = movie.options.map((opt, i) => {
      const isActive = this.activeOptionUrl === opt.url;
      return `
        <button class="mv-opt-btn ${isActive ? 'active-opt' : ''}" data-index="${i}">
          <span>${opt.name}</span>
          <span class="mv-opt-badge">${opt.quality}</span>
        </button>
      `;
    }).join('');

    this.sheetList.querySelectorAll('.mv-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        this.playMovie(movie, idx);
      });
    });

    this.backdrop.classList.add('open');
    this.sheet.classList.add('open');
  }

  closeSheet() {
    this.backdrop.classList.remove('open');
    this.sheet.classList.remove('open');
  }

  playMovie(movie, optionIndex) {
    const opt = movie.options[optionIndex];

    // Si ya está reproduciendo esta URL, solo cerrar
    if (this.activeOptionUrl === opt.url) {
      this.closeSheet();
      return;
    }

    this.activeOptionUrl = opt.url;
    this.loadPlayer(opt.url);
    this.closeSheet();
    this.render(); // Re-render para marcar la película activa
  }

  loadPlayer(url) {
    const ext = url.split('.').pop().toLowerCase();
    const isM3U8 = ext === 'm3u8' || url.includes('.m3u8');
    const type = isM3U8 ? 'application/x-mpegURL' : 'video/mp4';

    this.player.className = 'mv-player-wrap';
    this.player.innerHTML = `
      <video id="mv-video" controls autoplay playsinline style="width:100%;height:100%;background:#000;">
        <source src="${url}" type="${type}">
        Tu navegador no soporta este formato.
      </video>
    `;

    const video = this.player.querySelector('video');
    if (video) video.play().catch(() => {});
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new MoviesApp());
} else {
  new MoviesApp();
}
