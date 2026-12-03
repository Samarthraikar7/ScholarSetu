import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export function externalUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function VerificationBadge({ verified }) {
  return (
    <span className={`verification-badge ${verified ? 'badge-verified' : 'badge-unverified'}`}>
      <span aria-hidden="true">{verified ? '✓' : '!'}</span>
      {verified ? 'Verified' : 'Unverified'}
    </span>
  );
}

function ListItems({ title, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div className="card-list">
      <strong>{title}</strong>
      <ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
    </div>
  );
}

export function ScholarshipCard({ scholarship, initiallySaved = false, onSavedChange }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(initiallySaved);
  const [saving, setSaving] = useState(false);

  useEffect(() => setSaved(initiallySaved), [initiallySaved]);

  async function toggleSaved() {
    if (!user) {
      toast('Sign in to save scholarships.');
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      if (saved) {
        await api.delete(`/saved/${scholarship._id}`);
        setSaved(false);
        toast.success('Removed from your saved scholarships.');
      } else {
        await api.post(`/saved/${scholarship._id}`);
        setSaved(true);
        toast.success('Scholarship saved.');
      }
      onSavedChange?.(scholarship._id, !saved);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const officialLink = externalUrl(scholarship.applyUrl || scholarship.officialWebsite);
  const deadline = scholarship.deadlineVerified && scholarship.lastDate
    ? new Date(scholarship.lastDate).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    })
    : 'Not verified – check official website';
  const amount = scholarship.amountVerified && scholarship.amountText
    ? scholarship.amountText
    : 'Not verified – check official website';
  const regions = scholarship.states?.filter((state) => state.toUpperCase() !== 'ALL').join(', ')
    || 'All India';

  return (
    <article className="catalog-card">
      <div className="catalog-card-top">
        <span className="catalog-level">{scholarship.level || 'Scholarship'}</span>
        <VerificationBadge verified={scholarship.isVerified} />
      </div>
      <h2>{scholarship.name}</h2>
      <p className="catalog-provider">{scholarship.provider || 'Scholarship provider not listed'}</p>
      <p className="catalog-description">{scholarship.description || 'Details are being updated. Check the official website before applying.'}</p>
      <div className="catalog-facts">
        <div>
          <span>Potential award</span>
          <strong>{amount}</strong>
        </div>
        <div>
          <span>Application deadline</span>
          <strong>{deadline}</strong>
        </div>
        <div>
          <span>Available in</span>
          <strong>{regions}</strong>
        </div>
      </div>
      <ListItems title="Benefits" items={scholarship.benefits} />
      <ListItems title="Documents to prepare" items={scholarship.documents} />
      <div className="catalog-card-actions">
        <button
          type="button"
          className={`button ${saved ? 'button-outline' : 'button-soft'}`}
          onClick={toggleSaved}
          disabled={saving}
          aria-pressed={saved}
        >
          {saving ? 'Updating…' : saved ? '♥ Saved' : '♡ Save'}
        </button>
        {officialLink ? (
          <a className="button button-primary" href={officialLink} target="_blank" rel="noopener noreferrer">
            Official website <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <span className="link-unavailable">Application link not listed</span>
        )}
      </div>
    </article>
  );
}

export function SchemeCard({ scheme }) {
  const officialLink = externalUrl(scheme.officialWebsite);
  return (
    <article className="catalog-card scheme-card">
      <div className="catalog-card-top">
        <span className="catalog-level">{scheme.level || 'Government scheme'}</span>
        <VerificationBadge verified={scheme.isVerified} />
      </div>
      <h2>{scheme.name}</h2>
      <p className="catalog-provider">
        {scheme.state || 'Central'}{scheme.state ? ' state scheme' : ' government scheme'}
      </p>
      <p className="catalog-description">{scheme.description || 'Details are being updated. Check the official website before applying.'}</p>
      {scheme.benefits?.length > 0 && <ListItems title="Benefits" items={scheme.benefits} />}
      {scheme.eligibilityCriteria?.text ? (
        <div className="scheme-criteria">
          <strong>Eligibility information</strong>
          <p>{scheme.eligibilityCriteria.text}</p>
          {!scheme.isVerified && <span>Criteria not verified — confirm with the official authority.</span>}
        </div>
      ) : (
        <p className="unverified-note">Eligibility details not verified — check the official website.</p>
      )}
      <ListItems title="Documents to prepare" items={scheme.documents} />
      <div className="catalog-card-actions">
        {officialLink ? (
          <a className="button button-primary" href={officialLink} target="_blank" rel="noopener noreferrer">
            Official website <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <span className="link-unavailable">Official website not listed</span>
        )}
      </div>
    </article>
  );
}
