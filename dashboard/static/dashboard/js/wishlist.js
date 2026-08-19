(function () {
  'use strict';

  var allItems = JSON.parse(document.getElementById('wishlist-data').textContent);
  var currentSort = 'default';
  var currentSearch = '';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var BOOK_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';

  function formatTargetPrice(value) {
    return 'R$ ' + value.toFixed(2).replace('.', ',');
  }

  function priceSection(item) {
    var current = item.price_text
      ? '<span class="wishlist-price">' + escapeHtml(item.price_text.replace(/\u00a0/g, ' ')) + '</span>'
      : '<span class="wishlist-price wishlist-price-unknown">Pre\u00e7o n\u00e3o dispon\u00edvel</span>';

    var badge = '';
    if (item.target_price && item.price_value) {
      if (item.price_value <= item.target_price) {
        badge = '<span class="price-badge price-badge--below">&#9660; Abaixo da meta</span>';
      } else {
        badge = '<span class="price-badge price-badge--above">&#9650; Acima da meta</span>';
      }
    }

    var targetRow;
    if (item.target_price) {
      targetRow = '<div class="wishlist-target-row">'
        + '<span class="wishlist-target-label">Meta:</span>'
        + '<span class="wishlist-target-value">' + escapeHtml(formatTargetPrice(item.target_price)) + '</span>'
        + '<button class="btn-edit-target" data-asin="' + escapeHtml(item.asin) + '" data-current="' + item.target_price + '" title="Editar meta">&#9998;</button>'
        + '</div>';
    } else {
      targetRow = '<div class="wishlist-target-row">'
        + '<button class="btn-set-target" data-asin="' + escapeHtml(item.asin) + '" title="Definir pre\u00e7o alvo">+ Definir meta</button>'
        + '</div>';
    }

    return '<div class="wishlist-price-block">' + current + badge + targetRow + '</div>';
  }

  function wishlistCardHTML(item) {
    var imgHtml;
    if (item.image_url) {
      imgHtml = '<img src="' + escapeHtml(item.image_url) + '" '
        + 'alt="' + escapeHtml(item.title) + '" '
        + 'class="wishlist-cover" '
        + 'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">'
        + '<div class="wishlist-cover-placeholder" style="display:none">' + BOOK_ICON + '</div>';
    } else {
      imgHtml = '<div class="wishlist-cover-placeholder">' + BOOK_ICON + '</div>';
    }

    return '<div class="wishlist-card">'
      + '<div class="wishlist-cover-wrapper">' + imgHtml + '</div>'
      + '<div class="wishlist-card-body">'
      + '<h3 class="wishlist-title">'
      + '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">'
      + escapeHtml(item.title)
      + '</a>'
      + '</h3>'
      + priceSection(item)
      + '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer" class="btn-comprar">Comprar</a>'
      + '</div>'
      + '</div>';
  }

  function renderWishlist() {
    var items = allItems.slice();

    if (currentSearch) {
      var q = currentSearch.toLowerCase();
      items = items.filter(function (item) {
        return item.title.toLowerCase().indexOf(q) !== -1;
      });
    }

    if (currentSort === 'price_asc') {
      items.sort(function (a, b) {
        if (a.price_value === 0 && b.price_value === 0) return 0;
        if (a.price_value === 0) return 1;
        if (b.price_value === 0) return -1;
        return a.price_value - b.price_value;
      });
    } else if (currentSort === 'price_desc') {
      items.sort(function (a, b) { return b.price_value - a.price_value; });
    } else if (currentSort === 'alpha') {
      items.sort(function (a, b) { return a.title.localeCompare(b.title, 'pt-BR'); });
    }

    var grid = document.getElementById('wishlist-grid');
    if (!grid) return;

    if (items.length === 0) {
      var msg = currentSearch
        ? 'Nenhum livro encontrado para &ldquo;' + escapeHtml(currentSearch) + '&rdquo;.'
        : 'Nenhum item na lista de desejos.';
      grid.innerHTML = '<div class="panel-empty" style="grid-column:1/-1;min-height:200px"><p>' + msg + '</p></div>';
      return;
    }

    grid.innerHTML = items.map(wishlistCardHTML).join('');
  }

  function startEdit(btn, asin, currentValue) {
    var row = btn.closest('.wishlist-target-row');
    var input = document.createElement('input');
    input.type = 'number';
    input.step = '0.01';
    input.min = '0';
    input.value = currentValue;
    input.className = 'wishlist-target-input';
    row.innerHTML = '';
    row.appendChild(input);
    input.focus();
    input.select();

    var saved = false;
    function save() {
      if (saved) return;
      saved = true;
      var val = parseFloat(input.value) || 0;
      saveTarget(asin, val || null);
    }
    input.addEventListener('blur', save);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { saved = true; renderWishlist(); }
    });
  }

  function saveTarget(asin, target) {
    allItems.forEach(function (item) {
      if (item.asin === asin) item.target_price = target;
    });
    renderWishlist();

    fetch('/lista-de-desejos/set-target/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asin: asin, target: target })
    }).catch(function () {
      renderWishlist();
    });
  }

  // Wire up controls
  var searchEl = document.getElementById('search-wishlist');
  if (searchEl) {
    searchEl.addEventListener('input', function () {
      currentSearch = this.value.trim();
      renderWishlist();
    });
  }

  var sortEl = document.getElementById('sort-wishlist');
  if (sortEl) {
    sortEl.addEventListener('change', function () {
      currentSort = this.value;
      renderWishlist();
    });
  }

  // Initial render
  renderWishlist();

  // Fast tab switching — fetch from cache-only JSON endpoint, no page reload
  document.querySelectorAll('.wishlist-tab-group .wishlist-tab').forEach(function (tab) {
    tab.addEventListener('click', function (e) {
      e.preventDefault();
      var href = tab.getAttribute('href');
      var tabId = href.split('/').filter(Boolean).pop();

      document.querySelectorAll('.wishlist-tab').forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      history.pushState(null, '', href);

      var btnRefresh = document.getElementById('btn-refresh-wishlist');
      if (btnRefresh) btnRefresh.dataset.wishlistId = tabId;

      var grid = document.getElementById('wishlist-grid');
      if (grid) grid.innerHTML = '<div class="panel-empty" style="grid-column:1/-1;min-height:200px"><p>Carregando...</p></div>';

      fetch('/lista-de-desejos/' + encodeURIComponent(tabId) + '/items/')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          allItems = data.items || [];
          currentSearch = '';
          currentSort = 'default';
          var searchEl = document.getElementById('search-wishlist');
          var sortEl = document.getElementById('sort-wishlist');
          if (searchEl) searchEl.value = '';
          if (sortEl) sortEl.value = 'default';
          var badge = document.querySelector('.wishlist-count-badge');
          if (badge) {
            var n = data.count || 0;
            badge.textContent = n + (n === 1 ? ' livro' : ' livros');
          }
          renderWishlist();
        })
        .catch(function () {
          if (grid) grid.innerHTML = '<div class="panel-empty" style="grid-column:1/-1;min-height:200px"><p>Erro ao carregar lista.</p></div>';
        });
    });
  });

  // Refresh button handler (refreshes ALL wishlists)
  var btnRefresh = document.getElementById('btn-refresh-wishlist');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', function () {
      var wishlistId = btnRefresh.dataset.wishlistId;
      btnRefresh.disabled = true;
      btnRefresh.classList.add('loading');
      
      fetch('/lista-de-desejos/' + encodeURIComponent(wishlistId) + '/refresh-all/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      .then(function (response) {
        if (!response.ok) return response.json().then(function (data) { throw new Error(data.error || 'Erro ao atualizar'); });
        return response.json();
      })
      .then(function (data) {
        if (data.ok) {
          // Update items for active wishlist
          allItems = data.items;
          currentSearch = '';
          currentSort = 'default';
          var searchEl = document.getElementById('search-wishlist');
          var sortEl = document.getElementById('sort-wishlist');
          if (searchEl) searchEl.value = '';
          if (sortEl) sortEl.value = 'default';
          renderWishlist();
          
          // Update badge counts for all tabs
          if (data.badge_counts) {
            document.querySelectorAll('.wishlist-tab-group').forEach(function (group) {
              var tab = group.querySelector('.wishlist-tab');
              var tabId = tab.getAttribute('href').split('/').filter(Boolean).pop();
              var newCount = data.badge_counts[tabId];
              var badge = group.querySelector('.tab-below-badge');
              
              if (badge && newCount !== undefined) {
                if (newCount > 0) {
                  badge.textContent = newCount;
                  badge.style.display = 'inline';
                } else {
                  badge.style.display = 'none';
                }
              }
            });
          }
        } else {
          alert('Erro: ' + (data.error || 'Falha ao atualizar as listas'));
        }
      })
      .catch(function (err) {
        alert('Erro ao atualizar: ' + err.message);
      })
      .finally(function () {
        btnRefresh.disabled = false;
        btnRefresh.classList.remove('loading');
      });
    });
  }

  // Event delegation for target price editing
  var grid = document.getElementById('wishlist-grid');
  if (grid) {
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-set-target, .btn-edit-target');
      if (!btn) return;
      var asin = btn.dataset.asin;
      var current = btn.dataset.current || '';
      startEdit(btn, asin, current);
    });
  }

  // Edit wishlist modal
  var editModal = document.getElementById('modal-edit-wishlist');
  var editForm = document.getElementById('form-edit-wishlist');
  var editNameEl = document.getElementById('edit-wishlist-name');
  var editUrlEl = document.getElementById('edit-wishlist-url');
  var btnCancelEdit = document.getElementById('btn-cancel-edit');
  var btnDeleteWishlist = document.getElementById('btn-delete-wishlist');
  var deleteForm = document.getElementById('form-delete-wishlist');

  document.querySelectorAll('.btn-tab-edit').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var id = btn.dataset.id;
      editNameEl.value = btn.dataset.name;
      editUrlEl.value = btn.dataset.url;
      editForm.action = '/lista-de-desejos/' + id + '/edit/';
      deleteForm.action = '/lista-de-desejos/' + id + '/delete/';
      editModal.style.display = 'flex';
    });
  });

  if (btnCancelEdit) {
    btnCancelEdit.addEventListener('click', function () { editModal.style.display = 'none'; });
  }
  if (editModal) {
    editModal.addEventListener('click', function (e) {
      if (e.target === editModal) editModal.style.display = 'none';
    });
  }
  if (btnDeleteWishlist) {
    btnDeleteWishlist.addEventListener('click', function () {
      if (confirm('Tem certeza que deseja excluir esta lista?')) {
        deleteForm.submit();
      }
    });
  }

  // Add wishlist modal
  var btnAdd = document.getElementById('btn-add-wishlist');
  var modal = document.getElementById('modal-add-wishlist');
  var btnCancel = document.getElementById('btn-cancel-add');

  if (btnAdd && modal) {
    btnAdd.addEventListener('click', function () { modal.style.display = 'flex'; });
    if (btnCancel) {
      btnCancel.addEventListener('click', function () { modal.style.display = 'none'; });
    }
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.style.display = 'none';
    });
  }

})();
