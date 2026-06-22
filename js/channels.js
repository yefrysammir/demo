// ============================================
// APP CANALES - v3.0 Final Simplificado
// Solo favoritos persisten. Todo lo demás reset al entrar.
// ============================================
class ChannelsApp {
  constructor() {
    this.data = [];
    this.favorites = JSON.parse(localStorage.getItem('ch_favorites') || '[]');
    this.currentFilter = 'all';
    this.openChannelId = null;   // Canal con opciones desplegadas
    this.activeOptionUrl = null;   // URL de la opción actualmente reproduciéndose

    this.player = document.getElementById('ch-player');
    this.list = document.getElementById('ch-list');
    this.tabs = document.getElementById('ch-tabs');

    this.init();
  }

  async init() {
    await this.loadData();
    this.setupTabs();
    this.render();
  }

  async loadData() {
    try {
      const res = await fetch('data/channels.json');
      this.data = await res.json();
    } catch (e) {
      this.list.innerHTML = '<div class="ch-empty"><span class="material-symbols-outlined">error</span><p>Error al cargar canales</p></div>';
    }
  }

  setupTabs() {
    this.tabs.querySelectorAll('.ch-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.tabs.querySelectorAll('.ch-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentFilter = tab.dataset.filter;
        this.openChannelId = null;
        this.render();
      });
    });
  }

  getFiltered() {
    if (this.currentFilter === 'favs') {
      return this.data.filter(ch => this.favorites.includes(ch.id));
    }
    return this.data;
  }

  render() {
    const channels = this.getFiltered();
    if (channels.length === 0) {
      this.list.innerHTML = '<div class="ch-empty"><span class="material-symbols-outlined">star</span><p>No hay favoritos guardados</p></div>';
      return;
    }
    this.list.innerHTML = channels.map((ch, idx) => this.renderChannel(ch, idx)).join('');
    this.attachEvents();
  }

  renderChannel(ch, idx) {
    const isFav = this.favorites.includes(ch.id);
    const isOpen = this.openChannelId === ch.id;
    const channelNum = idx + 1;

    let html = `
      <div class="ch-item" data-id="${ch.id}">
        <button class="ch-fav ${isFav ? 'active' : ''}" data-id="${ch.id}">
          <span class="material-symbols-outlined">star</span>
        </button>
        <img class="ch-logo" src="${ch.logo}" alt="${ch.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/48/1a1a1a/FFFFFF?text=CH'">
        <div class="ch-info">
          <div class="ch-name">${ch.name}</div>
          <div class="ch-number">Canal ${channelNum}</div>
        </div>
        <div class="ch-count">
          <span class="material-symbols-outlined" style="font-size:0.8rem;">play_circle</span>
          ${ch.options.length}
        </div>
      </div>
    `;

    if (isOpen) {
      html += `<div class="ch-options open" id="opts-${ch.id}">`;
      html += ch.options.map((opt) => {
        const isActive = this.activeOptionUrl === opt.url;
        return `
          <button class="ch-opt-btn ${isActive ? 'active-opt' : ''}" 
                  data-channel="${ch.name}" 
                  data-url="${opt.url}" 
                  data-name="${opt.name}">
            <span>${opt.name}</span>
            <span class="ch-opt-badge">${opt.quality}</span>
          </button>
        `;
      }).join('');
      html += '</div>';
    }

    return html;
  }

  attachEvents() {
    this.list.querySelectorAll('.ch-fav').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFav(btn.dataset.id);
      });
    });

    this.list.querySelectorAll('.ch-item').forEach(item => {
      item.addEventListener('click', () => this.toggleOptions(item.dataset.id));
    });

    this.list.querySelectorAll('.ch-opt-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.playOption(btn.dataset.channel, btn.dataset.url, btn.dataset.name);
      });
    });
  }

  toggleFav(id) {
    if (this.favorites.includes(id)) {
      this.favorites = this.favorites.filter(f => f !== id);
    } else {
      this.favorites.push(id);
    }
    localStorage.setItem('ch_favorites', JSON.stringify(this.favorites));
    this.render();
  }

  toggleOptions(id) {
    if (this.openChannelId === id) {
      this.openChannelId = null;
    } else {
      this.openChannelId = id;
    }
    this.render();
    if (this.openChannelId === id) {
      setTimeout(() => {
        const opts = document.getElementById(`opts-${id}`);
        if (opts) opts.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    }
  }

  playOption(channelName, url, optionName) {
    // Si ya está reproduciendo esta URL, no hacer nada
    if (this.activeOptionUrl === url) return;

    this.activeOptionUrl = url;
    this.loadPlayer(url);
    this.render(); // Re-render para marcar solo esta opción como activa
  }

  loadPlayer(url) {
    const ext = url.split('.').pop().toLowerCase();
    const isM3U8 = ext === 'm3u8' || url.includes('.m3u8');
    const isM3U = ext === 'm3u' || url.includes('.m3u');

    let type = isM3U8 || isM3U ? 'application/x-mpegURL' : 'video/mp4';

    this.player.className = 'ch-player-wrap';
    this.player.innerHTML = `
      <video id="ch-video" controls autoplay playsinline style="width:100%;height:100%;background:#000;">
        <source src="${url}" type="${type}">
        Tu navegador no soporta este formato.
      </video>
    `;

    const video = this.player.querySelector('video');
    if (video) {
      video.play().catch(() => {});
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ChannelsApp());
} else {
  new ChannelsApp();
}
