import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { ScholarshipCard, SchemeCard } from '../components/CatalogCards.jsx';
import {
  Disclaimer, EmptyState, ErrorState, LoadingState,
} from '../components/SiteShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const steps = [
  {
    number: '01',
    title: 'Tell us about yourself',
    text: 'Add a few profile details. You decide what to share.',
  },
  {
    number: '02',
    title: 'Explore opportunities',
    text: 'Browse scholarship and government scheme information in one place.',
  },
  {
    number: '03',
    title: 'Check the details',
    text: 'Review eligibility checks and confirm everything with the official source.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [scholarships, setScholarships] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    const savedRequest = user
      ? api.get('/saved')
      : Promise.resolve({ data: { items: [] } });
    Promise.all([
      api.get('/scholarships', { params: { limit: 3, sort: 'newest' } }),
      api.get('/schemes', { params: { limit: 3, sort: 'newest' } }),
      savedRequest,
    ])
      .then(([scholarshipResponse, schemeResponse, savedResponse]) => {
        if (!active) return;
        setScholarships(scholarshipResponse.data.items || []);
        setSchemes(schemeResponse.data.items || []);
        setSavedIds(new Set((savedResponse.data.items || [])
          .map((saved) => saved.scholarship?._id)
          .filter(Boolean)));
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user, retryKey]);

  function changeSaved(id, saved) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (saved) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function search(event) {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/scholarships?q=${encodeURIComponent(term)}` : '/scholarships');
  }

  return (
    <main>
      <section className="hero">
        <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
        <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
        <div className="hero-content page-wrap">
          <div className="hero-copy">
            <span className="hero-kicker"><span className="kicker-dot" /> A clearer way to find support</span>
            <h1>Find the support<br />that <em>moves you forward.</em></h1>
            <p>Explore scholarships and government schemes, understand the requirements, and take your next step with confidence.</p>
            <form className="hero-search" onSubmit={search} role="search">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <label className="sr-only" htmlFor="home-search">Search scholarships</label>
              <input
                id="home-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Scholarship name, provider or keyword"
              />
              <button className="button button-primary" type="submit">Search opportunities</button>
            </form>
            <div className="hero-links">
              <Link to="/eligibility">Check your eligibility <span aria-hidden="true">→</span></Link>
              <span>Free to explore · No application fees</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-sun" />
            <div className="hero-card hero-card-main">
              <div className="hero-card-icon">S</div>
              <div>
                <span>YOUR NEXT STEP</span>
                <strong>Opportunity found</strong>
              </div>
              <span className="hero-check">✓</span>
            </div>
            <div className="hero-card hero-card-small">
              <span className="hero-small-mark">✦</span>
              <div>
                <span>ONE PLACE</span>
                <strong>Many possibilities</strong>
              </div>
            </div>
            <div className="hero-stairs">
              <i /><i /><i /><i /><i />
            </div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>Designed to make public support easier to navigate</span>
          <span className="hero-scroll" aria-hidden="true">↓</span>
        </div>
      </section>

      <section className="section page-wrap featured-section" id="opportunities">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Explore opportunities</span>
            <h2>Start with what’s available</h2>
            <p>Browse public information and check every detail with the official authority.</p>
          </div>
          <Link className="text-link" to="/scholarships">View all scholarships <span aria-hidden="true">→</span></Link>
        </div>
        {loading ? (
          <LoadingState label="Finding opportunities…" />
        ) : loadError ? (
          <ErrorState
            message={loadError}
            onRetry={() => setRetryKey((value) => value + 1)}
          />
        ) : scholarships.length ? (
          <div className="catalog-grid">
            {scholarships.map((item) => (
              <ScholarshipCard
                key={item._id}
                scholarship={item}
                initiallySaved={savedIds.has(item._id)}
                onSavedChange={changeSaved}
              />
            ))}
          </div>
        ) : (
          <EmptyState title="Scholarships are being added">
            Explore government schemes in the meantime, or check back later.
          </EmptyState>
        )}
        <div className="scheme-preview">
          <div className="scheme-preview-heading">
            <div>
              <span className="eyebrow">Beyond education</span>
              <h2>Government schemes</h2>
            </div>
            <Link className="text-link" to="/schemes">Explore schemes <span aria-hidden="true">→</span></Link>
          </div>
          {loading ? (
            <LoadingState label="Loading schemes…" />
          ) : loadError ? (
            <p className="load-error-note">Scheme information could not be loaded. Use the retry button above.</p>
          ) : schemes.length ? (
            <div className="catalog-grid">
              {schemes.map((item) => <SchemeCard key={item._id} scheme={item} />)}
            </div>
          ) : (
            <EmptyState title="No schemes to show yet">
              The scheme catalogue will appear here when information is available.
            </EmptyState>
          )}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="page-wrap">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Simple by design</span>
              <h2>A small step toward a big opportunity</h2>
            </div>
            <Link className="button button-outline" to="/eligibility">Check my eligibility</Link>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="trust-section page-wrap">
        <div className="trust-panel">
          <div className="trust-mark" aria-hidden="true">◎</div>
          <div>
            <span className="eyebrow">Your information, your choice</span>
            <h2>Know what’s verified. Know what to confirm.</h2>
            <p>We show verification status clearly. Eligibility results are an initial guide, not a decision from the scheme authority.</p>
          </div>
          <Link className="button button-light" to="/scholarships">Explore opportunities</Link>
        </div>
        <div className="contact-strip">
          <div>
            <span className="eyebrow">Need a starting point?</span>
            <h2>Tell us what you’re looking for.</h2>
          </div>
          <p>Search by scholarship name, provider, or a keyword that matters to you.</p>
          <button type="button" className="button button-primary" onClick={() => document.getElementById('home-search')?.focus()}>
            Search the catalogue <span aria-hidden="true">↑</span>
          </button>
        </div>
        <Disclaimer />
      </section>
    </main>
  );
}
