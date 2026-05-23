(function () {
  'use strict';

  var allAuthors = JSON.parse(document.getElementById('authors-data').textContent);
  var booksByAuthor = JSON.parse(document.getElementById('books-by-author').textContent);

  var currentFilter = 'Todos';
  var currentSort = 'rating';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function authorCardHTML(author, index) {
    var imgHtml;
    if (author.photo) {
      imgHtml = '<img src="' + escapeHtml(author.photo) + '" alt="' + escapeHtml(author.name) + '" class="author-avatar" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">'
        + '<div class="author-avatar-placeholder" style="display:none"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>';
    } else {
      imgHtml = '<div class="author-avatar-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>';
    }

    var pagesFormatted = author.pages.toLocaleString('pt-BR');

    return '<div class="author-card" data-index="' + index + '">'
      + '<div class="author-header">'
      + '<div class="author-avatar-wrapper">'
      + imgHtml
      + '<div class="author-rank">#' + (index + 1) + '</div>'
      + '</div>'
      + '<div class="author-title-group">'
      + '<h3 class="author-name">' + escapeHtml(author.name) + '</h3>'
      + (author.country ? '<span class="author-country">' + escapeHtml(author.country) + '</span>' : '')
      + (author.gender ? '<span class="author-gender-badge">' + escapeHtml({'M':'♂ Masc','F':'♀ Fem','NB':'⚧ NB'}[author.gender] || '') + '</span>' : '')
      + '</div>'
      + '<div class="author-card-actions">'
      + '<button class="btn-add-book-author" data-name="' + escapeHtml(author.name) + '" data-country="' + escapeHtml(author.country || '') + '" title="Adicionar livro deste autor">+</button>'
      + '<button class="btn-edit-author" data-name="' + escapeHtml(author.name) + '" data-country="' + escapeHtml(author.country || '') + '" data-photo="' + escapeHtml(author.photo || '') + '" data-gender="' + escapeHtml(author.gender || '') + '" data-prizes="' + escapeHtml((author.prizes || []).join(',')) + '" title="Editar autor">&#9998;</button>'
      + '</div>'
      + '</div>'
      + '<div class="author-stats">'
      + '<div class="stat-row"><span>Obras Lidas</span><span class="stat-highlight">' + author.books + '</span></div>'
      + '<div class="stat-row"><span>Páginas Totais</span><span class="stat-highlight">' + pagesFormatted + '</span></div>'
      + '<div class="stat-row"><span>Nota Média</span><span class="stat-highlight" style="color:#eab308">★ ' + author.avg_rating + '</span></div>'
      + '</div>'
      + (author.prizes && author.prizes.length
          ? '<div class="author-prizes">' + author.prizes.map(function (p) { return '<span class="prize-badge">' + escapeHtml(p) + '</span>'; }).join('') + '</div>'
          : '')
      + '</div>';
  }

  function renderAuthors() {
    var filtered = currentFilter === 'Todos'
      ? allAuthors
      : allAuthors.filter(function (a) { return a.tipos.indexOf(currentFilter) !== -1; });

    var sorted = filtered.slice().sort(function (a, b) {
      if (currentSort === 'rating') {
        return (parseFloat(b.avg_rating) - parseFloat(a.avg_rating)) || (b.books - a.books);
      } else if (currentSort === 'books') {
        return (b.books - a.books) || (parseFloat(b.avg_rating) - parseFloat(a.avg_rating));
      } else if (currentSort === 'alpha') {
        return a.name.localeCompare(b.name);
      } else if (currentSort === 'country') {
        return (a.country || 'zz').localeCompare(b.country || 'zz');
      }
      return 0;
    });

    var grid = document.getElementById('authors-grid');
    if (sorted.length === 0) {
      grid.innerHTML = '<div class="panel-empty" style="grid-column:1/-1;min-height:200px;color:#a1a1aa"><p>Nenhum autor encontrado para este gênero.</p></div>';
      return;
    }

    grid.innerHTML = sorted.map(function (author, index) {
      return authorCardHTML(author, index);
    }).join('');

    // Attach click handlers (store full author object on element)
    var cards = grid.querySelectorAll('.author-card');
    cards.forEach(function (card, i) {
      card.addEventListener('click', function () {
        openModal(sorted[i]);
      });
    });
  }

  // --- Modal ---
  function openModal(author) {
    var overlay = document.getElementById('modal-overlay');
    var books = booksByAuthor[author.name] || [];

    // Author image
    var imgWrapper = document.getElementById('modal-author-img-wrapper');
    if (author.photo) {
      imgWrapper.innerHTML = '<img src="' + escapeHtml(author.photo) + '" alt="' + escapeHtml(author.name) + '" class="modal-author-img" onerror="this.outerHTML=\'<div class=&quot;modal-author-img-placeholder&quot;><svg xmlns=&quot;http://www.w3.org/2000/svg&quot; width=&quot;80&quot; height=&quot;80&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;%2371717a&quot; stroke-width=&quot;1.5&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><path d=&quot;M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2&quot;/><circle cx=&quot;9&quot; cy=&quot;7&quot; r=&quot;4&quot;/><path d=&quot;M22 21v-2a4 4 0 0 0-3-3.87&quot;/><path d=&quot;M16 3.13a4 4 0 0 1 0 7.75&quot;/></svg></div>\'">';
    } else {
      imgWrapper.innerHTML = '<div class="modal-author-img-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#71717a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>';
    }

    document.getElementById('modal-author-name').textContent = author.name;
    document.getElementById('modal-author-country').textContent = author.country || '';
    document.getElementById('modal-books-count').textContent = author.books;
    document.getElementById('modal-avg-rating').textContent = '★ ' + author.avg_rating;
    document.getElementById('modal-books-title').textContent = 'Obras de ' + author.name;

    var prizesEl = document.getElementById('modal-author-prizes');
    if (prizesEl) {
      if (author.prizes && author.prizes.length) {
        prizesEl.innerHTML = author.prizes.map(function (p) { return '<span class="prize-badge">' + escapeHtml(p) + '</span>'; }).join('');
        prizesEl.style.display = '';
      } else {
        prizesEl.innerHTML = '';
        prizesEl.style.display = 'none';
      }
    }

    // Books list
    var booksList = document.getElementById('modal-books-list');
    booksList.innerHTML = books.map(function (book) {
      var coverHtml;
      if (book.URL_CAPA) {
        coverHtml = '<img src="' + escapeHtml(book.URL_CAPA) + '" alt="' + escapeHtml(book.TITULO) + '" class="modal-book-cover" onerror="this.style.display=\'none\'">';
      } else {
        coverHtml = '<div class="modal-book-cover-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></div>';
      }
      return '<div class="modal-book-item">'
        + coverHtml
        + '<div class="modal-book-details">'
        + '<h4 class="modal-book-title">' + escapeHtml(book.TITULO) + '</h4>'
        + '<div class="modal-book-meta">'
        + '<span style="color:#eab308;font-weight:bold">★ ' + (book.NOTA || '—') + '</span>'
        + '<span style="color:#3f3f46">•</span>'
        + '<span>' + escapeHtml(book.DATA_TERMINO || 'Sem data') + '</span>'
        + '</div></div></div>';
    }).join('');

    overlay.style.display = 'flex';
    // Re-trigger animation
    var content = overlay.querySelector('.modal-content');
    content.style.animation = 'none';
    content.offsetHeight; // reflow
    content.style.animation = '';
  }

  window.closeModal = function () {
    document.getElementById('modal-overlay').style.display = 'none';
  };

  // Close modal on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') window.closeModal();
  });

  // Edit author modal
  var editAuthorModal = document.getElementById('modal-edit-author');
  var btnCancelEditAuthor = document.getElementById('btn-cancel-edit-author');

  document.getElementById('authors-grid').addEventListener('click', function (e) {
    var addBtn = e.target.closest('.btn-add-book-author');
    if (addBtn) {
      e.stopPropagation();
      if (window.openAddBookForAuthor) {
        window.openAddBookForAuthor(addBtn.dataset.name, addBtn.dataset.country);
      }
      return;
    }
    var btn = e.target.closest('.btn-edit-author');
    if (!btn) return;
    e.stopPropagation(); // don't open the detail modal
    document.getElementById('edit-author-name').value = btn.dataset.name;
    document.getElementById('edit-author-photo').value = btn.dataset.photo || '';
    document.getElementById('edit-author-country').value = btn.dataset.country || '';
    document.getElementById('edit-author-gender').value = btn.dataset.gender || '';
    var prizesInput = document.getElementById('edit-author-prizes');
    if (prizesInput) {
      var rawPrizes = btn.dataset.prizes || '';
      prizesInput.value = rawPrizes ? rawPrizes.split(',').map(function (p) { return p.trim(); }).filter(Boolean).join(', ') : '';
    }
    editAuthorModal.style.display = 'flex';
  });

  if (btnCancelEditAuthor) {
    btnCancelEditAuthor.addEventListener('click', function () { editAuthorModal.style.display = 'none'; });
  }
  if (editAuthorModal) {
    editAuthorModal.addEventListener('click', function (e) {
      if (e.target === editAuthorModal) editAuthorModal.style.display = 'none';
    });
  }

  // Wire up controls
  document.getElementById('filter-type').addEventListener('change', function () {
    currentFilter = this.value;
    renderAuthors();
  });

  document.getElementById('sort-authors').addEventListener('change', function () {
    currentSort = this.value;
    renderAuthors();
  });

  // Initial render
  renderAuthors();

})();
