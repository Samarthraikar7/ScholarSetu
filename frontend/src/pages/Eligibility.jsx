import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import { externalUrl } from '../components/CatalogCards.jsx';
import ProfileFields, { normalizeProfile } from '../components/ProfileFields.jsx';
import {
  Disclaimer, EmptyState, ErrorState, LoadingState, PageHeading,
} from '../components/SiteShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const RESULTS_KEY = 'scholarsetu_eligibility_results';

export default function EligibilityChecker() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => normalizeProfile());
  const [loading, setLoading] = useState(Boolean(user));
  const [checking, setChecking] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileRetryKey, setProfileRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLoading(false);
      setProfileError('');
      return () => { active = false; };
    }
    setLoading(true);
    setProfileError('');
    api.get('/profile')
      .then(({ data }) => {
        if (active) setProfile(normalizeProfile(data.profile || {}));
      })
      .catch((error) => {
        if (active) setProfileError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user, profileRetryKey]);

  async function runCheck(payload) {
    setChecking(true);
    try {
      const { data } = await api.post('/eligibility/check', {
        state: payload.state,
        profile: payload.profile,
      });
      window.sessionStorage.setItem(RESULTS_KEY, JSON.stringify(data));
      navigate('/eligibility/results', { state: { results: data } });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="page-wrap page-content eligibility-page">
      <PageHeading
        eyebrow="Eligibility checker"
        title="See how your profile compares."
        description="Share what you know to check available opportunities. Missing information is marked for follow-up, never guessed."
      />
      {user && (
        <div className="saved-profile-note">
          <span className="saved-profile-icon" aria-hidden="true">✓</span>
          <span>We started with your saved profile. You can update these details before checking.</span>
          <Link to="/profile">Edit profile</Link>
        </div>
      )}
      {loading ? (
        <LoadingState label="Loading your saved profile…" />
      ) : profileError ? (
        <div className="eligibility-load-error">
          <ErrorState
            title="Your saved profile could not be loaded"
            message={profileError}
            onRetry={() => setProfileRetryKey((value) => value + 1)}
          />
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setProfile(normalizeProfile());
              setProfileError('');
            }}
          >
            Continue with a blank profile
          </button>
        </div>
      ) : (
        <ProfileFields
          initial={profile}
          onSubmit={runCheck}
          submitting={checking}
          submitLabel="Check my eligibility"
          intro="Fill in the details you have. If a scholarship has a rule that needs information you leave blank, your result will say so."
        />
      )}
      <div className="eligibility-footnote">
        <span className="footnote-icon" aria-hidden="true">i</span>
        <p>Eligibility checks compare the details you provide with the rules currently listed in the catalogue. They are a guide, not an official decision.</p>
      </div>
    </main>
  );
}

function readStoredResults() {
  try {
    const stored = window.sessionStorage.getItem(RESULTS_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function EligibilityResultCard({ result }) {
  const item = result.item || {};
  const checks = result.checks || [];
  const officialLink = externalUrl(item.applyUrl || item.officialWebsite);
  const deadline = result.deadlineStatus;
  return (
    <article className="eligibility-result-card">
      <div className="result-card-heading">
        <div>
          <span className="catalog-level">{result.type === 'scheme' ? 'Government scheme' : item.level || 'Scholarship'}</span>
          <h3>{item.name || 'Opportunity'}</h3>
          {item.provider && <p>{item.provider}</p>}
          <span className={`verification-badge ${item.isVerified ? 'badge-verified' : 'badge-unverified'}`}>
            <span aria-hidden="true">{item.isVerified ? '✓' : '!'}</span>
            {item.isVerified ? 'Verified details' : 'Unverified details'}
          </span>
        </div>
        <span className={`result-status result-status-${result.status?.toLowerCase()}`}>
          {result.status === 'ELIGIBLE' ? 'Potential match' : result.status === 'NOT_ELIGIBLE' ? 'Does not match' : 'More information needed'}
        </span>
      </div>
      <div className="check-list">
        {checks.length ? checks.map((check, index) => (
          <div className="check-row" key={`${check.rule}-${index}`}>
            <span className={`check-symbol ${check.passed === true ? 'check-pass' : check.passed === false ? 'check-fail' : 'check-missing'}`} aria-hidden="true">
              {check.passed === true ? '✓' : check.passed === false ? '×' : '?'}
            </span>
            <div>
              <strong>{check.rule.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}</strong>
              <p>{check.reason}</p>
            </div>
          </div>
        )) : (
          <p className="no-rule-note">No structured eligibility restrictions are currently listed. Confirm the full criteria with the official authority.</p>
        )}
      </div>
      <div className="result-deadline">
        <span>Deadline</span>
        <strong>{deadline?.message || 'Not announced. Check the official website.'}</strong>
      </div>
      {item.documents?.length > 0 && (
        <div className="result-documents">
          <strong>Documents listed</strong>
          <ul>{item.documents.map((document, index) => <li key={`${document}-${index}`}>{document}</li>)}</ul>
        </div>
      )}
      <div className="result-card-actions">
        {officialLink ? (
          <a className="button button-primary" href={officialLink} target="_blank" rel="noopener noreferrer">
            Apply on Official Website <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <span className="link-unavailable">Official application link not listed</span>
        )}
        {item.isVerified === false && <span className="unverified-note">Details not verified</span>}
      </div>
    </article>
  );
}

function ResultGroup({ title, description, results, tone }) {
  return (
    <section className={`result-group result-group-${tone}`}>
      <div className="result-group-heading">
        <span aria-hidden="true">{tone === 'positive' ? '✓' : tone === 'negative' ? '×' : 'i'}</span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <strong>{results.length}</strong>
      </div>
      {results.length ? (
        <div className="result-list">
          {results.map((result, index) => (
            <EligibilityResultCard key={`${result.type}-${result.item?.id || index}`} result={result} />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing in this section yet" />
      )}
    </section>
  );
}

export function EligibilityResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const data = useMemo(() => location.state?.results || readStoredResults(), [location.state]);

  if (!data?.results) {
    return (
      <main className="page-wrap page-content">
        <PageHeading eyebrow="Eligibility results" title="No check to show yet." />
        <EmptyState
          title="Start with a few profile details"
          action={<Link className="button button-primary" to="/eligibility">Go to the checker</Link>}
        >
          We keep your latest result in this browser session.
        </EmptyState>
      </main>
    );
  }

  const eligible = data.results.filter((result) => result.status === 'ELIGIBLE');
  const notEligible = data.results.filter((result) => result.status === 'NOT_ELIGIBLE');
  const partial = data.results.filter((result) => result.status === 'PARTIAL_INFO');

  return (
    <main className="page-wrap page-content results-page">
      <PageHeading
        eyebrow="Your eligibility results"
        title="A starting point, tailored to you."
        description={`We checked ${data.results.length} ${data.results.length === 1 ? 'opportunity' : 'opportunities'} against the profile information you provided.`}
      >
        <button type="button" className="button button-outline" onClick={() => navigate('/eligibility')}>
          Update details
        </button>
      </PageHeading>
      <div className="summary-strip">
        <div><strong>{eligible.length}</strong><span>Potential matches</span></div>
        <div><strong>{partial.length}</strong><span>Need more information</span></div>
        <div><strong>{notEligible.length}</strong><span>Do not match listed rules</span></div>
      </div>
      <ResultGroup
        tone="positive"
        title="You are eligible"
        description="These opportunities match the profile details and structured rules currently listed."
        results={eligible}
      />
      <ResultGroup
        tone="negative"
        title="You are not eligible"
        description="At least one listed requirement does not match your profile."
        results={notEligible}
      />
      <ResultGroup
        tone="information"
        title="More information needed"
        description="Complete the missing details to get a more useful comparison."
        results={partial}
      />
      <Disclaimer className="results-disclaimer" />
    </main>
  );
}
