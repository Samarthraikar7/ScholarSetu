import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import ProfileFields from '../components/ProfileFields.jsx';
import { ErrorState, LoadingState, PageHeading } from '../components/SiteShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    api.get('/profile')
      .then(({ data }) => {
        if (active) setProfile(data.profile || {});
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  async function saveProfile(payload) {
    setSaving(true);
    try {
      const { data } = await api.put('/profile', payload);
      setProfile(data.profile);
      toast.success('Your profile has been updated.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-wrap page-content">
      <PageHeading
        eyebrow="Your profile"
        title={`A little about you, ${user?.fullName?.split(' ')[0] || 'there'}.`}
        description="A more complete profile can make eligibility checks more useful. Leave fields blank if you do not know or prefer not to share."
      />
      {loading ? (
        <LoadingState label="Loading your profile…" />
      ) : loadError ? (
        <ErrorState
          title="Your profile could not be loaded"
          message={loadError}
          onRetry={() => setRetryKey((value) => value + 1)}
        />
      ) : (
        <ProfileFields
          initial={profile || {}}
          onSubmit={saveProfile}
          submitting={saving}
          submitLabel="Save my profile"
          intro="Your details stay attached to your account and are used for your eligibility checks."
        />
      )}
    </main>
  );
}
