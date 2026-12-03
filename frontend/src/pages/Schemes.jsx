import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { SchemeCard } from '../components/CatalogCards.jsx';
import {
  EmptyState, ErrorState, LoadingState, PageHeading,
} from '../components/SiteShell.jsx';

const blankFilters = { q: '', state: '', level: '', category: '', maxIncome: '' };

function queryFromFilters(filters, page) {
  const params = { page, limit: 9, sort: 'newest' };
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '') params[key] = value;
  }
  return params;
}

export default function Schemes() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...blankFilters,
    q: searchParams.get('q') || '',
  }));
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    api.get('/schemes', { params: queryFromFilters(applied, page) })
      .then(({ data }) => {
        if (!active) return;
        setItems(data.items || []);
        setPagination(data.pagination || null);
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [applied, page, retryKey]);

  function submitFilters(event) {
    event.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  }

  function resetFilters() {
    setFilters(blankFilters);
    setApplied(blankFilters);
    setPage(1);
  }

  return (
    <main className="page-wrap page-content">
      <PageHeading
        eyebrow="Public support"
        title="Government schemes, made easier to explore."
        description="Browse scheme information by location and level. Always confirm current requirements with the official authority."
      />
      <form className="filter-panel" onSubmit={submitFilters}>
        <div className="filter-search">
          <label htmlFor="scheme-search">Search government schemes</label>
          <input
            id="scheme-search"
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            placeholder="Scheme name or keyword"
          />
        </div>
        <div className="filters-grid filters-grid-compact">
          <label className="form-field">
            <span>State</span>
            <input value={filters.state} onChange={(event) => setFilters({ ...filters, state: event.target.value })} placeholder="Any state" />
          </label>
          <label className="form-field">
            <span>Scheme level</span>
            <select value={filters.level} onChange={(event) => setFilters({ ...filters, level: event.target.value })}>
              <option value="">All levels</option>
              <option value="Central">Central</option>
              <option value="State">State</option>
            </select>
          </label>
          <label className="form-field">
            <span>Category</span>
            <input value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} placeholder="Any category" />
          </label>
          <label className="form-field">
            <span>Maximum annual income (₹)</span>
            <input type="number" min="0" value={filters.maxIncome} onChange={(event) => setFilters({ ...filters, maxIncome: event.target.value })} placeholder="No limit" />
          </label>
        </div>
        <div className="filter-actions">
          <button type="submit" className="button button-primary">Apply filters <span aria-hidden="true">→</span></button>
          <button type="button" className="button button-quiet" onClick={resetFilters}>Clear filters</button>
        </div>
      </form>
      <div className="results-toolbar">
        <p>{pagination ? `${pagination.total} ${pagination.total === 1 ? 'scheme' : 'schemes'} found` : 'Government schemes'}</p>
        <span>Unverified information is labelled clearly</span>
      </div>
      {loading ? (
        <LoadingState label="Loading government schemes…" />
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => setRetryKey((value) => value + 1)}
        />
      ) : items.length ? (
        <>
          <div className="catalog-grid">
            {items.map((item) => <SchemeCard key={item._id} scheme={item} />)}
          </div>
          {pagination?.pages > 1 && (
            <nav className="pagination" aria-label="Government scheme pages">
              <button
                type="button"
                className="button button-outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>
              <span>Page {pagination.page} of {pagination.pages}</span>
              <button
                type="button"
                className="button button-outline"
                disabled={page >= pagination.pages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          title="No schemes match those filters"
          action={<button className="button button-outline" type="button" onClick={resetFilters}>Clear filters</button>}
        >
          Try a broader search or remove a filter to see more scheme information.
        </EmptyState>
      )}
    </main>
  );
}
