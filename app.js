/* ==========================================================================
   Vandalia Lanes — Interactive Application Logic
   - SQLite-backed Scheduling (Active + Auto-Archived), Menu, Reviews & Contact
   - Bidirectional Smooth Scroll Transitions (Up & Down)
   - Google Maps & Apple Maps Location Chooser
   - Auto-Updating Google Reviews Integration
   - Hidden Admin Mode (Unlocked ONLY via /admin-login persistent session)
   ========================================================================== */

(function () {
  'use strict';

  const FALLBACK_EMAIL = 'wb1075@rallstech.com';

  /* ------------------------------------------------------------------------
     Fallback Menu (Used if opened offline without server.py)
     ------------------------------------------------------------------------ */
  let MENU_DATA = [
    {
      id: 'burgers',
      filterKey: 'burgers',
      title: 'Burgers with Fries',
      note: 'All burgers served with fries unless noted',
      items: [
        { name: 'Hamburger', price: '$8.00', desc: 'Classic hand-pattied burger with L, T, O, P.', addons: ['Add Cheese +$0.50', 'Swiss +$1.00', 'Extra Patty +$2.00', 'Add Egg +$1.00'] },
        { name: 'Bacon Cheeseburger', price: '$10.00', desc: 'Crispy bacon and melted American cheese.', badge: 'Popular' },
        { name: 'Mushroom Swiss', price: '$9.50', desc: 'Sauteed mushrooms topped with melted Swiss cheese.' },
        { name: 'Patty Melt on Rye', price: '$9.00', desc: 'Savory grilled burger patty and melted cheese on toasted rye.' },
        { name: 'Pork Burger', price: '$8.00', desc: 'Seasoned hometown pork burger served with L, T, O, P.', addons: ['Add Cheese +$0.50', 'Swiss +$1.00'] },
        { name: 'Hamburger (No Fries)', price: '$6.50', desc: 'Just the burger with L, T, O, P.' }
      ]
    },
    {
      id: 'sandwiches',
      filterKey: 'sandwiches',
      title: 'Sandwiches with Fries',
      note: 'Served hot with golden fries',
      items: [
        { name: 'Chicken Breast', price: '$9.00', desc: 'Choice of Grilled or Fried chicken breast with L, T, O, P.', addons: ['Add Cheese +$0.50', 'Swiss +$1.00'] },
        { name: 'Fish Sandwich', price: '$9.00', desc: 'Crispy fish fillet served with L, T, O, P.' },
        { name: '1/2 Pork Tenderloin', price: '$9.00', desc: 'Served on Texas Toast or a Bun with L, T, O, P.', badge: 'Local Hit' },
        { name: 'Club Sandwich', price: '$10.00', desc: 'Stacked high with bacon, ham, and turkey on toasted bread.' },
        { name: 'BLT', price: '$8.00', desc: 'Crispy bacon, fresh lettuce, and tomato on Texas Toast.' },
        { name: 'Chili Dogs with Cheese', price: '$8.00', desc: 'Hearty chili dogs smothered in melted cheese.' }
      ]
    },
    {
      id: 'baskets',
      filterKey: 'baskets-kids',
      title: 'Baskets with Fries',
      note: 'Choose Fried, BBQ, or Buffalo Style',
      items: [
        { name: '2-Piece Chicken Strips', price: '$7.00', desc: 'Two tender chicken strips — Fried, BBQ, or Buffalo style — with fries.' },
        { name: '4-Piece Chicken Strips', price: '$12.00', desc: 'Four tender chicken strips — Fried, BBQ, or Buffalo style — with fries.' }
      ]
    },
    {
      id: 'kids',
      filterKey: 'baskets-kids',
      title: 'Kids Menu with Fries',
      note: 'Great for young bowlers',
      items: [
        { name: 'Kids Cheeseburger', price: '$6.00', desc: 'Served with a side of fries.' },
        { name: 'Kids Hot Dog', price: '$6.00', desc: 'Served with a side of fries.' },
        { name: '6-Piece Chicken Nuggets', price: '$6.00', desc: 'Served with a side of fries.' },
        { name: 'Grilled Cheese', price: '$6.00', desc: 'Melted American cheese on toasted bread with fries.' }
      ]
    },
    {
      id: 'omelettes',
      filterKey: 'breakfast',
      title: 'Breakfast — Omelettes',
      note: 'Served with Hashbrowns & Toast (6:30 a.m. - 11:00 a.m. when operating)',
      items: [
        { name: 'Denver Omelette', price: '$9.00', desc: 'Ham, onions, bell pepper, and cheese. Served with hashbrowns and toast.' },
        { name: 'Veggie Omelette', price: '$8.00', desc: 'Onions, bell peppers, mushrooms, cheese, and tomato with hashbrowns and toast.' },
        { name: 'Farmers Omelette', price: '$10.00', desc: 'Loaded with ham, bacon, sausage, cheese, and onion with hashbrowns and toast.', badge: 'Hearty' }
      ]
    },
    {
      id: 'breakfast-favorites',
      filterKey: 'breakfast',
      title: 'Breakfast — Plates, Pancakes & More',
      note: 'Cooked fresh in our diner kitchen',
      items: [
        { name: 'Vandalia Special', price: '$7.50', desc: '2 eggs, choice of sausage, bacon, or ham, hashbrowns, and toast or biscuit.', addons: ['Add 2 Pancakes +$2.00'], badge: 'Signature' },
        { name: 'Breakfast Bowl', price: '$8.50', desc: 'Your choice of 2 eggs, hashbrowns, choice of sausage, bacon, or ham, and cheese. Served with toast.' },
        { name: 'Mini Stack Pancakes', price: '$3.00', desc: 'Fluffy golden griddle pancakes.' },
        { name: 'Full Stack Pancakes', price: '$5.00', desc: 'A generous full stack of fluffy griddle pancakes.' },
        { name: 'French Toast', price: '$4.00', desc: 'Golden griddled French toast.' },
        { name: 'Breakfast Burrito', price: '$5.00', desc: 'Choice of ham, bacon, sausage, or chorizo with eggs, hashbrowns, and salsa.' },
        { name: 'Biscuits & Gravy (1 or 2)', price: '$3 / $5', desc: 'Warm biscuits topped with homestyle country gravy — single ($3.00) or double ($5.00).' }
      ]
    },
    {
      id: 'breakfast-alacarte',
      filterKey: 'breakfast',
      title: 'Breakfast — A La Carte',
      note: 'Build your own morning plate',
      items: [
        { name: 'Egg (1)', price: '$1.00', desc: 'Cooked to order.' },
        { name: '2pc Bacon', price: '$1.50', desc: 'Two crisp strips of bacon.' },
        { name: '2pc Sausage', price: '$1.50', desc: 'Two savory breakfast sausage links or patties.' },
        { name: 'Toast', price: '$1.00', desc: 'Warm buttered toast.' },
        { name: 'Oatmeal', price: '$3.00', desc: 'Warm bowl of homestyle oatmeal.' },
        { name: 'Biscuit', price: '$1.00', desc: 'Fresh warm biscuit.' }
      ]
    },
    {
      id: 'specials-drinks',
      filterKey: 'specials',
      title: 'Weekly Specials, Catering & Drinks',
      note: 'Call (573) 828-7731 for daily availability & party spreads',
      items: [
        { name: 'Friday Fish Fry', price: '$10.00', desc: 'Our famous Friday special: two golden fillets served with your choice of two sides.', badge: 'Fan Favorite' },
        { name: 'Hometown Dinner Plates', price: '$10 - $12', desc: 'Rotating homestyle comfort dinners such as stuffed peppers, BBQ chicken, mashed potatoes & gravy, green beans, and hot biscuits.', image: 'assets/images/dinner-plate.jpg' },
        { name: 'Party Catering & Taco Bar', price: 'Custom', desc: 'Hot buffet spreads and taco bars available for booked parties and group gatherings.', image: 'assets/images/party-spread.jpg' },
        { name: 'Coffee', price: '$1.50', desc: 'Freshly brewed hot diner coffee.' },
        { name: 'Orange Juice', price: '$2.00', desc: 'Chilled glass of orange juice.' },
        { name: 'Milk', price: '$1.50', desc: 'Cold glass of milk.' },
        { name: 'Cold Bottled & Canned Drinks', price: 'Ask Bar', desc: 'Ice-cold sodas, seltzers, and domestic beers stocked in our cooler.', image: 'assets/images/cold-drinks.jpg' }
      ]
    }
  ];

  let SITE_SETTINGS = {
    scheduling_coming_soon: 'true',
    reviews_coming_soon: 'true',
    company_email: FALLBACK_EMAIL,
    google_reviews_url: 'https://www.google.com/search?kgmid=%2Fg%2F11w9lgc_43',
    lane_rate_per_hour: '20.00',
    shoe_rental_rate: '3.00'
  };

  let GALLERY_DATA = [];
  let ANNOUNCEMENTS_DATA = [];

  function hasAcceptedCookies() {
    try {
      return localStorage.getItem('vl_cookie_consent') === 'accepted';
    } catch {
      return false;
    }
  }

  let REVIEWS_STATE = {
    google: { configured: false, reviews: [], rating: null, total_ratings: null, google_url: SITE_SETTINGS.google_reviews_url },
    guest_reviews: [
      { name: 'Melissa R.', rating: 5, category: 'Food & Diner', date_label: 'Google Review', source: 'google', text: 'The $10 Friday Fish Fry is hands-down one of the best deals in town. Two big fillets, hot sides, and super friendly folks running the counter!' },
      { name: 'Derek H.', rating: 5, category: 'Private Party', date_label: 'Google Review', source: 'google', text: 'Booked lanes here for our daughter’s birthday party and it was awesome. Having the whole family together with burgers, chicken strips, and bowling made it effortless.' },
      { name: 'Brenda K.', rating: 5, category: 'Food & Diner', date_label: 'Google Review', source: 'google', text: 'Stopped in for the Vandalia Special breakfast and coffee. Everything came out piping hot, generous portions, and you can’t beat the hometown prices.' },
      { name: 'Cody W.', rating: 5, category: 'Bowling', date_label: 'Google Review', source: 'google', text: 'Love the classic 8-lane feel and the Hall of Fame wall. Clean seating, good lanes, and a half pork tenderloin sandwich between games hits the spot.' }
    ]
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove('show'), 3800);
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function formatDateNice(isoDate) {
    if (!isoDate) return 'Select a date';
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  /* ------------------------------------------------------------------------
     1. Load Live Site Data from SQLite Backend
     ------------------------------------------------------------------------ */
  function applySiteSettings(settings) {
    SITE_SETTINGS = { ...SITE_SETTINGS, ...settings };
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };
    setText('siteStatusBanner', settings.status_banner);
    setText('bookingNoticeText', settings.booking_notice);
    setText('specialBannerTitle', settings.special_banner_title);
    setText('specialBannerDesc', settings.special_banner_desc);
    setText('ownersTitle', settings.owners_title);
    setText('ownersBio', settings.owners_bio);
    setText('ownersQuote', settings.owners_quote);
    setText('hoursMonThu', settings.hours_mon_thu);
    setText('hoursFriSat', settings.hours_fri_sat);
    setText('hoursSun', settings.hours_sun);
    setText('hoursBreakfast', settings.hours_breakfast);

    const gLink = document.getElementById('googleReviewsLink');
    if (gLink && settings.google_reviews_url) {
      gLink.href = settings.google_reviews_url;
    }
    const shoeRateEl = document.getElementById('shoeRateLabel');
    if (shoeRateEl && settings.shoe_rental_rate) {
      shoeRateEl.textContent = Number(settings.shoe_rental_rate).toFixed(2);
    }
    const schedSec = document.getElementById('schedule');
    if (schedSec) {
      const isSoon = String(settings.scheduling_coming_soon ?? 'true') !== 'false';
      schedSec.classList.toggle('coming-soon-active', isSoon);
    }
    const revSec = document.getElementById('reviews');
    if (revSec) {
      const isSoon = String(settings.reviews_coming_soon ?? 'true') !== 'false';
      revSec.classList.toggle('coming-soon-active', isSoon);
    }
    if (typeof window.__vlUpdateBookingSummary === 'function') {
      window.__vlUpdateBookingSummary();
    }
  }

  let annSlideIdx = 0;
  let annAutoTimer = null;

  function resolveAnnouncementCTA(a) {
    const cta = a.cta_type || 'auto';
    const typeLower = String(a.type || '').toLowerCase();
    const chosen =
      cta === 'auto'
        ? typeLower.includes('food')
          ? 'menu'
          : typeLower.includes('closure')
          ? 'hours'
          : 'call'
        : cta;

    if (chosen === 'none') return '';
    if (chosen === 'menu') return `<a href="#menu" class="btn btn-gold btn-sm">Explore Menu</a>`;
    if (chosen === 'hours') return `<a href="#contact" class="btn btn-gold btn-sm">See Operating Hours</a>`;
    if (chosen === 'maps') return `<button type="button" class="btn btn-gold btn-sm location-trigger" data-open-maps>Get Directions</button>`;
    if (chosen === 'gallery') return `<a href="#gallery" class="btn btn-gold btn-sm">View Photos</a>`;
    return `<a href="tel:5738287731" class="btn btn-gold btn-sm">Call (573) 828-7731</a>`;
  }

  function formatAnnExpireLabel(isoStr) {
    if (!isoStr) return '';
    try {
      const dt = new Date(isoStr);
      return 'Thru ' + dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  }

  function renderAnnouncements(list) {
    ANNOUNCEMENTS_DATA = Array.isArray(list) ? list : [];
    const section = document.getElementById('announcementsSection');
    const shell = document.getElementById('annSpotlightShell');
    const track = document.getElementById('announcementsList');
    const navGroup = document.getElementById('annNavGroup');
    const dotsEl = document.getElementById('annDots');
    const counterEl = document.getElementById('annCounter');
    const headerBadge = document.getElementById('annHeaderBadge');
    const prevBtn = document.getElementById('annPrevBtn');
    const nextBtn = document.getElementById('annNextBtn');
    const collapseBtn = document.getElementById('annCollapseBtn');
    const closureNotice = document.getElementById('closureHoursNotice');

    function updateAnnSlide() {
      if (!track || !ANNOUNCEMENTS_DATA.length) return;
      annSlideIdx = ((annSlideIdx % ANNOUNCEMENTS_DATA.length) + ANNOUNCEMENTS_DATA.length) % ANNOUNCEMENTS_DATA.length;
      track.style.transform = `translateX(-${annSlideIdx * 100}%)`;
      if (counterEl) counterEl.textContent = `${annSlideIdx + 1} / ${ANNOUNCEMENTS_DATA.length}`;
      if (dotsEl) {
        dotsEl.querySelectorAll('.carousel-dot').forEach((d, idx) => d.classList.toggle('active', idx === annSlideIdx));
      }
      const cur = ANNOUNCEMENTS_DATA[annSlideIdx];
      const isUrgent = cur.priority === 'urgent' || String(cur.type || '').toLowerCase().includes('closure');
      if (shell) shell.classList.toggle('ann-urgent-mode', isUrgent);
      if (headerBadge) {
        headerBadge.textContent = isUrgent ? 'IMPORTANT SCHEDULE ALERT' : "WHAT'S HAPPENING AT VANDALIA LANES";
      }
    }

    if (section && track) {
      clearInterval(annAutoTimer);
      if (!ANNOUNCEMENTS_DATA.length) {
        section.hidden = true;
        track.innerHTML = '';
      } else {
        section.hidden = false;
        annSlideIdx = 0;

        track.innerHTML = ANNOUNCEMENTS_DATA.map((a, idx) => {
          const isClosure = String(a.type || '').toLowerCase().includes('closure');
          const imgHTML = a.image_url
            ? `<div class="announcement-photo-box zoomable-trigger" data-zoom-src="${escapeHTML(a.image_url)}" data-zoom-title="${escapeHTML(a.title)}" data-zoom-caption="${escapeHTML(a.message)}" tabindex="0" role="button" aria-label="Zoom in on ${escapeHTML(a.title)} photo">
                 <img src="${escapeHTML(a.image_url)}" alt="${escapeHTML(a.title)}" loading="lazy" />
                 <span class="zoom-hint" aria-hidden="true">&#128269; Zoom</span>
               </div>`
            : '';
          const schedChip =
            a.affected_dates || a.adjusted_hours
              ? `<div class="announcement-schedule-chip">&#128197; ${escapeHTML(a.affected_dates || 'Schedule Update')}${a.adjusted_hours ? ' &bull; ' + escapeHTML(a.adjusted_hours) : ''}</div>`
              : '';
          const expireText = formatAnnExpireLabel(a.expires_at);
          const ctaHTML = resolveAnnouncementCTA(a);
          return `
            <div class="ann-slide">
              <article class="announcement-spotlight-card ${isClosure ? 'announcement-card-closure' : ''} ${a.image_url ? '' : 'no-image'}">
                <div class="announcement-body">
                  <div class="announcement-spotlight-badges">
                    <span class="announcement-type-pill">${escapeHTML(a.type || 'Announcement')}</span>
                    ${expireText ? `<span class="announcement-expire-tag">${escapeHTML(expireText)}</span>` : ''}
                  </div>
                  <h3>${escapeHTML(a.title)}</h3>
                  <p>${escapeHTML(a.message)}</p>
                  ${schedChip}
                  <div class="announcement-cta-row">
                    ${ctaHTML}
                    <button type="button" class="btn btn-ghost-light btn-sm" data-ann-share="${idx}">Share</button>
                  </div>
                </div>
                ${imgHTML}
              </article>
            </div>
          `;
        }).join('');

        // Wire Share & Maps buttons inside announcements
        track.querySelectorAll('[data-ann-share]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const ann = ANNOUNCEMENTS_DATA[Number(btn.dataset.annShare)];
            if (!ann) return;
            const shareText = `Vandalia Lanes — ${ann.title}: ${ann.message}`;
            if (navigator.share) {
              try {
                await navigator.share({ title: `Vandalia Lanes: ${ann.title}`, text: shareText, url: window.location.href });
                return;
              } catch {}
            }
            try {
              await navigator.clipboard.writeText(`${shareText} (${window.location.href})`);
              showToast('Announcement copied to share!');
            } catch {
              showToast('Ready to share Vandalia Lanes!');
            }
          });
        });

        track.querySelectorAll('[data-open-maps]').forEach((el) => {
          el.addEventListener('click', () => {
            const mapsModal = document.getElementById('mapsModal');
            if (mapsModal) mapsModal.hidden = false;
          });
        });

        const multi = ANNOUNCEMENTS_DATA.length > 1;
        if (navGroup) navGroup.hidden = !multi;
        if (dotsEl) {
          dotsEl.hidden = !multi;
          dotsEl.innerHTML = multi
            ? ANNOUNCEMENTS_DATA.map(
                (a, idx) => `<button type="button" class="carousel-dot ${idx === 0 ? 'active' : ''}" data-ann-dot="${idx}" aria-label="View announcement ${idx + 1}"></button>`
              ).join('')
            : '';
          dotsEl.querySelectorAll('[data-ann-dot]').forEach((dot) => {
            dot.addEventListener('click', () => {
              annSlideIdx = Number(dot.dataset.annDot);
              updateAnnSlide();
            });
          });
        }

        if (prevBtn && !prevBtn.dataset.bound) {
          prevBtn.dataset.bound = '1';
          prevBtn.addEventListener('click', () => {
            annSlideIdx--;
            updateAnnSlide();
          });
        }
        if (nextBtn && !nextBtn.dataset.bound) {
          nextBtn.dataset.bound = '1';
          nextBtn.addEventListener('click', () => {
            annSlideIdx++;
            updateAnnSlide();
          });
        }
        if (collapseBtn && shell && !collapseBtn.dataset.bound) {
          collapseBtn.dataset.bound = '1';
          collapseBtn.addEventListener('click', () => {
            const collapsed = shell.classList.toggle('is-collapsed');
            collapseBtn.textContent = collapsed ? 'Show Notice' : 'Minimize';
            collapseBtn.setAttribute('aria-expanded', String(!collapsed));
          });
        }

        updateAnnSlide();
        if (multi) {
          annAutoTimer = setInterval(() => {
            if (shell && !shell.matches(':hover') && !shell.classList.contains('is-collapsed')) {
              annSlideIdx++;
              updateAnnSlide();
            }
          }, 7000);
        }
      }
    }

    // Also reflect any active Temporary Closure / Hours Update directly in the Operating Hours card
    if (closureNotice) {
      const closures = ANNOUNCEMENTS_DATA.filter((a) => String(a.type || '').toLowerCase().includes('closure'));
      if (!closures.length) {
        closureNotice.hidden = true;
        closureNotice.innerHTML = '';
      } else {
        closureNotice.hidden = false;
        closureNotice.innerHTML = closures
          .map(
            (c) =>
              `<div><strong>Schedule Notice (${escapeHTML(c.affected_dates || c.title)}):</strong> ${escapeHTML(c.adjusted_hours || c.message)}</div>`
          )
          .join('');
      }
    }
  }

  async function loadSiteData() {
    try {
      const data = await apiFetch('/api/site-data');
      if (data.settings) applySiteSettings(data.settings);
      if (Array.isArray(data.menu) && data.menu.length) {
        MENU_DATA = data.menu;
        renderMenu();
      }
      if (Array.isArray(data.gallery) && data.gallery.length) {
        GALLERY_DATA = data.gallery;
        renderGalleryFromData();
      }
      if (Array.isArray(data.announcements)) {
        renderAnnouncements(data.announcements);
      }
    } catch {
      // Static/offline mode: fallback data already active
    }
  }

  /* ------------------------------------------------------------------------
     2. Compact Interactive Menu Carousel (Left / Right Arrows + Smooth Slide)
     ------------------------------------------------------------------------ */
  let activeMenuCategory = 'all';
  let menuSearchQuery = '';
  let menuSlides = [];
  let menuSlideIndex = 0;

  function getMenuItemsPerSlide() {
    if (window.innerWidth <= 640) return 2;
    if (window.innerWidth <= 960) return 4;
    return 6;
  }

  function buildMenuSlides() {
    const query = menuSearchQuery.trim().toLowerCase();
    const perSlide = getMenuItemsPerSlide();
    const slides = [];

    MENU_DATA.forEach((group) => {
      if (activeMenuCategory !== 'all' && group.filterKey !== activeMenuCategory) return;

      const filteredItems = (group.items || []).filter((item) => {
        if (!query) return true;
        const haystack = [item.name, item.desc || '', ...(item.addons || []), group.title].join(' ').toLowerCase();
        return haystack.includes(query);
      });

      if (!filteredItems.length) return;

      for (let i = 0; i < filteredItems.length; i += perSlide) {
        const chunk = filteredItems.slice(i, i + perSlide);
        const pageSuffix = filteredItems.length > perSlide ? ` (${Math.floor(i / perSlide) + 1}/${Math.ceil(filteredItems.length / perSlide)})` : '';
        slides.push({
          title: group.title + pageSuffix,
          note: group.note || '',
          filterKey: group.filterKey || 'all',
          items: chunk
        });
      }
    });

    return slides;
  }

  function updateMenuCarouselPosition() {
    const track = document.getElementById('menuTrack');
    const titleEl = document.getElementById('menuSlideTitle');
    const noteEl = document.getElementById('menuSlideNote');
    const counterEl = document.getElementById('menuSlideCounter');
    const prevBtn = document.getElementById('menuPrevBtn');
    const nextBtn = document.getElementById('menuNextBtn');
    const dotsEl = document.getElementById('menuDots');
    if (!track) return;

    const total = menuSlides.length;
    if (total === 0) {
      if (titleEl) titleEl.textContent = 'No Matching Items';
      if (noteEl) noteEl.textContent = 'Try another search term or switch categories';
      if (counterEl) counterEl.textContent = '0 / 0';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (dotsEl) dotsEl.innerHTML = '';
      track.style.transform = 'translateX(0%)';
      return;
    }

    menuSlideIndex = Math.max(0, Math.min(menuSlideIndex, total - 1));
    track.style.transform = `translateX(-${menuSlideIndex * 100}%)`;

    const current = menuSlides[menuSlideIndex];
    if (titleEl) titleEl.textContent = current.title;
    if (noteEl) noteEl.textContent = current.note;
    if (counterEl) counterEl.textContent = `${menuSlideIndex + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = menuSlideIndex === 0;
    if (nextBtn) nextBtn.disabled = menuSlideIndex >= total - 1;

    if (dotsEl) {
      dotsEl.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === menuSlideIndex);
        dot.setAttribute('aria-selected', String(idx === menuSlideIndex));
      });
    }
  }

  function getCategoryFillerIcon(filterKey, itemName) {
    const lower = String(itemName || '').toLowerCase();
    if (lower.includes('coffee')) return '☕';
    if (lower.includes('juice') || lower.includes('milk') || lower.includes('drink')) return '🥤';
    if (lower.includes('fish')) return '🐟';
    if (lower.includes('taco')) return '🌮';
    if (lower.includes('pancake') || lower.includes('toast') || lower.includes('biscuit')) return '🥞';
    if (lower.includes('omelette') || lower.includes('egg') || lower.includes('breakfast')) return '🍳';
    if (lower.includes('hot dog') || lower.includes('chili dog')) return '🌭';
    if (lower.includes('chicken') || lower.includes('nugget')) return '🍗';
    if (filterKey === 'burgers') return '🍔';
    if (filterKey === 'sandwiches') return '🥪';
    if (filterKey === 'baskets-kids') return '🍟';
    if (filterKey === 'breakfast') return '🍳';
    return '🍽️';
  }

  function renderMenu() {
    const track = document.getElementById('menuTrack');
    const dotsEl = document.getElementById('menuDots');
    if (!track) return;

    menuSlides = buildMenuSlides();
    menuSlideIndex = 0;

    if (menuSlides.length === 0) {
      track.innerHTML = `
        <div class="menu-slide">
          <div class="menu-empty">
            <h3>No menu items matched "${escapeHTML(menuSearchQuery)}"</h3>
            <p>Try searching for <strong>burger</strong>, <strong>fish</strong>, <strong>omelette</strong>, or switch to <strong>All Items</strong>.</p>
          </div>
        </div>
      `;
      updateMenuCarouselPosition();
      return;
    }

    track.innerHTML = menuSlides
      .map(
        (slide, sIdx) => `
        <div class="menu-slide">
          <div class="menu-slide-grid">
            ${slide.items
              .map((item, iIdx) => {
                const badgeHTML = item.badge ? `<span class="menu-badge">${escapeHTML(item.badge)}</span>` : '';
                const addonsHTML =
                  item.addons && item.addons.length
                    ? `<div class="menu-addons">${item.addons.map((a) => `<span class="addon-chip">${escapeHTML(a)}</span>`).join('')}</div>`
                    : '';
                const icon = getCategoryFillerIcon(slide.filterKey, item.name);
                const thumbHTML = item.image
                  ? `<button type="button" class="menu-thumb" data-menu-zoom="${sIdx}:${iIdx}" aria-label="Zoom photo of ${escapeHTML(item.name)}"><img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy" /><span class="menu-thumb-zoom-dot" aria-hidden="true">+</span></button>`
                  : `<button type="button" class="menu-thumb" data-menu-zoom="${sIdx}:${iIdx}" aria-label="Preview ${escapeHTML(item.name)}"><span class="menu-thumb-filler" aria-hidden="true">${icon}</span><span class="menu-thumb-zoom-dot" aria-hidden="true">+</span></button>`;
                return `
                  <article class="menu-card">
                    <div class="menu-card-row">
                      ${thumbHTML}
                      <div class="menu-card-body">
                        <div class="menu-card-top">
                          <h4 class="menu-item-name">${escapeHTML(item.name)}${badgeHTML}</h4>
                          <span class="menu-item-price">${escapeHTML(item.price)}</span>
                        </div>
                        <p class="menu-item-desc">${escapeHTML(item.desc || '')}</p>
                      </div>
                    </div>
                    ${addonsHTML}
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      )
      .join('');

    track.querySelectorAll('[data-menu-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const allItems = menuSlides.flatMap((s) =>
          s.items.map((it) => ({
            src: it.image || '',
            icon: getCategoryFillerIcon(s.filterKey, it.name),
            title: `${it.name} — ${it.price}`,
            caption: it.desc || s.title
          }))
        );
        const [sIdx, iIdx] = btn.dataset.menuZoom.split(':').map(Number);
        let flatIdx = 0;
        for (let k = 0; k < sIdx; k++) flatIdx += menuSlides[k].items.length;
        flatIdx += iIdx;
        if (typeof window.__vlOpenLightbox === 'function') {
          window.__vlOpenLightbox(allItems, flatIdx);
        }
      });
    });

    if (dotsEl) {
      dotsEl.innerHTML = menuSlides
        .map(
          (s, idx) =>
            `<button type="button" class="carousel-dot ${idx === 0 ? 'active' : ''}" data-slide="${idx}" aria-label="Go to ${escapeHTML(s.title)}" aria-selected="${idx === 0}"></button>`
        )
        .join('');
      dotsEl.querySelectorAll('.carousel-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          menuSlideIndex = Number(dot.dataset.slide);
          updateMenuCarouselPosition();
        });
      });
    }

    updateMenuCarouselPosition();
  }

  function initMenuControls() {
    const tabs = document.querySelectorAll('#menuTabs .menu-tab');
    const searchInput = document.getElementById('menuSearch');
    const prevBtn = document.getElementById('menuPrevBtn');
    const nextBtn = document.getElementById('menuNextBtn');
    const viewport = document.getElementById('menuViewport');

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        activeMenuCategory = tab.dataset.category || 'all';
        renderMenu();
      });
    });

    searchInput?.addEventListener('input', (e) => {
      menuSearchQuery = e.target.value;
      renderMenu();
    });

    prevBtn?.addEventListener('click', () => {
      if (menuSlideIndex > 0) {
        menuSlideIndex--;
        updateMenuCarouselPosition();
      }
    });

    nextBtn?.addEventListener('click', () => {
      if (menuSlideIndex < menuSlides.length - 1) {
        menuSlideIndex++;
        updateMenuCarouselPosition();
      }
    });

    // Touch swipe support on menu carousel
    if (viewport) {
      let startX = 0;
      viewport.addEventListener('touchstart', (e) => (startX = e.touches[0].clientX), { passive: true });
      viewport.addEventListener(
        'touchend',
        (e) => {
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 45) {
            if (dx < 0 && menuSlideIndex < menuSlides.length - 1) menuSlideIndex++;
            else if (dx > 0 && menuSlideIndex > 0) menuSlideIndex--;
            updateMenuCarouselPosition();
          }
        },
        { passive: true }
      );
    }

    let lastPerSlide = getMenuItemsPerSlide();
    window.addEventListener('resize', () => {
      const nextPerSlide = getMenuItemsPerSlide();
      if (nextPerSlide !== lastPerSlide) {
        lastPerSlide = nextPerSlide;
        renderMenu();
      }
    });

    renderMenu();
  }

  /* ------------------------------------------------------------------------
     2B. Compact Gallery Carousel (Left / Right Arrows + Dynamic Admin Photos)
     ------------------------------------------------------------------------ */
  let galleryController = null;

  function renderGalleryFromData() {
    const track = document.getElementById('galleryTrack');
    if (!track || !GALLERY_DATA.length) return;
    track.innerHTML = GALLERY_DATA.map(
      (item) => `
      <figure class="gallery-slide">
        <img src="${escapeHTML(item.url)}" alt="${escapeHTML(item.title)}" loading="lazy" />
        <figcaption>
          <strong>${escapeHTML(item.title)}</strong>
          <span>${escapeHTML(item.caption || '')}</span>
        </figcaption>
      </figure>
    `
    ).join('');
    if (galleryController) galleryController.rebuild();
  }

  function initGalleryCarousel() {
    const track = document.getElementById('galleryTrack');
    const viewport = document.getElementById('galleryViewport');
    const prevBtn = document.getElementById('galleryPrevBtn');
    const nextBtn = document.getElementById('galleryNextBtn');
    const counterEl = document.getElementById('galleryCounter');
    const dotsEl = document.getElementById('galleryDots');
    if (!track) return;

    let slides = Array.from(track.querySelectorAll('.gallery-slide'));
    let currentIdx = 0;

    function getVisibleCount() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 960) return 2;
      return 3;
    }

    function getMaxIndex() {
      return Math.max(0, slides.length - getVisibleCount());
    }

    function renderDots() {
      if (!dotsEl) return;
      const maxIdx = getMaxIndex();
      dotsEl.innerHTML = '';
      for (let i = 0; i <= maxIdx; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'carousel-dot' + (i === currentIdx ? ' active' : '');
        btn.setAttribute('aria-label', `Gallery position ${i + 1}`);
        btn.addEventListener('click', () => {
          currentIdx = i;
          updateGallery();
        });
        dotsEl.appendChild(btn);
      }
    }

    function updateGallery() {
      slides = Array.from(track.querySelectorAll('.gallery-slide'));
      const maxIdx = getMaxIndex();
      currentIdx = Math.max(0, Math.min(currentIdx, maxIdx));
      const slideWidth = slides[0] ? slides[0].getBoundingClientRect().width : 0;
      const gap = 16; // 1rem
      const offset = currentIdx * (slideWidth + gap);
      track.style.transform = `translateX(-${offset}px)`;

      if (counterEl) {
        counterEl.textContent = `${currentIdx + 1} / ${maxIdx + 1}`;
      }
      if (prevBtn) prevBtn.disabled = currentIdx === 0;
      if (nextBtn) nextBtn.disabled = currentIdx >= maxIdx;

      if (dotsEl) {
        dotsEl.querySelectorAll('.carousel-dot').forEach((d, i) => {
          d.classList.toggle('active', i === currentIdx);
        });
      }
    }

    function bindSlideClicks() {
      slides = Array.from(track.querySelectorAll('.gallery-slide'));
      slides.forEach((slide, idx) => {
        if (slide.dataset.zoomBound) return;
        slide.dataset.zoomBound = '1';
        slide.setAttribute('tabindex', '0');
        slide.setAttribute('role', 'button');
        const openSlideZoom = () => {
          const items = Array.from(track.querySelectorAll('.gallery-slide')).map((el) => {
            const im = el.querySelector('img');
            const st = el.querySelector('figcaption strong');
            const sp = el.querySelector('figcaption span');
            return {
              src: im ? im.getAttribute('src') : '',
              title: st ? st.textContent : 'Vandalia Lanes',
              caption: sp ? sp.textContent : ''
            };
          });
          if (typeof window.__vlOpenLightbox === 'function') {
            window.__vlOpenLightbox(items, idx);
          }
        };
        slide.addEventListener('click', openSlideZoom);
        slide.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openSlideZoom();
          }
        });
      });
    }

    function rebuild() {
      bindSlideClicks();
      currentIdx = 0;
      renderDots();
      updateGallery();
    }

    galleryController = { rebuild };

    prevBtn?.addEventListener('click', () => {
      if (currentIdx > 0) {
        currentIdx--;
        updateGallery();
      }
    });

    nextBtn?.addEventListener('click', () => {
      if (currentIdx < getMaxIndex()) {
        currentIdx++;
        updateGallery();
      }
    });

    if (viewport) {
      let startX = 0;
      viewport.addEventListener('touchstart', (e) => (startX = e.touches[0].clientX), { passive: true });
      viewport.addEventListener(
        'touchend',
        (e) => {
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 45) {
            if (dx < 0 && currentIdx < getMaxIndex()) currentIdx++;
            else if (dx > 0 && currentIdx > 0) currentIdx--;
            updateGallery();
          }
        },
        { passive: true }
      );
    }

    window.addEventListener('resize', () => {
      renderDots();
      updateGallery();
    });

    if (viewport && 'ResizeObserver' in window) {
      const ro = new ResizeObserver(() => {
        renderDots();
        updateGallery();
      });
      ro.observe(viewport);
    }

    rebuild();
  }

  /* ------------------------------------------------------------------------
     3. Bowl Time Scheduler (Live Pricing, Pre-Confirmation, Receipts & Cookies)
     ------------------------------------------------------------------------ */
  function computeBookingEstimate(lanes, duration, shoeRentals) {
    const laneRate = Number(SITE_SETTINGS.lane_rate_per_hour) || 20;
    const shoeRate = Number(SITE_SETTINGS.shoe_rental_rate) || 3;
    const m = String(duration || '').match(/(\d+)/);
    const hours = m ? Math.max(1, Math.min(12, Number(m[1]))) : 2;
    const laneCost = lanes * hours * laneRate;
    const shoeCost = Math.max(0, shoeRentals) * shoeRate;
    return {
      hours,
      laneRate,
      shoeRate,
      laneCost,
      shoeCost,
      total: laneCost + shoeCost
    };
  }

  async function loadMyActiveSchedules() {
    const listEl = document.getElementById('mySchedulesList');
    if (!listEl) return;

    if (!hasAcceptedCookies()) {
      listEl.innerHTML = `
        <p class="muted" style="margin:0 0 0.55rem;">Accept cookies to remember your info and view only your active bowling schedules here (no login needed).</p>
        <button type="button" class="btn btn-gold btn-sm" id="inlineAcceptCookiesBtn">Enable Cookies</button>
      `;
      listEl.querySelector('#inlineAcceptCookiesBtn')?.addEventListener('click', () => acceptCookiesAndRefresh());
      return;
    }

    try {
      const data = await apiFetch('/api/my-bookings');
      const bookings = data.bookings || [];
      if (!bookings.length) {
        listEl.innerHTML = `<p class="muted" style="margin:0;">You have no active upcoming appointments yet. Once you schedule one, it will show up right here.</p>`;
        return;
      }
      listEl.innerHTML = bookings
        .map(
          (b) => `
          <div class="my-schedule-item">
            <div class="my-schedule-item-top">
              <span>${escapeHTML(b.event_type)}</span>
              <span style="color:#e8be74;">$${Number(b.estimated_total || 0).toFixed(2)}</span>
            </div>
            <div class="my-schedule-item-sub">
              ${escapeHTML(formatDateNice(b.event_date))} at ${escapeHTML(b.event_time)} (${escapeHTML(b.duration)}) &bull; ${b.lanes} lane(s)
            </div>
            <div class="my-schedule-item-sub">
              Ref: <strong>${escapeHTML(b.id)}</strong> &bull; Status: ${escapeHTML(b.status)} &bull; Pay at door
            </div>
          </div>
        `
        )
        .join('');
    } catch {
      listEl.innerHTML = `<p class="muted" style="margin:0;">Your upcoming appointments booked on this device will appear here.</p>`;
    }
  }

  async function acceptCookiesAndRefresh() {
    try {
      localStorage.setItem('vl_cookie_consent', 'accepted');
    } catch {}
    try {
      await apiFetch('/api/cookies/accept', { method: 'POST', body: JSON.stringify({}) });
    } catch {}
    const banner = document.getElementById('cookieBanner');
    if (banner) banner.hidden = true;
    showToast('Cookies enabled! Your active schedules will be remembered on this device.');
    loadMyActiveSchedules();
  }

  function initCookieBanner() {
    const banner = document.getElementById('cookieBanner');
    const acceptBtn = document.getElementById('acceptCookiesBtn');
    const declineBtn = document.getElementById('declineCookiesBtn');
    if (!banner) return;

    let decision = null;
    try {
      decision = localStorage.getItem('vl_cookie_consent');
    } catch {}

    if (!decision) {
      banner.hidden = false;
    }

    acceptBtn?.addEventListener('click', () => acceptCookiesAndRefresh());
    declineBtn?.addEventListener('click', () => {
      try {
        localStorage.setItem('vl_cookie_consent', 'declined');
      } catch {}
      banner.hidden = true;
      loadMyActiveSchedules();
    });
  }

  function initScheduler() {
    const form = document.getElementById('bookingForm');
    if (!form) return;

    const eventTypeInput = document.getElementById('eventType');
    const dateInput = document.getElementById('bowlDate');
    const bowlerInput = document.getElementById('bowlerCount');
    const shoeInput = document.getElementById('shoeRentals');
    const timeInput = document.getElementById('bowlTime');
    const laneRange = document.getElementById('laneRange');
    const laneCountLabel = document.getElementById('laneCountLabel');
    const laneVisualizer = document.getElementById('laneVisualizer');
    const availStatusEl = document.getElementById('availabilityStatus');
    const durationSelect = document.getElementById('duration');
    const errorBox = document.getElementById('bookingError');
    const submitBtn = document.getElementById('bookingSubmitBtn');

    const preModal = document.getElementById('preConfirmModal');
    const preDetails = document.getElementById('preConfirmDetails');
    const editBookingBtn = document.getElementById('editBookingBtn');
    const finalConfirmBtn = document.getElementById('finalConfirmBookingBtn');
    let pendingPayload = null;
    let currentBookedLanes = 0;
    let currentRemainingLanes = 8;
    let cooldownUntil = 0;
    let cooldownTimer = null;

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const toISO = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    dateInput.min = toISO(today);
    dateInput.value = toISO(tomorrow);

    function renderLaneVisualizer(selectedCount) {
      laneVisualizer.innerHTML = '';
      for (let i = 1; i <= 8; i++) {
        const box = document.createElement('div');
        if (i <= currentBookedLanes) {
          box.className = 'lane-box booked';
          box.textContent = `L${i}`;
          box.title = `Lane ${i} already booked`;
        } else if (i <= currentBookedLanes + selectedCount) {
          box.className = 'lane-box selected';
          box.textContent = `L${i}`;
          box.title = `Lane ${i} selected`;
        } else {
          box.className = 'lane-box';
          box.textContent = `L${i}`;
          box.title = `Lane ${i} open`;
        }
        laneVisualizer.appendChild(box);
      }
      laneCountLabel.textContent =
        currentRemainingLanes === 0
          ? '0 Lanes Left'
          : `${selectedCount} ${selectedCount === 1 ? 'Lane' : 'Lanes'}`;
    }

    async function refreshLaneAvailability() {
      if (!dateInput.value) return;
      try {
        const qs = new URLSearchParams({
          date: dateInput.value,
          time: timeInput.value,
          duration: durationSelect.value
        });
        const data = await apiFetch(`/api/availability?${qs.toString()}`);
        currentBookedLanes = Number(data.booked_lanes || 0);
        currentRemainingLanes = Number(data.remaining_lanes ?? 8);

        // Update time slot capacity badges
        const slots = data.slots || {};
        form.querySelectorAll('#timeSlotGroup .time-slot').forEach((btn) => {
          const t = btn.dataset.time;
          const info = slots[t];
          if (!info) return;
          const isFull = info.remaining <= 0;
          btn.classList.toggle('slot-full', isFull);
          btn.disabled = isFull;
          btn.innerHTML = `<span>${escapeHTML(t)}</span><span class="slot-cap">${isFull ? 'Full' : info.remaining + ' left'}</span>`;
        });

        // Cap lane slider to remaining lanes (never past 8 total!)
        if (currentRemainingLanes <= 0) {
          laneRange.min = 0;
          laneRange.max = 0;
          laneRange.value = 0;
          laneRange.disabled = true;
          if (availStatusEl) {
            availStatusEl.textContent = `All 8 lanes are booked for ${timeInput.value} (${durationSelect.value}). Please pick another time or date.`;
            availStatusEl.classList.add('avail-full');
          }
        } else {
          laneRange.disabled = false;
          laneRange.min = 1;
          laneRange.max = currentRemainingLanes;
          if (Number(laneRange.value) > currentRemainingLanes) {
            laneRange.value = currentRemainingLanes;
          } else if (Number(laneRange.value) < 1) {
            laneRange.value = 1;
          }
          if (availStatusEl) {
            availStatusEl.textContent =
              currentBookedLanes > 0
                ? `${currentRemainingLanes} of 8 lanes still open for ${timeInput.value} (${currentBookedLanes} already booked)`
                : `All 8 lanes currently open for ${timeInput.value}`;
            availStatusEl.classList.remove('avail-full');
          }
        }
      } catch {
        currentBookedLanes = 0;
        currentRemainingLanes = 8;
        if (availStatusEl) {
          availStatusEl.textContent = '8 lanes total — select up to 8 lanes';
          availStatusEl.classList.remove('avail-full');
        }
      }
      renderLaneVisualizer(Number(laneRange.value));
      updateSummary();
    }

    function startAntiSpamCooldown(seconds = 60) {
      cooldownUntil = Date.now() + seconds * 1000;
      clearInterval(cooldownTimer);
      const tick = () => {
        const left = Math.ceil((cooldownUntil - Date.now()) / 1000);
        if (left <= 0) {
          clearInterval(cooldownTimer);
          submitBtn.disabled = false;
          submitBtn.textContent = 'Review & Confirm Appointment';
        } else {
          submitBtn.disabled = true;
          submitBtn.textContent = `Appointment Scheduled (Wait ${left}s to book again)`;
        }
      };
      tick();
      cooldownTimer = setInterval(tick, 1000);
    }

    function clearBookingForm() {
      document.getElementById('guestName').value = '';
      document.getElementById('guestPhone').value = '';
      document.getElementById('guestEmail').value = '';
      document.getElementById('bookingNotes').value = '';
      if (shoeInput) shoeInput.value = '0';
      bowlerInput.value = '6';
      form.querySelectorAll('input[name="foodAddon"]').forEach((cb) => {
        cb.checked = false;
      });
      laneRange.value = String(Math.min(2, Math.max(1, currentRemainingLanes || 2)));
      errorBox.textContent = '';
      pendingPayload = null;
      refreshLaneAvailability();
    }

    function updateSummary() {
      const lanes = Number(laneRange.value);
      const bowlers = Number(bowlerInput.value) || 1;
      const shoes = Math.max(0, Number(shoeInput?.value) || 0);
      const checkedFood = Array.from(form.querySelectorAll('input[name="foodAddon"]:checked')).map((el) => el.value);
      const est = computeBookingEstimate(lanes, durationSelect.value, shoes);

      document.getElementById('sumEventType').textContent = eventTypeInput.value;
      document.getElementById('sumDate').textContent = formatDateNice(dateInput.value);
      document.getElementById('sumTime').textContent = `${timeInput.value} (${durationSelect.value})`;
      document.getElementById('sumLanes').textContent = `${lanes} of 8 Lanes`;
      document.getElementById('sumBowlers').textContent = `${bowlers} ${bowlers === 1 ? 'Bowler' : 'Bowlers'} • ${shoes} Shoes`;
      document.getElementById('sumFood').textContent = checkedFood.length ? checkedFood.join(', ') : 'None selected';

      const rateDetail = document.getElementById('sumRateDetail');
      if (rateDetail) rateDetail.textContent = `$${est.laneRate.toFixed(0)}/lane/hr`;
      const laneCostEl = document.getElementById('sumLaneCost');
      if (laneCostEl) laneCostEl.textContent = `$${est.laneCost.toFixed(2)}`;
      const shoeCostEl = document.getElementById('sumShoeCost');
      if (shoeCostEl) shoeCostEl.textContent = `$${est.shoeCost.toFixed(2)}`;
      const grandEl = document.getElementById('sumGrandTotal');
      if (grandEl) grandEl.textContent = `$${est.total.toFixed(2)}`;
    }

    window.__vlUpdateBookingSummary = updateSummary;

    form.querySelectorAll('#eventTypeGroup .choice-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        form.querySelectorAll('#eventTypeGroup .choice-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        eventTypeInput.value = btn.dataset.value;
        updateSummary();
      });
    });

    form.querySelectorAll('#timeSlotGroup .time-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        form.querySelectorAll('#timeSlotGroup .time-slot').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        timeInput.value = btn.dataset.time;
        refreshLaneAvailability();
      });
    });

    laneRange.addEventListener('input', () => {
      renderLaneVisualizer(Number(laneRange.value));
      updateSummary();
    });

    [dateInput, durationSelect].filter(Boolean).forEach((el) => {
      el.addEventListener('change', refreshLaneAvailability);
    });

    [bowlerInput, shoeInput].filter(Boolean).forEach((el) => {
      el.addEventListener('input', updateSummary);
      el.addEventListener('change', updateSummary);
    });
    form.querySelectorAll('input[name="foodAddon"]').forEach((cb) => cb.addEventListener('change', updateSummary));

    renderLaneVisualizer(Number(laneRange.value));
    updateSummary();
    refreshLaneAvailability();

    // Step 1: Strict Required Validation + 8-Lane Check -> Open Pre-Booking Confirmation Review Modal
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorBox.textContent = '';

      if (Date.now() < cooldownUntil) {
        errorBox.textContent = 'Please wait a moment before scheduling another appointment.';
        return;
      }

      const guestName = document.getElementById('guestName').value.trim();
      const guestPhone = document.getElementById('guestPhone').value.trim();
      const guestEmail = document.getElementById('guestEmail').value.trim();
      const notes = document.getElementById('bookingNotes').value.trim();
      const phoneDigits = guestPhone.replace(/\D/g, '');

      if (!dateInput.value) {
        errorBox.textContent = 'Please choose your preferred bowling date.';
        return;
      }
      if (currentRemainingLanes <= 0 || Number(laneRange.value) < 1) {
        errorBox.textContent = 'All 8 lanes are booked for that time slot. Please choose another time or date.';
        return;
      }
      if (Number(laneRange.value) > currentRemainingLanes) {
        errorBox.textContent = `Only ${currentRemainingLanes} of 8 lanes remain open for that time. Please reduce your lanes.`;
        return;
      }
      if (guestName.length < 2) {
        errorBox.textContent = 'Please enter your full name (required).';
        document.getElementById('guestName').focus();
        return;
      }
      if (phoneDigits.length < 10) {
        errorBox.textContent = 'Please enter a valid 10-digit phone number (required for your text receipt).';
        document.getElementById('guestPhone').focus();
        return;
      }
      if (!guestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
        errorBox.textContent = 'Please enter a valid email address (required for your email receipt).';
        document.getElementById('guestEmail').focus();
        return;
      }

      const lanes = Number(laneRange.value);
      const bowlers = Number(bowlerInput.value) || 1;
      const shoeRentals = Math.max(0, Number(shoeInput?.value) || 0);
      const checkedFood = Array.from(form.querySelectorAll('input[name="foodAddon"]:checked')).map((el) => el.value);
      const est = computeBookingEstimate(lanes, durationSelect.value, shoeRentals);

      pendingPayload = {
        eventType: eventTypeInput.value,
        date: dateInput.value,
        time: timeInput.value,
        duration: durationSelect.value,
        lanes,
        bowlers,
        shoeRentals,
        food: checkedFood,
        guestName,
        guestPhone,
        guestEmail,
        notes,
        cookiesAccepted: hasAcceptedCookies(),
        estimate: est
      };

      const rows = [
        ['Event Type', pendingPayload.eventType],
        ['Date & Time', `${formatDateNice(pendingPayload.date)} at ${pendingPayload.time} (${pendingPayload.duration})`],
        ['Lanes & Bowlers', `${pendingPayload.lanes} lane(s) • ${pendingPayload.bowlers} bowler(s) • ${pendingPayload.shoeRentals} shoe rental(s)`],
        ['Food Interest', pendingPayload.food.length ? pendingPayload.food.join(', ') : 'None selected'],
        ['Name & Phone', `${pendingPayload.guestName} • ${pendingPayload.guestPhone}`],
        ['Email for Receipt', pendingPayload.guestEmail || 'Not provided (SMS receipt only)'],
        ['Lane Time Cost', `$${est.laneCost.toFixed(2)} (${lanes} lane x ${est.hours} hr @ $${est.laneRate.toFixed(2)})`],
        ['Shoe Rentals', `$${est.shoeCost.toFixed(2)}`],
        ['Estimated Total (Due at Door)', `$${est.total.toFixed(2)}`]
      ];
      if (pendingPayload.notes) rows.push(['Notes', pendingPayload.notes]);

      preDetails.innerHTML = rows
        .map(([k, v]) => `<div><strong>${escapeHTML(k)}:</strong> ${escapeHTML(v)}</div>`)
        .join('');
      preModal.hidden = false;
    });

    editBookingBtn?.addEventListener('click', () => {
      preModal.hidden = true;
    });
    preModal?.addEventListener('click', (e) => {
      if (e.target === preModal) preModal.hidden = true;
    });

    // Step 2: Final Confirmation -> Schedule Appointment, Clear Form, Cooldown & Send Receipts
    finalConfirmBtn?.addEventListener('click', async () => {
      if (!pendingPayload) return;
      const payload = pendingPayload;
      finalConfirmBtn.disabled = true;
      finalConfirmBtn.textContent = 'Confirming & Sending Receipt...';
      submitBtn.disabled = true;

      let bookingId = 'VL-' + Date.now().toString().slice(-6);
      let estTotal = payload.estimate.total;
      let receiptNote = 'Your receipt has been sent by email & text.';

      try {
        const res = await apiFetch('/api/bookings', { method: 'POST', body: JSON.stringify(payload) });
        bookingId = res.booking.id;
        estTotal = Number(res.booking.estimated_total ?? estTotal);
        const emailSent = res.notifications?.guest_receipt_email?.sent;
        const smsSent = res.notifications?.guest_receipt_sms?.sent;
        if (emailSent && smsSent) {
          receiptNote = `Automated receipt emailed to ${payload.guestEmail} and texted to ${payload.guestPhone}.`;
        } else if (emailSent) {
          receiptNote = `Automated receipt emailed to ${payload.guestEmail}. (Text alerts activate once SMS is connected in staff settings.)`;
        } else {
          receiptNote = `Your receipt is saved below. (Automated email/text delivery activates as soon as the alley connects its email/SMS provider in staff settings.)`;
        }
      } catch (err) {
        finalConfirmBtn.disabled = false;
        finalConfirmBtn.textContent = 'Confirm & Schedule';
        submitBtn.disabled = false;
        preModal.hidden = true;
        errorBox.textContent = err.message || 'Unable to schedule that time slot. Please check availability and try again.';
        refreshLaneAvailability();
        return;
      } finally {
        finalConfirmBtn.disabled = false;
        finalConfirmBtn.textContent = 'Confirm & Schedule';
        preModal.hidden = true;
      }

      // Clear all scheduling inputs & start anti-spam cooldown!
      clearBookingForm();
      startAntiSpamCooldown(60);

      const mailSubject = encodeURIComponent(`Vandalia Lanes Receipt (${bookingId}) - ${payload.eventType} on ${formatDateNice(payload.date)}`);
      const mailBody = encodeURIComponent(
        [
          `Vandalia Lanes Booking Receipt`,
          `Reference: ${bookingId}`,
          `Event: ${payload.eventType}`,
          `When: ${formatDateNice(payload.date)} at ${payload.time} (${payload.duration})`,
          `Lanes: ${payload.lanes} | Bowlers: ${payload.bowlers} | Shoes: ${payload.shoeRentals}`,
          `Estimated Total Due at the Door: $${estTotal.toFixed(2)}`,
          `Please pay right when you walk in the door for your scheduled appointment.`,
          `Guest: ${payload.guestName} | ${payload.guestPhone}`
        ].join('\n')
      );

      openConfirmModal({
        title: 'Appointment Confirmed!',
        body: `Thank you, ${payload.guestName}! ${receiptNote} Remember: please pay right when you walk in the door for your scheduled appointment.`,
        details: [
          ['Confirmation #', bookingId],
          ['Event', payload.eventType],
          ['When', `${formatDateNice(payload.date)} at ${payload.time} (${payload.duration})`],
          ['Group', `${payload.lanes} lane(s) • ${payload.bowlers} bowler(s) • ${payload.shoeRentals} shoe rental(s)`],
          ['Est. Total (Pay at Door)', `$${estTotal.toFixed(2)}`],
          ['Guest Contact', `${payload.guestPhone} • ${payload.guestEmail}`]
        ],
        mailtoHref: `mailto:${SITE_SETTINGS.company_email || FALLBACK_EMAIL}?subject=${mailSubject}&body=${mailBody}`
      });

      showToast(`Appointment ${bookingId} confirmed!`);
      loadMyActiveSchedules();
    });

    loadMyActiveSchedules();
  }

  /* ------------------------------------------------------------------------
     4. Auto-Updating Google Reviews & Guest Reviews
     ------------------------------------------------------------------------ */
  let activeReviewFilter = 'all';

  function renderReviews() {
    const grid = document.getElementById('reviewsGrid');
    const avgEl = document.getElementById('avgRating');
    const starsEl = document.getElementById('avgStars');
    const countEl = document.getElementById('reviewCountLabel');
    const syncEl = document.getElementById('googleSyncStatus');
    const gLink = document.getElementById('googleReviewsLink');
    if (!grid) return;

    const googleReviews = REVIEWS_STATE.google?.reviews || [];
    const guestReviews = REVIEWS_STATE.guest_reviews || [];
    const combined = [...googleReviews, ...guestReviews];

    const displayAvg =
      REVIEWS_STATE.google?.rating ||
      combined.reduce((sum, r) => sum + Number(r.rating || 5), 0) / Math.max(combined.length, 1);

    const displayCount = REVIEWS_STATE.google?.total_ratings || combined.length;

    if (avgEl) avgEl.textContent = Number(displayAvg).toFixed(1);
    if (starsEl) {
      const full = Math.round(displayAvg);
      starsEl.textContent = '★'.repeat(full) + '☆'.repeat(5 - full);
    }
    if (countEl) {
      countEl.textContent = REVIEWS_STATE.google?.total_ratings
        ? `Based on ${displayCount} Google reviews`
        : `Based on ${displayCount} reviews`;
    }
    if (syncEl) {
      if (REVIEWS_STATE.google?.configured && googleReviews.length) {
        syncEl.textContent = 'Auto-Synced with Google Reviews';
      } else {
        syncEl.textContent = 'Google Reviews Auto-Sync Ready';
      }
    }
    if (gLink && REVIEWS_STATE.google?.google_url) {
      gLink.href = REVIEWS_STATE.google.google_url;
    }

    const filtered =
      activeReviewFilter === 'all'
        ? combined
        : activeReviewFilter === 'Google Review'
        ? combined.filter((r) => r.source === 'google' || r.category === 'Google Review')
        : combined.filter((r) => r.category === activeReviewFilter);

    if (!filtered.length) {
      grid.innerHTML = `<div class="menu-empty"><p>No reviews in this category yet. Click <strong>Write a Review</strong> or view our Google page!</p></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((rev) => {
        const rating = Math.min(5, Math.max(1, Number(rev.rating) || 5));
        const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
        const isGoogle = rev.source === 'google';
        return `
          <article class="review-card">
            <div>
              <div class="review-card-top">
                <span class="review-stars" aria-label="${rating} out of 5 stars">${stars}</span>
                <span class="review-tag ${isGoogle ? 'review-source-google' : ''}">${isGoogle ? 'Google Review' : escapeHTML(rev.category)}</span>
              </div>
              <p class="review-quote" style="margin-top: 0.75rem;">&ldquo;${escapeHTML(rev.text)}&rdquo;</p>
            </div>
            <div class="review-author">
              <strong>${escapeHTML(rev.name)}</strong>
              <span>${escapeHTML(rev.date_label || rev.date || '')}</span>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function loadReviews() {
    try {
      const data = await apiFetch('/api/reviews');
      REVIEWS_STATE = data;
      renderReviews();
    } catch {
      renderReviews();
    }
  }

  function initReviews() {
    const toggleBtn = document.getElementById('toggleReviewFormBtn');
    const panel = document.getElementById('reviewFormPanel');
    const closeBtn = document.getElementById('closeReviewFormBtn');
    const cancelBtn = document.getElementById('cancelReviewBtn');
    const form = document.getElementById('reviewForm');
    const starBtns = document.querySelectorAll('#starPicker .star-btn');
    const ratingInput = document.getElementById('reviewRating');
    const errorBox = document.getElementById('reviewError');

    const setPanelOpen = (open) => {
      panel.hidden = !open;
      if (open) document.getElementById('reviewerName').focus();
    };

    toggleBtn?.addEventListener('click', () => setPanelOpen(panel.hidden));
    closeBtn?.addEventListener('click', () => setPanelOpen(false));
    cancelBtn?.addEventListener('click', () => setPanelOpen(false));

    const highlightStars = (val) => {
      starBtns.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.rating) <= val));
    };

    starBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.rating);
        ratingInput.value = val;
        highlightStars(val);
      });
    });

    document.querySelectorAll('#reviewFilters .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#reviewFilters .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        activeReviewFilter = chip.dataset.filter || 'all';
        renderReviews();
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.textContent = '';

      const name = document.getElementById('reviewerName').value.trim();
      const category = document.getElementById('reviewCategory').value;
      const rating = Number(ratingInput.value) || 5;
      const text = document.getElementById('reviewText').value.trim();

      if (!name) {
        errorBox.textContent = 'Please enter your name.';
        return;
      }
      if (text.length < 8) {
        errorBox.textContent = 'Please write a short comment (at least 8 characters).';
        return;
      }

      try {
        const res = await apiFetch('/api/reviews', {
          method: 'POST',
          body: JSON.stringify({ name, category, rating, text })
        });
        REVIEWS_STATE.guest_reviews = [res.review, ...(REVIEWS_STATE.guest_reviews || [])];
      } catch {
        REVIEWS_STATE.guest_reviews.unshift({
          name,
          category,
          rating,
          text,
          date_label: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          source: 'website'
        });
      }

      form.reset();
      ratingInput.value = 5;
      highlightStars(5);
      setPanelOpen(false);
      activeReviewFilter = 'all';
      document.querySelectorAll('#reviewFilters .filter-chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.filter === 'all');
      });
      renderReviews();
      showToast('Thank you! Your review has been posted.');
    });

    loadReviews();
    // Auto-refresh Google Reviews every 5 minutes while page is open
    setInterval(loadReviews, 5 * 60 * 1000);
  }

  /* ------------------------------------------------------------------------
     5. Contact Form
     ------------------------------------------------------------------------ */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    const errorBox = document.getElementById('contactError');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.textContent = '';

      const name = document.getElementById('contactName').value.trim();
      const contact = document.getElementById('contactEmail').value.trim();
      const topic = document.getElementById('contactTopic').value;
      const message = document.getElementById('contactMessage').value.trim();

      if (!name || !contact || !message) {
        errorBox.textContent = 'Please fill out your name, email or phone, and message.';
        return;
      }

      try {
        await apiFetch('/api/contact', {
          method: 'POST',
          body: JSON.stringify({ name, contact, topic, message })
        });
      } catch {
        // Offline fallback
      }

      const mailSubject = encodeURIComponent(`Vandalia Lanes Website Inquiry: ${topic}`);
      const mailBody = encodeURIComponent(`Name: ${name}\nContact: ${contact}\nTopic: ${topic}\n\nMessage:\n${message}`);

      openConfirmModal({
        title: 'Message Sent!',
        body: `Thanks for reaching out, ${name}! Your message has been saved for the Vandalia Lanes team.`,
        details: [
          ['Topic', topic],
          ['From', `${name} (${contact})`],
          ['Message', message]
        ],
        mailtoHref: `mailto:${SITE_SETTINGS.company_email || FALLBACK_EMAIL}?subject=${mailSubject}&body=${mailBody}`
      });

      form.reset();
      showToast('Message delivered to Vandalia Lanes!');
    });
  }

  /* ------------------------------------------------------------------------
     6. Modals (Confirmation + Google Maps & Apple Maps Chooser)
     ------------------------------------------------------------------------ */
  function openConfirmModal({ title, body, details, mailtoHref }) {
    const modal = document.getElementById('confirmModal');
    if (!modal) return;
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').textContent = body;
    document.getElementById('modalDetails').innerHTML = details
      .map(([k, v]) => `<div><strong>${escapeHTML(k)}:</strong> ${escapeHTML(v)}</div>`)
      .join('');
    document.getElementById('modalMailtoBtn').href = mailtoHref;
    modal.hidden = false;
  }

  function initModals() {
    const confirmModal = document.getElementById('confirmModal');
    const closeConfirmBtn = document.getElementById('closeModalBtn');
    const mapsModal = document.getElementById('mapsModal');
    const closeMapsBtn = document.getElementById('closeMapsModalBtn');

    closeConfirmBtn?.addEventListener('click', () => (confirmModal.hidden = true));
    confirmModal?.addEventListener('click', (e) => {
      if (e.target === confirmModal) confirmModal.hidden = true;
    });

    const openMaps = () => {
      if (mapsModal) mapsModal.hidden = false;
    };

    document.querySelectorAll('[data-open-maps]').forEach((el) => {
      el.addEventListener('click', openMaps);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMaps();
        }
      });
    });

    closeMapsBtn?.addEventListener('click', () => (mapsModal.hidden = true));
    mapsModal?.addEventListener('click', (e) => {
      if (e.target === mapsModal) mapsModal.hidden = true;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const lightbox = document.getElementById('imageLightboxModal');
        if (lightbox && !lightbox.hidden) {
          lightbox.hidden = true;
          document.body.style.overflow = '';
          return;
        }
        const preModal = document.getElementById('preConfirmModal');
        if (preModal && !preModal.hidden) preModal.hidden = true;
        if (confirmModal && !confirmModal.hidden) confirmModal.hidden = true;
        if (mapsModal && !mapsModal.hidden) mapsModal.hidden = true;
      }
    });
  }

  /* ------------------------------------------------------------------------
     6B. Full-Screen Image Zoom Lightbox (Food Menu & Individual Photos)
     ------------------------------------------------------------------------ */
  function initImageLightbox() {
    const modal = document.getElementById('imageLightboxModal');
    const imgEl = document.getElementById('lightboxImg');
    const viewport = document.getElementById('lightboxViewport');
    const titleEl = document.getElementById('lightboxTitle');
    const captionEl = document.getElementById('lightboxCaption');
    const zoomLabel = document.getElementById('lightboxZoomLabel');
    const zoomInBtn = document.getElementById('lightboxZoomInBtn');
    const zoomOutBtn = document.getElementById('lightboxZoomOutBtn');
    const resetBtn = document.getElementById('lightboxResetBtn');
    const closeBtn = document.getElementById('lightboxCloseBtn');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const fillerCard = document.getElementById('lightboxFillerCard');
    const fillerIcon = document.getElementById('lightboxFillerIcon');
    const fillerTitle = document.getElementById('lightboxFillerTitle');
    const fillerDesc = document.getElementById('lightboxFillerDesc');
    const hintEl = document.getElementById('lightboxHint');
    if (!modal || !imgEl) return;

    let items = [];
    let currentIdx = 0;
    let zoom = 1;

    function applyZoom(nextZoom) {
      zoom = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
      imgEl.style.transform = `scale(${zoom})`;
      if (zoomLabel) zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
      if (viewport) viewport.classList.toggle('is-zoomed', zoom > 1);
    }

    function renderCurrent() {
      const item = items[currentIdx];
      if (!item) return;
      applyZoom(1);

      if (titleEl) titleEl.textContent = item.title || 'Photo Preview';
      if (captionEl) captionEl.textContent = item.caption || '';

      if (item.src) {
        imgEl.hidden = false;
        imgEl.src = item.src;
        imgEl.alt = item.title || 'Vandalia Lanes photo';
        if (fillerCard) fillerCard.hidden = true;
        if (hintEl) hintEl.textContent = 'Tap or click photo to zoom • Drag or scroll to pan when zoomed in';
      } else {
        imgEl.hidden = true;
        imgEl.src = '';
        if (fillerCard) {
          fillerCard.hidden = false;
          if (fillerIcon) fillerIcon.textContent = item.icon || '🍽️';
          if (fillerTitle) fillerTitle.textContent = item.title || '';
          if (fillerDesc) fillerDesc.textContent = item.caption || 'No photo added for this item yet.';
        }
        if (hintEl) hintEl.textContent = 'Use arrows to browse menu items';
      }

      const multi = items.length > 1;
      if (prevBtn) prevBtn.style.display = multi ? 'grid' : 'none';
      if (nextBtn) nextBtn.style.display = multi ? 'grid' : 'none';
    }

    function openLightbox(list, startIndex = 0) {
      items = Array.isArray(list) ? list : [list];
      currentIdx = Math.max(0, Math.min(startIndex, items.length - 1));
      renderCurrent();
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    window.__vlOpenLightbox = openLightbox;

    zoomInBtn?.addEventListener('click', () => applyZoom(zoom + 0.5));
    zoomOutBtn?.addEventListener('click', () => applyZoom(zoom - 0.5));
    resetBtn?.addEventListener('click', () => applyZoom(1));
    closeBtn?.addEventListener('click', closeLightbox);

    imgEl.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(zoom > 1 ? 1 : 2);
    });

    prevBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      currentIdx = (currentIdx - 1 + items.length) % items.length;
      renderCurrent();
    });

    nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      currentIdx = (currentIdx + 1) % items.length;
      renderCurrent();
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target === viewport) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'ArrowLeft' && items.length > 1) {
        currentIdx = (currentIdx - 1 + items.length) % items.length;
        renderCurrent();
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        currentIdx = (currentIdx + 1) % items.length;
        renderCurrent();
      } else if (e.key === '+' || e.key === '=') {
        applyZoom(zoom + 0.5);
      } else if (e.key === '-') {
        applyZoom(zoom - 0.5);
      }
    });

    // Delegate click/keyboard for all individual zoomable photos (Hero, About, Announcements)
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('.zoomable-trigger');
      if (!trigger) return;
      const src = trigger.dataset.zoomSrc || trigger.getAttribute('src');
      if (!src) return;
      openLightbox(
        [{ src, title: trigger.dataset.zoomTitle || 'Vandalia Lanes', caption: trigger.dataset.zoomCaption || '' }],
        0
      );
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const trigger = e.target.closest('.zoomable-trigger');
      if (!trigger) return;
      e.preventDefault();
      const src = trigger.dataset.zoomSrc || trigger.getAttribute('src');
      if (!src) return;
      openLightbox(
        [{ src, title: trigger.dataset.zoomTitle || 'Vandalia Lanes', caption: trigger.dataset.zoomCaption || '' }],
        0
      );
    });
  }

  /* ------------------------------------------------------------------------
     7. Bidirectional Smooth Scroll Transitions (Up & Down) + Navigation
     ------------------------------------------------------------------------ */
  function initUIEffects() {
    const header = document.getElementById('siteHeader');
    const menuToggle = document.getElementById('menuToggle');
    const mobileNav = document.getElementById('mobileNav');
    const yearEl = document.getElementById('currentYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    let lastScrollY = window.scrollY;
    let scrollDir = 'down';

    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        scrollDir = y >= lastScrollY ? 'down' : 'up';
        lastScrollY = y;
        header?.classList.toggle('scrolled', y > 24);
      },
      { passive: true }
    );
    header?.classList.toggle('scrolled', window.scrollY > 24);

    if (menuToggle && mobileNav) {
      menuToggle.addEventListener('click', () => {
        const isOpen = mobileNav.classList.toggle('open');
        menuToggle.classList.toggle('open', isOpen);
        menuToggle.setAttribute('aria-expanded', String(isOpen));
      });
      mobileNav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', (e) => {
          const href = link.getAttribute('href');
          mobileNav.classList.remove('open');
          menuToggle.classList.remove('open');
          menuToggle.setAttribute('aria-expanded', 'false');
          if (href && href.startsWith('#')) {
            const target = document.querySelector(href);
            if (target) {
              e.preventDefault();
              setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
            }
          }
        });
      });
    }

    // Smooth bidirectional reveal: smoothly enters both scrolling down AND scrolling up
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const el = entry.target;
            if (entry.isIntersecting) {
              el.classList.add('visible');
            } else {
              el.classList.remove('visible');
              if (entry.boundingClientRect.top < 0) {
                el.classList.add('reveal-from-top');
              } else {
                el.classList.remove('reveal-from-top');
              }
            }
          });
        },
        { threshold: 0.01, rootMargin: '18px 0px 18px 0px' }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('visible'));
    }

    // Highlight Today's Operating Hours row automatically
    const day = new Date().getDay(); // 0=Sun, 1..4=Mon-Thu, 5..6=Fri-Sat
    const todayRowId = day === 0 ? 'hoursRowSun' : day >= 5 ? 'hoursRowFriSat' : 'hoursRowMonThu';
    const todayRow = document.getElementById(todayRowId);
    if (todayRow) {
      todayRow.classList.add('today-row');
      const labelSpan = todayRow.querySelector('span');
      if (labelSpan && !labelSpan.querySelector('.today-badge')) {
        labelSpan.insertAdjacentHTML('beforeend', '<span class="today-badge">Today</span>');
      }
    }

    // Back-to-Top Floating Button
    const backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn) {
      const toggleTopBtn = () => {
        backToTopBtn.hidden = window.scrollY < 450;
      };
      window.addEventListener('scroll', toggleTopBtn, { passive: true });
      toggleTopBtn();
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Active nav link highlight
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-desktop .nav-link');
    if ('IntersectionObserver' in window && sections.length && navLinks.length) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('id');
              navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
            }
          });
        },
        { rootMargin: '-35% 0px -55% 0px' }
      );
      sections.forEach((sec) => navObserver.observe(sec));
    }
  }

  /* ------------------------------------------------------------------------
     8. Hidden Admin Mode (Injected ONLY When Logged In via /admin-login)
     ------------------------------------------------------------------------ */
  let adminData = { active: [], archived: [], settings: {}, menu: [], gallery: [], announcements: [], messages: [], logs: [] };
  let activeAdminTab = 'announcements';

  async function initHiddenAdminMode() {
    let auth;
    try {
      auth = await apiFetch('/api/admin/me');
    } catch {
      return;
    }
    if (!auth || !auth.authenticated) return;

    // Inject floating Admin Dock + Slide-over Command Center (invisible to normal visitors)
    const dock = document.createElement('div');
    dock.className = 'admin-dock';
    dock.innerHTML = `
      <span class="admin-dock-badge">Admin Mode</span>
      <button type="button" class="admin-dock-btn" data-admin-open="announcements">Announcements</button>
      <button type="button" class="admin-dock-btn" data-admin-open="gallery">Photos</button>
      <button type="button" class="admin-dock-btn" data-admin-open="menu">Menu</button>
      <button type="button" class="admin-dock-btn" data-admin-open="active">Events</button>
      <button type="button" class="admin-dock-btn" data-admin-open="site">Edit Site</button>
      <button type="button" class="admin-dock-btn" data-admin-open="settings">Settings</button>
      <button type="button" class="admin-dock-btn admin-dock-btn-danger" id="adminLogoutBtn">Sign Out</button>
    `;
    document.body.appendChild(dock);

    const drawerBackdrop = document.createElement('div');
    drawerBackdrop.className = 'admin-drawer-backdrop';
    drawerBackdrop.hidden = true;
    drawerBackdrop.innerHTML = `
      <div class="admin-drawer" role="dialog" aria-modal="true" aria-label="Vandalia Lanes Admin Panel">
        <div class="admin-drawer-head">
          <div>
            <span class="eyebrow-sm">Vandalia Lanes Owner Dashboard</span>
            <h3 style="margin:0;color:#fff;">Admin Command Center</h3>
          </div>
          <button type="button" class="close-btn" id="closeAdminDrawer" aria-label="Close Admin Panel" style="color:#fff;background:rgba(255,255,255,0.14);">&times;</button>
        </div>
        <div class="admin-drawer-tabs" id="adminTabs">
          <button type="button" class="admin-tab active" data-tab="announcements">Announcements</button>
          <button type="button" class="admin-tab" data-tab="gallery">Photo Gallery</button>
          <button type="button" class="admin-tab" data-tab="menu">Menu Editor</button>
          <button type="button" class="admin-tab" data-tab="active">Active Events</button>
          <button type="button" class="admin-tab" data-tab="archived">Archived</button>
          <button type="button" class="admin-tab" data-tab="site">Site &amp; Coming Soon</button>
          <button type="button" class="admin-tab" data-tab="inbox">Messages</button>
          <button type="button" class="admin-tab" data-tab="settings">Settings &amp; Password</button>
        </div>
        <div class="admin-drawer-body" id="adminDrawerBody">Loading...</div>
      </div>
    `;
    document.body.appendChild(drawerBackdrop);

    async function refreshAdminData() {
      const [ev, st, ms, lg, an] = await Promise.all([
        apiFetch('/api/admin/events'),
        apiFetch('/api/admin/settings'),
        apiFetch('/api/admin/messages'),
        apiFetch('/api/admin/notifications'),
        apiFetch('/api/admin/announcements')
      ]);
      adminData.active = ev.active || [];
      adminData.archived = ev.archived || [];
      adminData.settings = st.settings || {};
      adminData.menu = st.menu || MENU_DATA;
      adminData.gallery = st.gallery || GALLERY_DATA;
      adminData.announcements = an.announcements || [];
      adminData.messages = ms.messages || [];
      adminData.logs = lg.logs || [];
      renderAdminTab();
    }

    function openDrawer(tabName) {
      activeAdminTab = tabName || 'active';
      drawerBackdrop.hidden = false;
      drawerBackdrop.querySelectorAll('.admin-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.tab === activeAdminTab);
      });
      refreshAdminData();
    }

    dock.querySelectorAll('[data-admin-open]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.adminOpen));
    });

    dock.querySelector('#adminLogoutBtn').addEventListener('click', async () => {
      await apiFetch('/api/admin/logout', { method: 'POST' });
      window.location.reload();
    });

    drawerBackdrop.querySelector('#closeAdminDrawer').addEventListener('click', () => {
      drawerBackdrop.hidden = true;
    });
    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) drawerBackdrop.hidden = true;
    });

    drawerBackdrop.querySelectorAll('.admin-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeAdminTab = tab.dataset.tab;
        drawerBackdrop.querySelectorAll('.admin-tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderAdminTab();
      });
    });

    function renderEventCards(events, isArchived) {
      if (!events.length) {
        return `<div class="admin-card"><p style="margin:0;color:#637387;">No ${isArchived ? 'archived' : 'active'} events yet.</p></div>`;
      }
      return events
        .map((ev) => {
          const badgeClass =
            ev.status === 'Confirmed'
              ? 'admin-badge-confirmed'
              : ev.status === 'Cancelled'
              ? 'admin-badge-cancelled'
              : 'admin-badge-pending';
          const foodStr = ev.food && ev.food.length ? ev.food.join(', ') : 'None';
          return `
            <div class="admin-card">
              <div class="admin-card-top">
                <div>
                  <strong>${escapeHTML(ev.event_type)}</strong> &mdash; <span style="color:#637387;font-size:0.84rem;">${escapeHTML(ev.id)}</span>
                  <div style="font-size:0.88rem;margin-top:2px;">
                    <strong>${escapeHTML(formatDateNice(ev.event_date))}</strong> at <strong>${escapeHTML(ev.event_time)}</strong> (${escapeHTML(ev.duration)}) &bull; ${ev.lanes} lane(s), ${ev.bowlers} bowler(s)
                  </div>
                </div>
                <span class="admin-badge ${badgeClass}">${escapeHTML(ev.status)}</span>
              </div>
              <div style="font-size:0.86rem;color:#3c4a5b;">
                <div><strong>Guest:</strong> ${escapeHTML(ev.guest_name)} &bull; <a href="tel:${escapeHTML(ev.guest_phone)}" style="color:#c82828;font-weight:700;">${escapeHTML(ev.guest_phone)}</a> ${ev.guest_email ? '&bull; ' + escapeHTML(ev.guest_email) : ''}</div>
                <div><strong>Food Interest:</strong> ${escapeHTML(foodStr)}</div>
                ${ev.notes ? `<div><strong>Guest Notes:</strong> ${escapeHTML(ev.notes)}</div>` : ''}
                ${ev.admin_notes ? `<div><strong>Admin Notes:</strong> ${escapeHTML(ev.admin_notes)}</div>` : ''}
                ${isArchived ? `<div style="margin-top:4px;font-size:0.78rem;color:#637387;">Archived: ${escapeHTML(ev.archived_at)} (${escapeHTML(ev.archived_reason)})</div>` : ''}
              </div>
              <div class="admin-actions-row">
                ${
                  !isArchived
                    ? `
                      <button type="button" class="admin-mini-btn" data-ev-status="${escapeHTML(ev.id)}" data-val="Confirmed">Mark Confirmed</button>
                      <button type="button" class="admin-mini-btn" data-ev-status="${escapeHTML(ev.id)}" data-val="Cancelled">Cancel</button>
                      <button type="button" class="admin-mini-btn" data-ev-note="${escapeHTML(ev.id)}">Add Note</button>
                      <button type="button" class="admin-mini-btn" data-ev-archive="${escapeHTML(ev.id)}">Move to Archive</button>
                    `
                    : `
                      <button type="button" class="admin-mini-btn" data-ev-restore="${escapeHTML(ev.id)}">Restore to Active</button>
                    `
                }
                <button type="button" class="admin-mini-btn admin-mini-btn-danger" data-ev-delete="${escapeHTML(ev.id)}">Delete</button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    function exportArchivedCSV() {
      const headers = ['ID', 'Status', 'Event Type', 'Date', 'Time', 'Duration', 'Lanes', 'Bowlers', 'Guest', 'Phone', 'Email', 'Food', 'Notes', 'Archived At', 'Reason'];
      const rows = adminData.archived.map((e) => [
        e.id, e.status, e.event_type, e.event_date, e.event_time, e.duration, e.lanes, e.bowlers,
        e.guest_name, e.guest_phone, e.guest_email, (e.food || []).join('; '), e.notes, e.archived_at, e.archived_reason
      ]);
      const csv = [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vandalia-lanes-archived-events.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    function renderAdminTab() {
      const body = drawerBackdrop.querySelector('#adminDrawerBody');
      if (!body) return;

      if (activeAdminTab === 'announcements') {
        body.innerHTML = `
          <form id="adminAnnouncementForm" class="admin-card">
            <h3 style="margin-bottom:0.55rem;">Post a New Announcement</h3>
            <div style="font-size:0.78rem;color:#637387;margin-bottom:0.45rem;">Quick Templates (tap to pre-fill):</div>
            <div class="admin-templates-bar">
              <button type="button" class="admin-mini-btn" data-ann-tpl="fish">Friday Fish Fry</button>
              <button type="button" class="admin-mini-btn" data-ann-tpl="closure">Temporary Closure</button>
              <button type="button" class="admin-mini-btn" data-ann-tpl="breakfast">Weekend Breakfast</button>
              <button type="button" class="admin-mini-btn" data-ann-tpl="party">Private Party Booking</button>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Announcement Type</label>
                <select name="type" id="annTypeSelect" class="form-input form-input-light">
                  <option value="New Food / Special">New Food / Special</option>
                  <option value="Temporary Closure / Hours">Temporary Closure / Hours Update</option>
                  <option value="Event / League Night">Event / League Night</option>
                  <option value="General Announcement">General Announcement</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Style / Priority</label>
                <select name="priority" id="annPrioritySelect" class="form-input form-input-light">
                  <option value="featured" selected>Exciting Gold Spotlight</option>
                  <option value="urgent">Urgent Alert (Red Highlight + Pin First)</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Show On Website For</label>
                <select name="durationHours" id="annDurationSelect" class="form-input form-input-light">
                  <option value="24">24 Hours</option>
                  <option value="72" selected>3 Days</option>
                  <option value="168">7 Days</option>
                  <option value="336">14 Days</option>
                  <option value="custom">Custom End Date &amp; Time</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Action Button</label>
                <select name="ctaType" id="annCtaSelect" class="form-input form-input-light">
                  <option value="auto" selected>Smart Default</option>
                  <option value="menu">Explore Menu</option>
                  <option value="hours">See Operating Hours</option>
                  <option value="call">Call (573) 828-7731</option>
                  <option value="maps">Get Directions</option>
                  <option value="gallery">View Photos</option>
                  <option value="none">No Button</option>
                </select>
              </div>
            </div>
            <div class="form-group" id="annCustomExpireWrap" hidden>
              <label class="form-label">Custom Expiration Date &amp; Time</label>
              <input type="datetime-local" name="expiresAt" class="form-input form-input-light" />
            </div>
            <div id="annClosureFields" hidden>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Affected Day(s) / Dates</label>
                  <input type="text" name="affectedDates" class="form-input form-input-light" placeholder="e.g., Friday Dec 11 or Dec 24-26" />
                </div>
                <div class="form-group">
                  <label class="form-label">New Schedule or Closure</label>
                  <input type="text" name="adjustedHours" class="form-input form-input-light" placeholder="e.g., Closed All Day or Open 2 PM - 8 PM" />
                </div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Headline / Title *</label>
              <input type="text" name="title" class="form-input form-input-light" placeholder="e.g., New Loaded Nachos This Weekend! or Closed This Tuesday" required />
            </div>
            <div class="form-group">
              <label class="form-label">Announcement Message *</label>
              <textarea rows="3" name="message" class="form-input form-input-light" placeholder="Write your message for visitors..." required></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Include an Image (Optional)</label>
              <input type="file" id="annImageFile" accept="image/*" class="form-input form-input-light" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Publish Announcement</button>
          </form>

          <h3 style="margin:1.2rem 0 0.75rem;">Current &amp; Past Announcements (${adminData.announcements.length})</h3>
          ${
            adminData.announcements.length
              ? adminData.announcements
                  .map(
                    (a) => `
                    <div class="admin-card">
                      <div class="admin-card-top">
                        <div>
                          <strong>${escapeHTML(a.title)}</strong>
                          <span class="admin-badge" style="margin-left:0.4rem;">${escapeHTML(a.type)}</span>
                        </div>
                        <span class="admin-badge ${a.active ? 'admin-badge-confirmed' : 'admin-badge-cancelled'}">${a.active ? 'Live' : 'Expired'}</span>
                      </div>
                      <p style="margin:0 0 0.45rem;font-size:0.88rem;">${escapeHTML(a.message)}</p>
                      ${a.affected_dates || a.adjusted_hours ? `<div style="font-size:0.82rem;color:#c82828;font-weight:700;">${escapeHTML(a.affected_dates)} ${a.adjusted_hours ? '— ' + escapeHTML(a.adjusted_hours) : ''}</div>` : ''}
                      <div style="font-size:0.76rem;color:#637387;margin-top:0.35rem;">Expires: ${escapeHTML(a.expires_at)}</div>
                      <div class="admin-actions-row">
                        <button type="button" class="admin-mini-btn admin-mini-btn-danger" data-ann-del="${escapeHTML(a.id)}">Remove</button>
                      </div>
                    </div>
                  `
                  )
                  .join('')
              : `<div class="admin-card"><p style="margin:0;color:#637387;">No announcements posted yet.</p></div>`
          }
        `;
      } else if (activeAdminTab === 'gallery') {
        body.innerHTML = `
          <form id="adminAddGalleryForm" class="admin-card">
            <h3 style="margin-bottom:0.85rem;">Add Photo to Website Gallery</h3>
            <div class="form-group">
              <label class="form-label">Choose Photo *</label>
              <input type="file" id="newGalleryFile" accept="image/*" class="form-input form-input-light" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Photo Title *</label>
                <input type="text" name="title" class="form-input form-input-light" placeholder="e.g., Friday Night Fish Fry" required />
              </div>
              <div class="form-group">
                <label class="form-label">Short Caption (Optional)</label>
                <input type="text" name="caption" class="form-input form-input-light" placeholder="e.g., Freshly cooked every Friday" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add Photo to Gallery</button>
          </form>
          <h3 style="margin:1.2rem 0 0.75rem;">Current Gallery Photos (${adminData.gallery.length})</h3>
          ${adminData.gallery
            .map(
              (g, idx) => `
              <div class="admin-card" style="display:flex;align-items:center;justify-content:space-between;gap:0.85rem;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <img src="${escapeHTML(g.url)}" alt="" style="width:56px;height:42px;border-radius:8px;object-fit:cover;" />
                  <div>
                    <strong>${escapeHTML(g.title)}</strong>
                    <div style="font-size:0.8rem;color:#637387;">${escapeHTML(g.caption || '')}</div>
                  </div>
                </div>
                <button type="button" class="admin-mini-btn admin-mini-btn-danger" data-gal-del="${idx}">Remove</button>
              </div>
            `
            )
            .join('')}
        `;
      } else if (activeAdminTab === 'active') {
        body.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
            <div><strong>Active Scheduled Events (${adminData.active.length})</strong><div style="font-size:0.8rem;color:#637387;">Past events automatically move to Archived History once finished.</div></div>
            <button type="button" class="admin-mini-btn" id="refreshEvBtn">Refresh</button>
          </div>
          ${renderEventCards(adminData.active, false)}
        `;
      } else if (activeAdminTab === 'archived') {
        body.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
            <div><strong>Archived Events History (${adminData.archived.length})</strong><div style="font-size:0.8rem;color:#637387;">Completed &amp; archived appointments kept safely on record.</div></div>
            <button type="button" class="admin-mini-btn" id="exportCsvBtn">Export CSV</button>
          </div>
          ${renderEventCards(adminData.archived, true)}
        `;
      } else if (activeAdminTab === 'site') {
        const s = adminData.settings;
        body.innerHTML = `
          <form id="adminSiteForm" class="admin-card">
            <h3 style="margin-bottom:1rem;">Edit Website Text, Hours &amp; Owners Bio</h3>
            <div class="form-group">
              <label class="form-label">Top Status Banner</label>
              <input type="text" class="form-input form-input-light" name="status_banner" value="${escapeHTML(s.status_banner || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Booking / Operating Notice</label>
              <textarea rows="2" class="form-input form-input-light" name="booking_notice">${escapeHTML(s.booking_notice || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Specials Banner Title</label>
              <input type="text" class="form-input form-input-light" name="special_banner_title" value="${escapeHTML(s.special_banner_title || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Specials Banner Description</label>
              <textarea rows="2" class="form-input form-input-light" name="special_banner_desc">${escapeHTML(s.special_banner_desc || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Owners Section Heading</label>
              <input type="text" class="form-input form-input-light" name="owners_title" value="${escapeHTML(s.owners_title || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">About the Owners Bio</label>
              <textarea rows="3" class="form-input form-input-light" name="owners_bio">${escapeHTML(s.owners_bio || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Owners Hospitality Quote</label>
              <textarea rows="2" class="form-input form-input-light" name="owners_quote">${escapeHTML(s.owners_quote || '')}</textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Mon - Thu Hours</label>
                <input type="text" class="form-input form-input-light" name="hours_mon_thu" value="${escapeHTML(s.hours_mon_thu || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Fri - Sat Hours</label>
                <input type="text" class="form-input form-input-light" name="hours_fri_sat" value="${escapeHTML(s.hours_fri_sat || '')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Sunday Hours</label>
                <input type="text" class="form-input form-input-light" name="hours_sun" value="${escapeHTML(s.hours_sun || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Breakfast Hours</label>
                <input type="text" class="form-input form-input-light" name="hours_breakfast" value="${escapeHTML(s.hours_breakfast || '')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Lane Rate ($ / lane / hr)</label>
                <input type="number" step="0.50" min="0" class="form-input form-input-light" name="lane_rate_per_hour" value="${escapeHTML(s.lane_rate_per_hour || '20.00')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Shoe Rental Rate ($ / pair)</label>
                <input type="number" step="0.50" min="0" class="form-input form-input-light" name="shoe_rental_rate" value="${escapeHTML(s.shoe_rental_rate || '3.00')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Lane Scheduling Section</label>
                <select name="scheduling_coming_soon" class="form-input form-input-light">
                  <option value="true" ${String(s.scheduling_coming_soon ?? 'true') !== 'false' ? 'selected' : ''}>Coming Soon (Blurred Overlay)</option>
                  <option value="false" ${String(s.scheduling_coming_soon) === 'false' ? 'selected' : ''}>Live &amp; Open for Bookings</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Google Reviews Section</label>
                <select name="reviews_coming_soon" class="form-input form-input-light">
                  <option value="true" ${String(s.reviews_coming_soon ?? 'true') !== 'false' ? 'selected' : ''}>Coming Soon (Blurred Overlay)</option>
                  <option value="false" ${String(s.reviews_coming_soon) === 'false' ? 'selected' : ''}>Live &amp; Interactive</option>
                </select>
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Save Live Website Changes</button>
          </form>
        `;
      } else if (activeAdminTab === 'menu') {
        body.innerHTML = `
          <form id="adminAddMenuItemForm" class="admin-card">
            <h3 style="margin-bottom:0.85rem;">Add New Menu Item</h3>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Category</label>
                <select name="groupId" class="form-input form-input-light">
                  ${adminData.menu.map((g) => `<option value="${escapeHTML(g.id)}">${escapeHTML(g.title)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Price</label>
                <input type="text" name="price" class="form-input form-input-light" placeholder="$9.50" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Item Name</label>
              <input type="text" name="name" class="form-input form-input-light" placeholder="e.g., Pulled Pork Sandwich" required />
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <input type="text" name="desc" class="form-input form-input-light" placeholder="Served with fries and pickles" />
            </div>
            <div class="form-group">
              <label class="form-label">Food Photo (Optional &mdash; displays as a small neat thumbnail)</label>
              <input type="file" id="newMenuItemImage" accept="image/*" class="form-input form-input-light" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add to Live Menu</button>
          </form>
          ${adminData.menu
            .map(
              (g) => `
              <div class="admin-card">
                <strong style="font-size:1.05rem;">${escapeHTML(g.title)}</strong>
                <div style="margin-top:0.65rem;display:grid;gap:0.45rem;">
                  ${(g.items || [])
                    .map(
                      (item, idx) => `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;padding:0.45rem 0.6rem;background:#fcfaf6;border-radius:8px;flex-wrap:wrap;">
                        <div style="display:flex;align-items:center;gap:0.55rem;">
                          ${
                            item.image
                              ? `<img src="${escapeHTML(item.image)}" alt="" style="width:32px;height:32px;border-radius:6px;object-fit:cover;" />`
                              : `<span style="width:32px;height:32px;border-radius:6px;background:#efe5d4;display:grid;place-items:center;font-size:0.95rem;">${getCategoryFillerIcon(g.filterKey, item.name)}</span>`
                          }
                          <div><strong>${escapeHTML(item.name)}</strong> <span style="color:#c82828;font-weight:700;">${escapeHTML(item.price)}</span></div>
                        </div>
                        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                          <button type="button" class="admin-mini-btn" data-menu-img="${escapeHTML(g.id)}" data-idx="${idx}">${item.image ? 'Change Photo' : 'Add Photo'}</button>
                          ${item.image ? `<button type="button" class="admin-mini-btn" data-menu-img-clear="${escapeHTML(g.id)}" data-idx="${idx}">Clear Photo</button>` : ''}
                          <button type="button" class="admin-mini-btn" data-menu-price="${escapeHTML(g.id)}" data-idx="${idx}">Edit Price</button>
                          <button type="button" class="admin-mini-btn admin-mini-btn-danger" data-menu-del="${escapeHTML(g.id)}" data-idx="${idx}">Remove</button>
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              </div>
            `
            )
            .join('')}
        `;
      } else if (activeAdminTab === 'inbox') {
        body.innerHTML = `
          <h3 style="margin-bottom:0.75rem;">Contact Messages (${adminData.messages.length})</h3>
          ${
            adminData.messages.length
              ? adminData.messages
                  .map(
                    (m) => `
                    <div class="admin-card">
                      <div class="admin-card-top">
                        <strong>${escapeHTML(m.name)} (${escapeHTML(m.contact)})</strong>
                        <span class="admin-badge">${escapeHTML(m.topic)}</span>
                      </div>
                      <p style="margin:0;font-size:0.9rem;">${escapeHTML(m.message)}</p>
                      <div style="font-size:0.76rem;color:#637387;margin-top:0.4rem;">${escapeHTML(m.created_at)}</div>
                    </div>
                  `
                  )
                  .join('')
              : `<div class="admin-card"><p style="margin:0;color:#637387;">No contact messages yet.</p></div>`
          }
          <h3 style="margin:1.4rem 0 0.75rem;">Email &amp; SMS Notification Log (${adminData.logs.length})</h3>
          ${
            adminData.logs.length
              ? adminData.logs
                  .map(
                    (l) => `
                    <div class="admin-card">
                      <div class="admin-card-top">
                        <strong>[${escapeHTML(l.channel.toUpperCase())}] ${escapeHTML(l.subject)}</strong>
                        <span class="admin-badge">${escapeHTML(l.status)}</span>
                      </div>
                      <div style="font-size:0.8rem;color:#637387;">To: ${escapeHTML(l.recipient)} &bull; ${escapeHTML(l.created_at)}</div>
                      <pre class="admin-pre">${escapeHTML(l.body_preview)}</pre>
                    </div>
                  `
                  )
                  .join('')
              : `<div class="admin-card"><p style="margin:0;color:#637387;">No notifications logged yet.</p></div>`
          }
        `;
      } else if (activeAdminTab === 'settings') {
        const s = adminData.settings;
        body.innerHTML = `
          <form id="adminNotifySettingsForm" class="admin-card">
            <h3 style="margin-bottom:0.5rem;">Email, SMS &amp; Google Reviews Setup</h3>
            <p style="font-size:0.82rem;color:#637387;margin:0 0 1rem;">
              <strong>To activate automated customer &amp; staff emails (Gmail):</strong> Set SMTP Host to <code>smtp.gmail.com</code>, Port <code>587</code>, SMTP Username to your Gmail address, and SMTP App Password to a 16-character Google App Password. For automated SMS receipts to any customer phone, enter your Twilio SID, Auth Token, and Twilio Phone Number below.
            </p>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Company Email (Receives Alerts)</label>
                <input type="email" name="company_email" class="form-input form-input-light" value="${escapeHTML(s.company_email || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Company SMS Phone</label>
                <input type="text" name="company_phone_sms" class="form-input form-input-light" value="${escapeHTML(s.company_phone_sms || '')}" placeholder="+15738287731" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Free Carrier Email-to-SMS Gateway (Optional, e.g. 5738287731@vtext.com)</label>
              <input type="text" name="sms_gateway_email" class="form-input form-input-light" value="${escapeHTML(s.sms_gateway_email || '')}" placeholder="5738287731@vtext.com or @txt.att.net" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">SMTP Host (e.g. smtp.gmail.com)</label>
                <input type="text" name="smtp_host" class="form-input form-input-light" value="${escapeHTML(s.smtp_host || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">SMTP Port</label>
                <input type="text" name="smtp_port" class="form-input form-input-light" value="${escapeHTML(s.smtp_port || '587')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">SMTP Username</label>
                <input type="text" name="smtp_user" class="form-input form-input-light" value="${escapeHTML(s.smtp_user || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">SMTP App Password</label>
                <input type="password" name="smtp_pass" class="form-input form-input-light" value="${escapeHTML(s.smtp_pass || '')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Twilio Account SID (Optional)</label>
                <input type="text" name="twilio_account_sid" class="form-input form-input-light" value="${escapeHTML(s.twilio_account_sid || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Twilio Auth Token</label>
                <input type="password" name="twilio_auth_token" class="form-input form-input-light" value="${escapeHTML(s.twilio_auth_token || '')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Twilio From Phone Number</label>
              <input type="text" name="twilio_from_number" class="form-input form-input-light" value="${escapeHTML(s.twilio_from_number || '')}" placeholder="+1..." />
            </div>
            <hr style="border:none;border-top:1px solid #e5e0d8;margin:1rem 0;" />
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Google Places API Key (Auto-Sync Reviews)</label>
                <input type="password" name="google_places_api_key" class="form-input form-input-light" value="${escapeHTML(s.google_places_api_key || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Google Place ID</label>
                <input type="text" name="google_place_id" class="form-input form-input-light" value="${escapeHTML(s.google_place_id || '')}" placeholder="ChIJ..." />
              </div>
            </div>
            <div class="admin-actions-row">
              <button type="submit" class="btn btn-primary btn-sm">Save Notification &amp; Google Settings</button>
              <button type="button" class="btn btn-outline btn-sm" id="testNotifyBtn">Send Test Email &amp; SMS</button>
            </div>
          </form>

          <form id="adminChangePasswordForm" class="admin-card">
            <h3 style="margin-bottom:0.85rem;">Change Admin Password</h3>
            <p style="font-size:0.85rem;color:#637387;margin:0 0 0.9rem;">Change the single admin password to whatever you prefer.</p>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Current Password</label>
                <input type="password" name="currentPassword" class="form-input form-input-light" required />
              </div>
              <div class="form-group">
                <label class="form-label">New Password (min 6 chars)</label>
                <input type="password" name="newPassword" class="form-input form-input-light" minlength="6" required />
              </div>
            </div>
            <button type="submit" class="btn btn-navy btn-sm">Update Admin Password</button>
          </form>
        `;
      }

      bindAdminTabHandlers(body);
    }

    function bindAdminTabHandlers(body) {
      body.querySelector('#refreshEvBtn')?.addEventListener('click', refreshAdminData);
      body.querySelector('#exportCsvBtn')?.addEventListener('click', exportArchivedCSV);

      // Announcements Quick Templates, Form & Delete
      const annForm = body.querySelector('#adminAnnouncementForm');
      const annType = body.querySelector('#annTypeSelect');
      const annClosure = body.querySelector('#annClosureFields');
      const annPriority = body.querySelector('#annPrioritySelect');
      const annCta = body.querySelector('#annCtaSelect');

      const syncClosureFields = () => {
        if (annClosure && annType) {
          annClosure.hidden = !annType.value.toLowerCase().includes('closure');
        }
      };

      annType?.addEventListener('change', syncClosureFields);

      body.querySelectorAll('[data-ann-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!annForm) return;
          const tpl = btn.dataset.annTpl;
          const presets = {
            fish: {
              type: 'New Food / Special',
              priority: 'featured',
              ctaType: 'menu',
              title: '$10 Friday Fish Fry Is On!',
              message: 'Come enjoy two crispy golden fillets and two classic sides for just $10. Dine-in, takeout, or call (573) 828-7731 for local delivery!'
            },
            closure: {
              type: 'Temporary Closure / Hours',
              priority: 'urgent',
              ctaType: 'hours',
              title: 'Temporary Schedule Update',
              message: 'Please note our adjusted hours below. Call (573) 828-7731 or check Facebook before heading over!',
              affectedDates: 'This Weekend',
              adjustedHours: 'Closed — Reopening Normal Hours Soon'
            },
            breakfast: {
              type: 'New Food / Special',
              priority: 'featured',
              ctaType: 'menu',
              title: 'Hot Homestyle Breakfast (6:30 AM – 11 AM)',
              message: 'Start your morning with the $7.50 Vandalia Special, loaded Farmers Omelettes, Biscuits & Gravy, and fresh hot coffee!'
            },
            party: {
              type: 'Event / League Night',
              priority: 'featured',
              ctaType: 'call',
              title: 'Book Your Birthday or Private Party!',
              message: 'Reserve lanes for your birthday, youth group, or family gathering — hot taco bars, burgers, and baskets available. Call (573) 828-7731!'
            }
          };
          const p = presets[tpl];
          if (!p) return;
          if (annType) annType.value = p.type;
          if (annPriority) annPriority.value = p.priority;
          if (annCta) annCta.value = p.ctaType;
          annForm.querySelector('[name="title"]').value = p.title;
          annForm.querySelector('[name="message"]').value = p.message;
          if (p.affectedDates) annForm.querySelector('[name="affectedDates"]').value = p.affectedDates;
          if (p.adjustedHours) annForm.querySelector('[name="adjustedHours"]').value = p.adjustedHours;
          syncClosureFields();
        });
      });

      const annDur = body.querySelector('#annDurationSelect');
      const annCustomExp = body.querySelector('#annCustomExpireWrap');
      annDur?.addEventListener('change', () => {
        if (annCustomExp) annCustomExp.hidden = annDur.value !== 'custom';
      });

      annForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        let imageUrl = '';
        const imgInput = body.querySelector('#annImageFile');
        if (imgInput?.files?.[0]) {
          imageUrl = await uploadImageFile(imgInput.files[0]);
        }
        const durVal = fd.get('durationHours');
        const payload = {
          type: fd.get('type'),
          priority: fd.get('priority') || 'featured',
          ctaType: fd.get('ctaType') || 'auto',
          title: fd.get('title'),
          message: fd.get('message'),
          affectedDates: fd.get('affectedDates') || '',
          adjustedHours: fd.get('adjustedHours') || '',
          imageUrl,
          durationHours: durVal === 'custom' ? null : Number(durVal),
          expiresAt: durVal === 'custom' ? fd.get('expiresAt') : ''
        };
        await apiFetch('/api/admin/announcements', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Announcement published live!');
        await loadSiteData();
        refreshAdminData();
      });

      body.querySelectorAll('[data-ann-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/admin/announcements/${btn.dataset.annDel}`, { method: 'DELETE' });
          showToast('Announcement removed.');
          await loadSiteData();
          refreshAdminData();
        });
      });

      // Photo Gallery Add & Delete
      body.querySelector('#adminAddGalleryForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const fileInput = body.querySelector('#newGalleryFile');
        if (!fileInput?.files?.[0]) {
          showToast('Please select a photo to upload.');
          return;
        }
        const url = await uploadImageFile(fileInput.files[0]);
        adminData.gallery.unshift({
          url,
          title: String(fd.get('title')).trim(),
          caption: String(fd.get('caption') || '').trim()
        });
        await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ gallery_json: adminData.gallery }) });
        GALLERY_DATA = adminData.gallery;
        renderGalleryFromData();
        renderAdminTab();
        showToast('Photo added to live gallery!');
      });

      body.querySelectorAll('[data-gal-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          adminData.gallery.splice(Number(btn.dataset.galDel), 1);
          await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ gallery_json: adminData.gallery }) });
          GALLERY_DATA = adminData.gallery;
          renderGalleryFromData();
          renderAdminTab();
          showToast('Photo removed from gallery.');
        });
      });

      body.querySelectorAll('[data-ev-status]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/admin/events/${btn.dataset.evStatus}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: btn.dataset.val })
          });
          showToast(`Event marked ${btn.dataset.val}`);
          refreshAdminData();
        });
      });

      body.querySelectorAll('[data-ev-note]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const note = window.prompt('Enter internal admin note for this booking:');
          if (note === null) return;
          await apiFetch(`/api/admin/events/${btn.dataset.evNote}`, {
            method: 'PATCH',
            body: JSON.stringify({ admin_notes: note })
          });
          showToast('Admin note saved.');
          refreshAdminData();
        });
      });

      body.querySelectorAll('[data-ev-archive]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/admin/events/${btn.dataset.evArchive}/archive`, {
            method: 'POST',
            body: JSON.stringify({ reason: 'Archived by Admin' })
          });
          showToast('Event moved to Archived History.');
          refreshAdminData();
        });
      });

      body.querySelectorAll('[data-ev-restore]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await apiFetch(`/api/admin/events/${btn.dataset.evRestore}/restore`, { method: 'POST' });
          showToast('Event restored to Active Events.');
          refreshAdminData();
        });
      });

      body.querySelectorAll('[data-ev-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Permanently delete this event?')) return;
          await apiFetch(`/api/admin/events/${btn.dataset.evDelete}`, { method: 'DELETE' });
          showToast('Event deleted.');
          refreshAdminData();
        });
      });

      body.querySelector('#adminSiteForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const updates = Object.fromEntries(fd.entries());
        await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(updates) });
        applySiteSettings(updates);
        showToast('Live website content updated!');
      });

      body.querySelector('#adminAddMenuItemForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const group = adminData.menu.find((g) => g.id === fd.get('groupId'));
        if (!group) return;

        let imageUrl = '';
        const fileInput = body.querySelector('#newMenuItemImage');
        if (fileInput?.files?.[0]) {
          imageUrl = await uploadImageFile(fileInput.files[0]);
        }

        group.items.push({
          name: String(fd.get('name')).trim(),
          price: String(fd.get('price')).trim(),
          desc: String(fd.get('desc') || '').trim(),
          ...(imageUrl ? { image: imageUrl } : {})
        });
        await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ menu_json: adminData.menu }) });
        MENU_DATA = adminData.menu;
        renderMenu();
        renderAdminTab();
        showToast('Menu item added!');
      });

      async function uploadImageFile(file) {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const res = await apiFetch('/api/admin/upload-image', {
          method: 'POST',
          body: JSON.stringify({ dataUrl })
        });
        return res.url;
      }

      body.querySelectorAll('[data-menu-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const group = adminData.menu.find((g) => g.id === btn.dataset.menuImg);
          const item = group?.items?.[Number(btn.dataset.idx)];
          if (!item) return;
          const picker = document.createElement('input');
          picker.type = 'file';
          picker.accept = 'image/*';
          picker.onchange = async () => {
            const file = picker.files?.[0];
            if (!file) return;
            try {
              const url = await uploadImageFile(file);
              item.image = url;
              await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ menu_json: adminData.menu }) });
              MENU_DATA = adminData.menu;
              renderMenu();
              renderAdminTab();
              showToast(`Photo updated for ${item.name}!`);
            } catch (err) {
              showToast(err.message || 'Image upload failed.');
            }
          };
          picker.click();
        });
      });

      body.querySelectorAll('[data-menu-img-clear]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const group = adminData.menu.find((g) => g.id === btn.dataset.menuImgClear);
          const item = group?.items?.[Number(btn.dataset.idx)];
          if (!item) return;
          delete item.image;
          await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ menu_json: adminData.menu }) });
          MENU_DATA = adminData.menu;
          renderMenu();
          renderAdminTab();
          showToast(`Removed photo for ${item.name}.`);
        });
      });

      body.querySelectorAll('[data-menu-price]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const group = adminData.menu.find((g) => g.id === btn.dataset.menuPrice);
          const item = group?.items?.[Number(btn.dataset.idx)];
          if (!item) return;
          const nextPrice = window.prompt(`New price for ${item.name}:`, item.price);
          if (!nextPrice) return;
          item.price = nextPrice.trim();
          await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ menu_json: adminData.menu }) });
          MENU_DATA = adminData.menu;
          renderMenu();
          renderAdminTab();
          showToast(`Updated ${item.name} to ${item.price}`);
        });
      });

      body.querySelectorAll('[data-menu-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const group = adminData.menu.find((g) => g.id === btn.dataset.menuDel);
          if (!group) return;
          group.items.splice(Number(btn.dataset.idx), 1);
          await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ menu_json: adminData.menu }) });
          MENU_DATA = adminData.menu;
          renderMenu();
          renderAdminTab();
          showToast('Menu item removed.');
        });
      });

      body.querySelector('#adminNotifySettingsForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const updates = Object.fromEntries(new FormData(e.target).entries());
        await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(updates) });
        showToast('Notification & Google Reviews settings saved!');
        loadReviews();
      });

      body.querySelector('#testNotifyBtn')?.addEventListener('click', async () => {
        await apiFetch('/api/admin/test-notification', { method: 'POST' });
        showToast('Test booking email & SMS triggered — check Messages & Alerts tab!');
        refreshAdminData();
      });

      body.querySelector('#adminChangePasswordForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        try {
          const res = await apiFetch('/api/admin/change-password', { method: 'POST', body: JSON.stringify(payload) });
          e.target.reset();
          showToast(res.message || 'Admin password changed!');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initUIEffects();
    initImageLightbox();
    initCookieBanner();
    initMenuControls();
    initGalleryCarousel();
    initScheduler();
    initReviews();
    initContactForm();
    initModals();
    loadSiteData();
    initHiddenAdminMode();
  });
})();
