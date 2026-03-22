(function () {
  'use strict';

  // Read embedded data
  const countryData = JSON.parse(document.getElementById('country-data').textContent);
  const booksByCountry = JSON.parse(document.getElementById('books-by-country').textContent);

  // Build ISO ↔ data lookups
  const isoToCount = {};
  const isoToName = {};
  countryData.forEach(function (c) {
    if (c.iso) {
      isoToCount[c.iso] = c.count;
      isoToName[c.iso] = c.name;
    }
  });

  var selectedISO = null;
  var map = null;
  var geojsonLayer = null;

  function styleFeature(feature) {
    var iso = feature.properties['ISO3166-1-Alpha-2'];
    var hasBooks = iso && isoToCount[iso];
    var isSelected = iso && iso === selectedISO;
    return {
      fillColor: isSelected ? '#dc2626' : (hasBooks ? '#ef4444' : '#1a1a1e'),
      fillOpacity: 1,
      color: '#2a2a2e',
      weight: 0.5,
    };
  }

  function showCountryPanel(isoCode) {
    var name = isoToName[isoCode];
    if (!name) return;
    var books = booksByCountry[name] || [];
    var panel = document.getElementById('country-panel');
    var locked = isoCode === selectedISO;

    var html = '<div class="panel-content">';
    html += '<h4 class="country-title">' + escapeHtml(name) + '</h4>';
    html += '<p class="country-stats">' + books.length + ' livro(s) lido(s)' + (locked ? ' (Fixo)' : '') + '</p>';
    html += '<div class="book-list">';

    books.forEach(function (book) {
      html += '<div class="book-item">';
      if (book.URL_CAPA) {
        html += '<img src="' + escapeHtml(book.URL_CAPA) + '" alt="' + escapeHtml(book.TITULO) + '" class="book-cover-img" onerror="this.style.display=\'none\'">';
      } else {
        html += '<div class="book-cover-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></div>';
      }
      html += '<div class="book-item-details">';
      html += '<div class="book-title">' + escapeHtml(book.TITULO) + '</div>';
      html += '<div class="book-author">' + escapeHtml(book.AUTOR || '') + '</div>';
      html += '<div class="book-meta">Nota: ' + (book.NOTA || '—') + ' • ' + escapeHtml(book.FORMATO || '') + '</div>';
      html += '</div></div>';
    });

    html += '</div></div>';
    panel.innerHTML = html;
  }

  function hideCountryPanel() {
    var panel = document.getElementById('country-panel');
    panel.innerHTML = '<div class="panel-empty"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><p>Clique em um país vermelho no mapa para fixar os livros lidos.</p></div>';
  }

  function onEachFeature(feature, layer) {
    var iso = feature.properties['ISO3166-1-Alpha-2'];
    var hasBooks = iso && isoToCount[iso];

    layer.on({
      mouseover: function () {
        if (hasBooks && !selectedISO) {
          showCountryPanel(iso);
        }
        if (hasBooks) {
          layer.setStyle({ fillColor: selectedISO === iso ? '#dc2626' : '#f87171' });
        }
      },
      mouseout: function () {
        if (!selectedISO) {
          hideCountryPanel();
        }
        layer.setStyle(styleFeature(feature));
      },
      click: function () {
        if (!hasBooks) return;
        if (selectedISO === iso) {
          // Deselect
          selectedISO = null;
          geojsonLayer.resetStyle(layer);
          hideCountryPanel();
        } else {
          // Select new
          var prev = selectedISO;
          selectedISO = iso;
          // Re-style all layers
          geojsonLayer.eachLayer(function (l) {
            geojsonLayer.resetStyle(l);
          });
          showCountryPanel(iso);
        }
      }
    });
  }

  function initMap(geojsonData) {
    map = L.map('leaflet-map', {
      zoomControl: false,
      attributionControl: false,
      dragging: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
    }).setView([20, 0], 2);

    geojsonLayer = L.geoJSON(geojsonData, {
      style: styleFeature,
      onEachFeature: onEachFeature,
    }).addTo(map);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Load GeoJSON
  fetch('/static/dashboard/geo/countries.geojson')
    .then(function (r) { return r.json(); })
    .then(function (data) { initMap(data); })
    .catch(function (err) {
      console.error('Failed to load countries.geojson:', err);
      document.getElementById('leaflet-map').innerHTML = '<p style="color:#a1a1aa;padding:20px">Mapa não disponível.</p>';
    });

})();
