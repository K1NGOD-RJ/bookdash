(function () {
  'use strict';

  var modal        = document.getElementById('modal-add-book');
  var btnOpen      = document.getElementById('btn-add-book');
  var btnCancel    = document.getElementById('btn-cancel-add-book');
  var btnBack      = document.getElementById('btn-back-search');
  var btnManual    = document.getElementById('btn-manual-register');
  var btnBackManual = document.getElementById('btn-back-from-manual');
  var searchInput  = document.getElementById('book-search-input');
  var resultsEl    = document.getElementById('book-search-results');
  var searchState  = document.getElementById('book-search-state');
  var confirmState = document.getElementById('book-confirm-state');
  var manualState  = document.getElementById('book-manual-state');

  var searchTimer = null;

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showOnly(el) {
    [searchState, confirmState, manualState].forEach(function (s) {
      if (s) s.style.display = (s === el) ? '' : 'none';
    });
  }

  function openModal() {
    modal.style.display = 'flex';
    showOnly(searchState);
    searchInput.value = '';
    resultsEl.innerHTML = '<p class="book-search-hint">Digite o título ou ISBN para buscar...</p>';
    resultsEl._items = null;
    searchInput.focus();
  }

  function closeModal() {
    modal.style.display = 'none';
  }

  function togglePhysicalFields(formatSelectId, selectorClass) {
    var sel = document.getElementById(formatSelectId);
    var isPhysical = sel && sel.value === 'Físico';
    var fields = document.querySelectorAll('.' + selectorClass);
    fields.forEach(function (f) { f.style.display = isPhysical ? '' : 'none'; });
  }

  function toggleEditPhysicalFields() {
    var sel = document.getElementById('eb-format');
    var isPhysical = sel && sel.value === 'Físico';
    document.querySelectorAll('#modal-edit-book .physical-only').forEach(function (f) {
      f.style.display = isPhysical ? '' : 'none';
    });
  }
  window.toggleEditPhysicalFields = toggleEditPhysicalFields;

  function showConfirm(item) {
    showOnly(confirmState);
    document.getElementById('hidden-title').value    = item.title;
    document.getElementById('hidden-author').value   = item.authors[0] || '';
    document.getElementById('hidden-cover').value    = item.cover || '';
    document.getElementById('hidden-isbn').value     = item.isbn || '';
    document.getElementById('hidden-language').value = item.language || 'Português';

    document.getElementById('confirm-title').textContent  = item.title;
    document.getElementById('confirm-author').textContent = (item.authors || []).join(', ');

    var coverImg = document.getElementById('confirm-cover');
    if (item.cover) {
      coverImg.src = item.cover;
      coverImg.style.display = '';
    } else {
      coverImg.style.display = 'none';
    }

    document.getElementById('field-pages').value    = item.pages || '';
    document.getElementById('display-language').value = item.language || 'Português';

    // Auto-populate physical fields from API data
    var pubEl = document.getElementById('field-publisher');
    if (pubEl) pubEl.value = item.publisher || '';
    var yrEl = document.getElementById('field-release-year');
    if (yrEl) {
      var yr = (item.published_date || '').slice(0, 4);
      yrEl.value = /^\d{4}$/.test(yr) ? yr : '';
    }
    // Reset arrival date (not from API)
    var arrEl = document.getElementById('field-arrival-date');
    if (arrEl) arrEl.value = '';

    // Show/hide physical fields based on current format selection
    togglePhysicalFields('confirm-format', 'physical-only');
  }

  function doSearch(q) {
    if (!q || q.length < 2) {
      resultsEl.innerHTML = '<p class="book-search-hint">Digite o título ou ISBN para buscar...</p>';
      return;
    }
    resultsEl.innerHTML = '<p class="book-search-hint">Buscando...</p>';
    fetch('/livros/buscar/?q=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) {
          resultsEl.innerHTML = '<p class="book-search-hint" style="color:#ef4444">' + escapeHtml(data.error) + '</p>';
          return;
        }
        if (!data.items || data.items.length === 0) {
          resultsEl.innerHTML = '<p class="book-search-hint">Nenhum resultado encontrado.</p>';
          return;
        }
        resultsEl.innerHTML = data.items.map(function (item, i) {
          return '<div class="book-result-item" data-index="' + i + '">'
            + (item.cover
              ? '<img src="' + escapeHtml(item.cover) + '" alt="" class="book-result-cover" onerror="this.style.display=\'none\'">'
              : '<div class="book-result-cover-placeholder"></div>')
            + '<div class="book-result-info">'
            + '<p class="book-result-title">' + escapeHtml(item.title) + '</p>'
            + '<p class="book-result-meta">' + escapeHtml((item.authors || []).join(', ')) + (item.publisher ? ' · ' + escapeHtml(item.publisher) : '') + '</p>'
            + '</div>'
            + '<button class="btn-select-book" type="button">Selecionar</button>'
            + '</div>';
        }).join('');
        resultsEl._items = data.items;
      })
      .catch(function () {
        resultsEl.innerHTML = '<p class="book-search-hint" style="color:#ef4444">Erro na busca. Tente novamente.</p>';
      });
  }

  // Exposed so authors.js can open the add-book modal pre-filled for a specific author
  window.openAddBookForAuthor = function (authorName, authorCountry) {
    modal.style.display = 'flex';
    showOnly(manualState);
    var nameInput = manualState.querySelector('input[name="author_name"]');
    var countrySelect = manualState.querySelector('select[name="country"]');
    if (nameInput) nameInput.value = authorName || '';
    if (countrySelect) countrySelect.value = authorCountry || '';
    if (nameInput) nameInput.focus();
  };

  // ── Add book modal event wiring ────────────────────────────────────────────
  // Toggle physical-only fields when format changes in confirm/manual states
  var confirmFormatSel = document.getElementById('confirm-format');
  if (confirmFormatSel) {
    confirmFormatSel.addEventListener('change', function () {
      togglePhysicalFields('confirm-format', 'physical-only');
    });
  }
  var manualFormatSel = document.getElementById('manual-format');
  if (manualFormatSel) {
    manualFormatSel.addEventListener('change', function () {
      togglePhysicalFields('manual-format', 'manual-physical-only');
    });
  }

  if (btnOpen)       btnOpen.addEventListener('click', openModal);
  if (btnCancel)     btnCancel.addEventListener('click', closeModal);
  if (btnBack)       btnBack.addEventListener('click', function () { showOnly(searchState); });
  if (btnManual)     btnManual.addEventListener('click', function () { showOnly(manualState); });
  if (btnBackManual) btnBackManual.addEventListener('click', function () { showOnly(searchState); });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      var q = this.value.trim();
      searchTimer = setTimeout(function () { doSearch(q); }, 400);
    });
  }

  if (resultsEl) {
    resultsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-select-book');
      if (!btn) return;
      var row = btn.closest('.book-result-item');
      if (!row || !resultsEl._items) return;
      showConfirm(resultsEl._items[parseInt(row.dataset.index, 10)]);
    });
  }

  // ── Edit book modal ────────────────────────────────────────────────────────
  var editModal   = document.getElementById('modal-edit-book');
  var editForm    = document.getElementById('edit-book-form');
  var btnCancelEdit = document.getElementById('btn-cancel-edit-book');

  if (editModal && btnCancelEdit) {
    btnCancelEdit.addEventListener('click', function () {
      editModal.style.display = 'none';
    });
    editModal.addEventListener('click', function (e) {
      if (e.target === editModal) editModal.style.display = 'none';
    });
  }

  // ── Inline cover edit ──────────────────────────────────────────────────────
  var tableWrap = document.querySelector('.my-books-table-wrap');
  if (tableWrap) {
    tableWrap.addEventListener('click', function (e) {
      // Edit book button
      var editBtn = e.target.closest('.btn-edit-book');
      if (editBtn && editModal && editForm) {
        var d = editBtn.dataset;
        editForm.action = '/livros/' + d.bookId + '/editar/';
        document.getElementById('eb-title').value  = d.title;
        document.getElementById('eb-author').value = d.author;
        document.getElementById('eb-country').value = d.country;
        document.getElementById('eb-language').value = d.language;
        document.getElementById('eb-format').value  = d.format;
        document.getElementById('eb-type').value    = d.type;
        document.getElementById('eb-pages').value   = d.pages;
        document.getElementById('eb-rating').value  = d.rating;
        document.getElementById('eb-date').value    = d.date;
        document.getElementById('eb-cover').value   = d.cover;
        document.getElementById('eb-status').value  = d.status || 'lido';
        document.getElementById('eb-publisher').value    = d.publisher || '';
        document.getElementById('eb-release-year').value = d.releaseYear || '';
        document.getElementById('eb-arrival-date').value = d.arrivalDate || '';
        toggleEditPhysicalFields();
        editModal.style.display = 'flex';
        return;
      }

      var btn = e.target.closest('.btn-edit-cover');
      if (!btn) return;

      var cell = btn.closest('.cover-cell-wrap');
      var action   = btn.dataset.action;
      var currentCover = btn.dataset.cover || '';

      // Build inline form (replace cell content)
      var formHtml = '<form class="cover-edit-inline" method="post" action="' + escapeHtml(action) + '">'
        + getCsrf()
        + '<input type="url" name="cover_url" class="cover-url-input" value="' + escapeHtml(currentCover) + '" placeholder="https://..." autofocus>'
        + '<button type="submit" class="btn-cover-save" title="Salvar">&#10003;</button>'
        + '<button type="button" class="btn-cover-cancel" title="Cancelar">&#10005;</button>'
        + '</form>';

      var original = cell.innerHTML;
      cell.innerHTML = formHtml;

      // Focus the input
      cell.querySelector('.cover-url-input').focus();

      // Cancel restores original
      cell.querySelector('.btn-cover-cancel').addEventListener('click', function () {
        cell.innerHTML = original;
      });
    });
  }

  function getCsrf() {
    var el = document.querySelector('[name=csrfmiddlewaretoken]');
    return el ? '<input type="hidden" name="csrfmiddlewaretoken" value="' + escapeHtml(el.value) + '">' : '';
  }

})();
