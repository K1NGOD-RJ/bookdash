(function () {
  'use strict';

  var allBooks = JSON.parse(document.getElementById('books-data').textContent);
  var currentFilterStatus = 'todos';
  var currentFilterFormat = 'todos';
  var currentFilterType   = 'todos';
  var currentSort = 'date-desc';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var STATUS_LABEL = { 'lido': 'Lido', 'lendo': 'Lendo', 'quero_ler': 'Quero Ler' };

  function bookCardHTML(book) {
    var coverHtml = book.cover
      ? '<img src="' + escapeHtml(book.cover) + '" alt="' + escapeHtml(book.title) + '" class="book-card-cover" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">'
        + '<div class="book-card-cover-placeholder" style="display:none">' + escapeHtml(book.title.slice(0, 40)) + '</div>'
      : '<div class="book-card-cover-placeholder">' + escapeHtml(book.title.slice(0, 40)) + '</div>';

    var statusClass = 'badge-' + book.status;
    var statusLabel = STATUS_LABEL[book.status] || book.status;
    var ratingHtml = book.rating ? '<span class="book-card-rating">★ ' + book.rating + '</span>' : '';

    return '<div class="book-card" data-id="' + book.id + '">'
      + coverHtml
      + '<div class="book-card-body">'
      + '<div class="book-card-title">' + escapeHtml(book.title) + '</div>'
      + '<div class="book-card-author">' + escapeHtml(book.author) + '</div>'
      + '<div class="book-card-meta">'
      + ratingHtml
      + '<span class="book-badge ' + statusClass + '">' + statusLabel + '</span>'
      + '<span class="book-badge badge-format">' + escapeHtml(book.format) + '</span>'
      + '</div>'
      + '</div>'
      + '</div>';
  }

  function getFilteredSorted() {
    var filtered = allBooks.filter(function (b) {
      if (currentFilterStatus !== 'todos' && b.status !== currentFilterStatus) return false;
      if (currentFilterFormat !== 'todos' && b.format !== currentFilterFormat) return false;
      if (currentFilterType !== 'todos' && b.book_type !== currentFilterType) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      switch (currentSort) {
        case 'rating-desc': return (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0);
        case 'rating-asc':  return (parseFloat(a.rating) || 0) - (parseFloat(b.rating) || 0);
        case 'alpha':       return a.title.localeCompare(b.title);
        case 'alpha-desc':  return b.title.localeCompare(a.title);
        case 'pages-desc':  return (b.pages || 0) - (a.pages || 0);
        case 'date-asc':    return (a.completion_date || '').localeCompare(b.completion_date || '');
        case 'date-desc':
        default:            return (b.completion_date || '').localeCompare(a.completion_date || '');
      }
    });

    return filtered;
  }

  function renderBooks() {
    var grid = document.getElementById('books-grid');
    var books = getFilteredSorted();
    if (books.length === 0) {
      grid.innerHTML = '<div class="books-empty">Nenhum livro encontrado para os filtros selecionados.</div>';
      return;
    }
    grid.innerHTML = books.map(bookCardHTML).join('');

    grid.querySelectorAll('.book-card').forEach(function (card) {
      card.addEventListener('click', function () {
        var id = parseInt(card.dataset.id, 10);
        var book = allBooks.find(function (b) { return b.id === id; });
        if (book) openDetail(book);
      });
    });
  }

  // ── Detail Modal ─────────────────────────────────────────────────────────────
  function openDetail(book) {
    var overlay = document.getElementById('book-detail-overlay');

    // Cover
    var coverWrap = document.getElementById('detail-cover-wrap');
    if (book.cover) {
      coverWrap.innerHTML = '<img src="' + escapeHtml(book.cover) + '" alt="' + escapeHtml(book.title) + '" class="book-detail-cover" onerror="this.outerHTML=\'<div class=&quot;book-detail-cover-placeholder&quot;><svg xmlns=&quot;http://www.w3.org/2000/svg&quot; width=&quot;32&quot; height=&quot;32&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;%2352525b&quot; stroke-width=&quot;1.5&quot;><path d=&quot;M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z&quot;/><path d=&quot;M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z&quot;/></svg></div>\'">';
    } else {
      coverWrap.innerHTML = '<div class="book-detail-cover-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#52525b" stroke-width="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></div>';
    }

    document.getElementById('detail-title').textContent  = book.title;
    document.getElementById('detail-author').textContent = book.author;
    document.getElementById('detail-rating').textContent = book.rating ? '★ ' + book.rating : '';

    var statusLabel = STATUS_LABEL[book.status] || book.status;
    var statusClass = 'badge-' + book.status;
    document.getElementById('detail-badges').innerHTML =
      '<span class="book-badge ' + statusClass + '">' + statusLabel + '</span>'
      + '<span class="book-badge badge-format">' + escapeHtml(book.format) + '</span>';

    // Detail fields
    var fields = [];
    if (book.book_type)       fields.push({ label: 'Tipo',              value: book.book_type });
    if (book.country)         fields.push({ label: 'País',              value: book.country });
    if (book.language)        fields.push({ label: 'Idioma',            value: book.language });
    if (book.pages)           fields.push({ label: 'Páginas',           value: String(book.pages) });
    if (book.completion_date) fields.push({ label: 'Data de conclusão', value: book.completion_date });
    if (book.publisher)       fields.push({ label: 'Editora',           value: book.publisher });
    if (book.release_year)    fields.push({ label: 'Ano de lançamento', value: String(book.release_year) });
    if (book.arrival_date)    fields.push({ label: 'Chegou na coleção', value: book.arrival_date });

    document.getElementById('detail-body').innerHTML = fields.map(function (f) {
      return '<div class="book-detail-field">'
        + '<span class="book-detail-field-label">' + escapeHtml(f.label) + '</span>'
        + '<span class="book-detail-field-value">' + escapeHtml(f.value) + '</span>'
        + '</div>';
    }).join('');

    overlay.style.display = 'flex';
    var box = overlay.querySelector('.book-detail-box');
    box.scrollTop = 0;
  }

  window.closeBookDetail = function (e) {
    if (!e || e.target === document.getElementById('book-detail-overlay')) {
      document.getElementById('book-detail-overlay').style.display = 'none';
    }
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.getElementById('book-detail-overlay').style.display = 'none';
    }
  });

  // ── Wire controls ─────────────────────────────────────────────────────────────
  document.getElementById('filter-status').addEventListener('change', function () {
    currentFilterStatus = this.value; renderBooks();
  });
  document.getElementById('filter-format').addEventListener('change', function () {
    currentFilterFormat = this.value; renderBooks();
  });
  document.getElementById('filter-type').addEventListener('change', function () {
    currentFilterType = this.value; renderBooks();
  });
  document.getElementById('sort-books').addEventListener('change', function () {
    currentSort = this.value; renderBooks();
  });

  renderBooks();

})();
