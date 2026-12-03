import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { ScholarshipCard } from '../components/CatalogCards.jsx';
import {
  EmptyState, ErrorState, LoadingState, PageHeading,
} from '../components/SiteShell.jsx';

export default function SavedScholarships() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    api.get('/saved')
      .then(({ data }) => {
        if (active) setItems((data.items || []).filter((saved) => saved.scholarship));
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  function handleSavedChange(id, saved) {
    if (!saved) setItems((current) => current.filter((entry) => entry.scholarship?._id !== id));
  }

  return (
    <main className="page-wrap page-content">
      <PageHeading
        eyebrow="Your shortlist"
        title="Saved scholarships."
        description="Keep opportunities close while you check their latest details and deadlines."
      />
      {loading ? (
        <LoadingState label="Loading your saved scholarships…" />
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => setRetryKey((value) => value + 1)}
        />
      ) : items.length ? (
        <div className="catalog-grid">
          {items.map((entry) => (
            <ScholarshipCard
              key={entry.scholarship._id}
              scholarship={entry.scholarship}
              initiallySaved
              onSavedChange={handleSavedChange}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing saved just yet"
          action={<Link className="button button-primary" to="/scholarships">Browse scholarships</Link>}
        >
          Save scholarships you want to come back to. They will be collected here.
        </EmptyState>
      )}
    </main>
  );
}
