import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import { ScholarshipCard } from '../components/CatalogCards.jsx';
import {
  EmptyState, ErrorState, LoadingState, PageHeading,
} from '../components/SiteShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const blankFilters = {
  q: '', state: '', category: '', maxIncome: '', educationLevel: '', course: '', level: '',
};

function queryFromFilters(filters, page) {
  const params = { page, limit: 9, sort: 'newest' };
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '') params[key] = value;
  }
  return params;
}

export default function Scholarships() {
  const { user } = useAuth();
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
  const [savedIds, setSavedIds] = useState(new Set());
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user) {
      setSavedIds(new Set());
      return () => { active = false; };
    }
    api.get('/saved')
      .then(({ data }) => {
        if (active) {
          setSavedIds(new Set((data.items || [])
            .map((saved) => saved.scholarship?._id)
            .filter(Boolean)));
        }
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    api.get('/scholarships', { params: queryFromFilters(applied, page) })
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

  function changeSaved(id, saved) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (saved) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <main className="page-wrap page-content">
      <PageHeading
        eyebrow="Scholarship finder"
        title="Find a scholarship for your next step."
        description="Search and filter the catalogue. Review verification and deadline information before you apply."
      />
      <form className="filter-panel" onSubmit={submitFilters}>
        <div className="filter-search">
          <label htmlFor="scholarship-search">Search scholarships</label>
          <input
            id="scholarship-search"
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            placeholder="Name, provider or keyword"
          />
        </div>
        <div className="filters-grid">
          <label className="form-field">
            <span>State</span>
            <input value={filters.state} onChange={(event) => setFilters({ ...filters, state: event.target.value })} placeholder="Any state" />
          </label>
          <label className="form-field">
            <span>Category</span>
            <input value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} placeholder="Any category" />
          </label>
          <label className="form-field">
            <span>Maximum annual income (₹)</span>
            <input type="number" min="0" value={filters.maxIncome} onChange={(event) => setFilters({ ...filters, maxIncome: event.target.value })} placeholder="No limit" />
          </label>
          <label className="form-field">
            <span>Education level</span>
            <input value={filters.educationLevel} onChange={(event) => setFilters({ ...filters, educationLevel: event.target.value })} placeholder="Any education level" />
          </label>
          <label className="form-field">
            <span>Course</span>
            <input value={filters.course} onChange={(event) => setFilters({ ...filters, course: event.target.value })} placeholder="Any course" />
          </label>
          <label className="form-field">
            <span>Provider level</span>
            <select value={filters.level} onChange={(event) => setFilters({ ...filters, level: event.target.value })}>
              <option value="">All levels</option>
              <option value="Central">Central</option>
              <option value="State">State</option>
              <option value="Private">Private</option>
            </select>
          </label>
        </div>
        <div className="filter-actions">
          <button type="submit" className="button button-primary">Apply filters <span aria-hidden="true">→</span></button>
          <button type="button" className="button button-quiet" onClick={resetFilters}>Clear filters</button>
        </div>
      </form>
      <div className="results-toolbar">
        <p>{pagination ? `${pagination.total} ${pagination.total === 1 ? 'scholarship' : 'scholarships'} found` : 'Scholarships'}</p>
        <span>Check official sources before applying</span>
      </div>
      {loading ? (
        <LoadingState label="Loading scholarships…" />
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => setRetryKey((value) => value + 1)}
        />
      ) : items.length ? (
        <>
          <div className="catalog-grid">
            {items.map((item) => (
              <ScholarshipCard
                key={item._id}
                scholarship={item}
                initiallySaved={savedIds.has(item._id)}
                onSavedChange={changeSaved}
              />
            ))}
          </div>
          {pagination?.pages > 1 && (
            <nav className="pagination" aria-label="Scholarship pages">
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
          title="No scholarships match those filters"
          action={<button className="button button-outline" type="button" onClick={resetFilters}>Clear filters</button>}
        >
          Try a broader search or remove a filter to see more opportunities.
        </EmptyState>
      )}
    </main>
  );
}
