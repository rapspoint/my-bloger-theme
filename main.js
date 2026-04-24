/* ============================================================
   FINANCE & AIRDROP HUNTING THEME - main.js
   Architecture: Decoupled (JS hosted externally)
   Pattern: IIFE Module | Vanilla JS | Zero Dependencies
   Optimized: Core Web Vitals | Mobile-First | Lazy Execution
   ============================================================ */

(function(window, document) {
  'use strict';

  /* ==========================================================
     UTILITIES (Debouncer, Throttler, DOM Ready)
     ========================================================== */
  const Utils = {
    debounce(fn, wait) {
      let t;
      return function(...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
      };
    },
    throttle(fn, limit) {
      let inThrottle;
      return function(...args) {
        if (!inThrottle) {
          fn.apply(this, args);
          inThrottle = true;
          setTimeout(() => inThrottle = false, limit);
        }
      };
    },
    ready(fn) {
      if (document.readyState !== 'loading') {
        fn();
      } else {
        document.addEventListener('DOMContentLoaded', fn);
      }
    },
    qsa(selector, context = document) {
      return Array.from(context.querySelectorAll(selector));
    },
    qs(selector, context = document) {
      return context.querySelector(selector);
    },
    escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },
    highlight(text, query) {
      const safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(' + safe + ')', 'gi');
      return text.replace(re, '<mark style="background:rgba(37,99,235,.15);color:#2563eb;border-radius:2px;padding:0 2px;">$1</mark>');
    }
  };

  /* ==========================================================
     1. AOS (Animate On Scroll) - Custom Lightweight Implementation
     ========================================================== */
  const AOS = {
    observer: null,
    config: {
      offset: 80,
      duration: 800,
      easing: 'cubic-bezier(.4,0,.2,1)',
      once: true,
      disableOnMobile: true
    },
    init(userConfig = {}) {
      Object.assign(this.config, userConfig);
      if (this.config.disableOnMobile && window.innerWidth < 640) return;

      const items = Utils.qsa('[data-aos]');
      if (!items.length) return;

      if ('IntersectionObserver' in window) {
        this.observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('aos-animate');
              if (this.config.once) this.observer.unobserve(entry.target);
            }
          });
        }, { rootMargin: `0px 0px -${this.config.offset}px 0px`, threshold: 0.1 });

        items.forEach(el => {
          el.style.transitionDuration = (el.dataset.aosDuration || this.config.duration) + 'ms';
          el.style.transitionTimingFunction = this.config.easing;
          this.observer.observe(el);
        });
      } else {
        // Fallback for browsers without IntersectionObserver
        items.forEach(el => el.classList.add('aos-animate'));
      }
    },
    refresh() {
      if (this.observer) {
        this.observer.disconnect();
        this.init();
      }
    }
  };

  /* ==========================================================
     2. AUTO TOC GENERATOR (Detect H2 & H3 Automatically)
     ========================================================== */
  const AutoTOC = {
    init() {
      const postBody = Utils.qs('.post-body');
      const container = Utils.qs('#toc-container');
      if (!postBody || !container) return;

      const headings = Utils.qsa('h2, h3', postBody);
      if (headings.length < 2) return;

      const toc = document.createElement('div');
      toc.className = 'toc';
      toc.innerHTML = '<div class="toct">📑 Table of Contents</div>';

      const ul = document.createElement('ul');
      ul.className = 'tocl';

      headings.forEach((heading, i) => {
        const id = 'sec-' + i;
        heading.id = id;
        heading.style.scrollMarginTop = '80px';

        const li = document.createElement('li');
        li.className = heading.tagName === 'H3' ? 'h3' : '';

        const a = document.createElement('a');
        a.href = '#' + id;
        a.textContent = heading.textContent.trim();
        a.addEventListener('click', (e) => {
          e.preventDefault();
          heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.pushState(null, null, '#' + id);
        });

        li.appendChild(a);
        ul.appendChild(li);
      });

      toc.appendChild(ul);
      container.appendChild(toc);
    }
  };

  /* ==========================================================
     3. TRADINGVIEW WIDGET LOGIC (Lazy Load)
     ========================================================== */
  const MarketCharts = {
    widgets: [],
    config: {
      width: '100%',
      height: 280,
      interval: '60',
      timezone: 'Etc/UTC',
      theme: 'light',
      style: '1',
      locale: 'en',
      toolbar_bg: '#f1f3f6',
      enable_publishing: false,
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: false,
      backgroundColor: '#ffffff',
      autosize: true
    },
    symbols: [
      { id: 'tv-btc', symbol: 'BINANCE:BTCUSDT', title: 'BTC/USD' },
      { id: 'tv-xau', symbol: 'OANDA:XAUUSD', title: 'XAU/USD' }
    ],
    init() {
      if (!Utils.qs('.single-post')) return;
      if (typeof window.TradingView === 'undefined') {
        this.loadScript().then(() => this.render());
      } else {
        this.render();
      }
    },
    loadScript() {
      return new Promise((resolve, reject) => {
        if (document.querySelector('script[src*="tradingview.com/tv.js"]')) {
          const check = () => {
            if (typeof window.TradingView !== 'undefined') resolve();
            else setTimeout(check, 100);
          };
          check();
          return;
        }
        const s = document.createElement('script');
        s.src = 'https://s3.tradingview.com/tv.js';
        s.async = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    },
    render() {
      this.symbols.forEach(item => {
        const container = Utils.qs('#' + item.id);
        if (!container) return;
        // Clear existing
        container.innerHTML = '';
        try {
          const widget = new window.TradingView.widget({
            ...this.config,
            symbol: item.symbol,
            container_id: item.id
          });
          this.widgets.push(widget);
        } catch (e) {
          console.warn('TradingView widget error:', e);
        }
      });
    }
  };

  /* ==========================================================
     4. LIVE SEARCH (Blogger JSON Feed API)
     ========================================================== */
  const LiveSearch = {
    posts: [],
    cache: null,
    cacheExpiry: 1000 * 60 * 5, // 5 minutes
    maxResults: 8,
    minQueryLength: 2,

    init() {
      const input = Utils.qs('#live-search');
      const results = Utils.qs('#search-results');
      if (!input || !results) return;

      this.input = input;
      this.results = results;
      this.blogUrl = this.getBlogUrl();

      // Prefetch feed on focus (warm cache)
      input.addEventListener('focus', () => this.prefetch(), { once: true });

      // Debounced input handler
      input.addEventListener('input', Utils.debounce((e) => {
        this.handleInput(e.target.value);
      }, 200));

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.sb')) this.hide();
      });

      // Keyboard navigation
      input.addEventListener('keydown', (e) => this.handleKeydown(e));
    },

    getBlogUrl() {
      const canonical = Utils.qs('link[rel="canonical"]');
      if (canonical) return canonical.href.replace(/\/$/, '') + '/';
      const meta = Utils.qs('meta[property="og:url"]');
      if (meta) return meta.content.replace(/\/$/, '') + '/';
      return window.location.origin + '/';
    },

    prefetch() {
      if (this.cache && Date.now() - this.cache.time < this.cacheExpiry) return;
      fetch(this.blogUrl + 'feeds/posts/default?alt=json&max-results=500')
        .then(r => r.json())
        .then(data => {
          this.posts = (data.feed && data.feed.entry) || [];
          this.cache = { time: Date.now(), data: this.posts };
        })
        .catch(err => console.error('LiveSearch feed error:', err));
    },

    handleInput(query) {
      query = query.trim().toLowerCase();
      if (query.length < this.minQueryLength) {
        this.hide();
        return;
      }
      if (!this.posts.length && this.cache) {
        this.posts = this.cache.data;
      }
      this.search(query);
    },

    search(query) {
      const filtered = this.posts.filter(post => {
        const title = (post.title && post.title.$t || '').toLowerCase();
        const summary = (post.summary && post.summary.$t || '').toLowerCase();
        const labels = (post.category || []).map(c => c.term.toLowerCase()).join(' ');
        return title.includes(query) || summary.includes(query) || labels.includes(query);
      }).slice(0, this.maxResults);

      this.renderResults(filtered, query);
    },

    renderResults(posts, query) {
      if (!posts.length) {
        this.results.innerHTML = '<div class="sri" style="text-align:center;color:var(--g);padding:1.5rem;">Tidak ada artikel ditemukan</div>';
        this.show();
        return;
      }

      const html = posts.map((post, index) => {
        const linkObj = post.link && post.link.find(l => l.rel === 'alternate');
        const link = linkObj ? linkObj.href : '#';
        const title = Utils.escapeHtml(post.title.$t);
        const rawSummary = post.summary ? post.summary.$t.replace(/<[^>]+>/g, '') : '';
        const summary = rawSummary.length > 100 ? rawSummary.substring(0, 100) + '...' : rawSummary;
        const highlightedTitle = Utils.highlight(title, query);

        return `<div class="sri" data-index="${index}" data-url="${link}" tabindex="0">
          <div class="srt">${highlightedTitle}</div>
          <div class="srs">${Utils.escapeHtml(summary)}</div>
        </div>`;
      }).join('');

      this.results.innerHTML = html;
      this.activeIndex = -1;
      this.show();

      // Click handlers via event delegation
      this.results.querySelectorAll('.sri').forEach(item => {
        item.addEventListener('click', () => {
          window.location.href = item.dataset.url;
        });
      });
    },

    handleKeydown(e) {
      const items = this.results.querySelectorAll('.sri');
      if (!items.length || this.results.style.display === 'none') return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.activeIndex = Math.min(this.activeIndex + 1, items.length - 1);
        this.focusItem(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.activeIndex = Math.max(this.activeIndex - 1, 0);
        this.focusItem(items);
      } else if (e.key === 'Enter' && this.activeIndex >= 0) {
        e.preventDefault();
        window.location.href = items[this.activeIndex].dataset.url;
      } else if (e.key === 'Escape') {
        this.hide();
        this.input.blur();
      }
    },

    focusItem(items) {
      items.forEach((item, i) => {
        item.style.background = i === this.activeIndex ? 'var(--bg)' : '';
      });
      if (items[this.activeIndex]) items[this.activeIndex].scrollIntoView({ block: 'nearest' });
    },

    show() { this.results.style.display = 'block'; },
    hide() { this.results.style.display = 'none'; this.activeIndex = -1; }
  };

  /* ==========================================================
     5. SCHEMA JSON-LD INJECTOR (Dynamic Structured Data)
     ========================================================== */
  const SchemaInjector = {
    init() {
      const isPost = !!Utils.qs('.single-post');
      const isHomepage = window.location.pathname === '/' || window.location.pathname === '/index.html';
      const blogUrl = this.getBlogUrl();
      const blogTitle = document.title.split(' - ')[0] || document.title;

      // Remove existing static schemas to prevent duplication
      Utils.qsa('script[type="application/ld+json"]').forEach(el => el.remove());

      if (isHomepage) {
        this.inject({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: blogTitle,
          url: blogUrl,
          potentialAction: {
            '@type': 'SearchAction',
            target: blogUrl + 'search?q={search_term_string}',
            'query-input': 'required name=search_term_string'
          }
        });
      }

      if (isPost) {
        const article = Utils.qs('.single-post');
        const h1 = Utils.qs('h1', article);
        const title = h1 ? h1.textContent.trim() : document.title;
        const url = window.location.href.split('#')[0];
        const imgEl = Utils.qs('.post-body img', article);
        const img = imgEl ? imgEl.src : '';
        const authorEl = Utils.qs('.phm .author', article);
        const author = authorEl ? authorEl.textContent.replace('✍️', '').trim() : 'Author';
        const date = new Date().toISOString();
        const favicon = blogUrl + 'favicon.ico';

        this.inject({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: title,
          url: url,
          image: img ? {
            '@type': 'ImageObject',
            url: img,
            width: 1200,
            height: 630
          } : undefined,
          datePublished: date,
          dateModified: date,
          author: { '@type': 'Person', name: author },
          publisher: {
            '@type': 'Organization',
            name: blogTitle,
            logo: { '@type': 'ImageObject', url: favicon }
          },
          mainEntityOfPage: { '@type': 'WebPage', '@id': url }
        });

        this.inject({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: blogUrl },
            { '@type': 'ListItem', position: 2, name: title, item: url }
          ]
        });
      }
    },

    getBlogUrl() {
      const canonical = Utils.qs('link[rel="canonical"]');
      if (canonical) {
        const url = new URL(canonical.href);
        return url.origin + '/';
      }
      return window.location.origin + '/';
    },

    inject(data) {
      // Remove undefined values
      const clean = JSON.parse(JSON.stringify(data));
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(clean);
      document.head.appendChild(script);
    }
  };

  /* ==========================================================
     6. STICKY NAVBAR SHADOW ON SCROLL
     ========================================================== */
  const NavbarScroll = {
    init() {
      const nav = Utils.qs('.nb');
      if (!nav) return;
      const toggle = Utils.throttle(() => {
        if (window.scrollY > 10) {
          nav.style.boxShadow = '0 4px 20px rgba(0,0,0,.15)';
        } else {
          nav.style.boxShadow = 'none';
        }
      }, 100);
      window.addEventListener('scroll', toggle, { passive: true });
    }
  };

  /* ==========================================================
     7. PROGRESSIVE IMAGE LOADING (Lazy Load Enhancement)
     ========================================================== */
  const LazyImages = {
    init() {
      if (!('IntersectionObserver' in window)) {
        Utils.qsa('img[loading="lazy"]').forEach(img => {
          if (img.dataset.src) img.src = img.dataset.src;
        });
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              img.removeAttribute('data-src');
            }
            observer.unobserve(img);
          }
        });
      }, { rootMargin: '200px' });

      Utils.qsa('img[data-src]').forEach(img => observer.observe(img));
    }
  };

  /* ==========================================================
     8. SMOOTH SCROLL FOR ANCHOR LINKS
     ========================================================== */
  const SmoothScroll = {
    init() {
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a) return;
        const target = Utils.qs(a.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  };

  /* ==========================================================
     BOOTSTRAP - Initialize All Modules
     ========================================================== */
  Utils.ready(() => {
    AOS.init({ offset: 80, duration: 800, once: true, disableOnMobile: true });
    AutoTOC.init();
    MarketCharts.init();
    LiveSearch.init();
    SchemaInjector.init();
    NavbarScroll.init();
    LazyImages.init();
    SmoothScroll.init();
  });

  // Expose to global for manual refresh if needed
  window.FinanceTheme = { AOS, AutoTOC, MarketCharts, LiveSearch, SchemaInjector, Utils };

})(window, document);
