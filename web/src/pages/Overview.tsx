import { useMemo, useState } from 'react';
import { Doughnut, Line } from 'react-chartjs-2';
import { useLibrary } from '../lib/LibraryContext';
import {
  computeFormatData, computeGenderData, computeKpis, computeLanguageData,
  computeTimelineData, computeAuthorsData, expandVolumes,
} from '../lib/aggregations';
import { DOUGHNUT_OPTS, LINE_OPTS, PALETTE } from '../components/charts';
import { deleteBook } from '../lib/data';
import { stars } from '../lib/format';
import type { Book } from '../lib/types';
import MapPanel from '../components/MapPanel';
import AddBookModal from '../components/AddBookModal';
import BookDetailModal from '../components/BookDetailModal';
import EditBookModal from '../components/EditBookModal';

export default function Overview() {
  const { books, authors, loading, error, reload } = useLibrary();
  const [timelineView, setTimelineView] = useState<'ano' | 'mes'>('ano');
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState<Book | null>(null);
  const [editing, setEditing] = useState<Book | null>(null);

  // The overview mirrors the old dashboard: stats over read ("lido") books only.
  const read = useMemo(() => books.filter((b) => b.status === 'lido'), [books]);
  // Statistics count an omnibus as the books inside it; the table below keeps
  // listing real rows, since its edit/delete act on actual book ids.
  const counted = useMemo(() => expandVolumes(read), [read]);
  const kpis = useMemo(() => computeKpis(counted), [counted]);
  const timeline = useMemo(() => computeTimelineData(counted, timelineView), [counted, timelineView]);
  const formatData = useMemo(() => computeFormatData(counted), [counted]);
  const languageData = useMemo(() => computeLanguageData(counted), [counted]);
  const authorsData = useMemo(() => computeAuthorsData(counted, authors), [counted, authors]);
  const genderData = useMemo(() => computeGenderData(authorsData), [authorsData]);

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  const doughnut = (data: { name: string; value: number }[]) => ({
    labels: data.map((d) => d.name),
    datasets: [{ data: data.map((d) => d.value), backgroundColor: PALETTE, borderWidth: 0 }],
  });

  return (
    <>
      <div className="kpi-cards">
        <Kpi label="Livros" value={kpis.total_books} line="line-blue" />
        <Kpi label="Páginas" value={kpis.total_pages} line="line-purple" />
        <Kpi label="Nota média" value={kpis.avg_rating} line="line-yellow" />
        <Kpi label="Países" value={kpis.countries_count} line="line-green" />
      </div>

      <MapPanel books={counted} />

      <div className="chart-container">
        <div className="chart-header-flex">
          <h3>Linha do tempo</h3>
          <div className="toggle-group">
            <button type="button" className={timelineView === 'ano' ? 'active' : ''} onClick={() => setTimelineView('ano')}>Ano</button>
            <button type="button" className={timelineView === 'mes' ? 'active' : ''} onClick={() => setTimelineView('mes')}>Mês</button>
          </div>
        </div>
        <div style={{ height: 260 }}>
          <Line data={{
            labels: timeline.map((t) => t.label),
            datasets: [{ data: timeline.map((t) => t.count), borderColor: '#6c8cff', backgroundColor: 'rgba(108,140,255,.2)', fill: true, tension: 0.3 }],
          }} options={LINE_OPTS} />
        </div>
      </div>

      <div className="bottom-metrics-grid">
        <div className="chart-container flex-col-center"><h3>Formato</h3><div style={{ height: 220 }}><Doughnut data={doughnut(formatData)} options={DOUGHNUT_OPTS} /></div></div>
        <div className="chart-container flex-col-center"><h3>Idioma</h3><div style={{ height: 220 }}><Doughnut data={doughnut(languageData)} options={DOUGHNUT_OPTS} /></div></div>
        <div className="chart-container flex-col-center"><h3>Gênero do autor</h3><div style={{ height: 220 }}><Doughnut data={doughnut(genderData)} options={DOUGHNUT_OPTS} /></div></div>
      </div>

      <div className="my-books-section">
        <div className="chart-header-flex">
          <h3 className="my-books-title">Meus livros lidos <span className="my-books-count">{read.length}</span></h3>
          <button type="button" className="btn-add-book" onClick={() => setAdding(true)}>+ Adicionar livro</button>
        </div>
        <div className="my-books-table-wrap">
          <table className="my-books-table">
            <thead><tr><th></th><th>Título</th><th>Autor</th><th>Nota</th><th>Págs</th><th></th></tr></thead>
            <tbody>
              {read.map((b) => (
                <tr key={b.id}>
                  <td className="book-cover-cell">
                    {b.cover_url ? <img className="book-row-cover" src={b.cover_url} alt="" />
                      : <div className="book-row-cover-empty">{b.title.slice(0, 1)}</div>}
                  </td>
                  <td className="book-title-cell" onClick={() => setDetail(b)} style={{ cursor: 'pointer' }}>{b.title}</td>
                  <td>{b.author_name}</td>
                  <td>{stars(b.rating)}</td>
                  <td>{b.pages || '—'}</td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn-modal-confirm" onClick={() => setEditing(b)}>Editar</button>
                    <button type="button" className="btn-delete-book"
                      onClick={async () => { if (confirm(`Excluir "${b.title}"?`)) { await deleteBook(b.id); await reload(); } }}>
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {adding && <AddBookModal onClose={() => setAdding(false)} onSaved={async () => { setAdding(false); await reload(); }} />}
      {detail && <BookDetailModal book={detail} onClose={() => setDetail(null)} onEdit={() => { setEditing(detail); setDetail(null); }} />}
      {editing && <EditBookModal book={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
    </>
  );
}

function Kpi({ label, value, line }: { label: string; value: number; line: string }) {
  return (
    <div className="card">
      <div className={`card-line ${line}`} />
      <div className="card-header">{label}</div>
      <div className="card-value">{value}</div>
    </div>
  );
}
