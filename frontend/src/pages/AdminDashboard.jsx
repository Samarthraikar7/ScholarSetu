import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import {
  EmptyState, ErrorState, LoadingState, PageHeading,
} from '../components/SiteShell.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', symbol: '◫' },
  { id: 'scholarships', label: 'Scholarships', symbol: '▤' },
  { id: 'schemes', label: 'Government schemes', symbol: '◈' },
  { id: 'users', label: 'Users', symbol: '◉' },
];

const emptyRules = {
  allowedCategories: '',
  allowedStates: '',
  educationLevels: '',
  allowedCourses: '',
  allowedGenders: '',
  collegeTypes: '',
  minIncome: '',
  maxIncome: '',
  minAge: '',
  maxAge: '',
  minYear: '',
  maxYear: '',
  requiresDisability: '',
  extraConditionsText: '',
};

function listText(value) {
  return Array.isArray(value) ? value.join(', ') : '';
}

function listValue(value) {
  return value.split(/[\n,]/).map((part) => part.trim()).filter(Boolean);
}

function numberValue(value) {
  return value === '' || value === null || value === undefined ? null : Number(value);
}

function ruleForm(value = {}) {
  return Object.fromEntries(Object.keys(emptyRules).map((key) => [
    key,
    Array.isArray(value[key])
      ? listText(value[key])
      : value[key] === null || value[key] === undefined
        ? ''
        : String(value[key]),
  ]));
}

function rulesPayload(value) {
  return {
    allowedCategories: listValue(value.allowedCategories),
    allowedStates: listValue(value.allowedStates),
    educationLevels: listValue(value.educationLevels),
    allowedCourses: listValue(value.allowedCourses),
    allowedGenders: listValue(value.allowedGenders),
    collegeTypes: listValue(value.collegeTypes),
    minIncome: numberValue(value.minIncome),
    maxIncome: numberValue(value.maxIncome),
    minAge: numberValue(value.minAge),
    maxAge: numberValue(value.maxAge),
    minYear: numberValue(value.minYear),
    maxYear: numberValue(value.maxYear),
    requiresDisability: value.requiresDisability === ''
      ? null
      : value.requiresDisability === 'true',
    extraConditionsText: value.extraConditionsText.trim(),
  };
}

function dateInput(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

function initialScholarship(item = {}) {
  item = item ?? {};
  const rules = ruleForm(item.eligibility || {});
  return {
    name: item.name || '',
    provider: item.provider || '',
    level: item.level || 'Central',
    states: listText(item.states),
    description: item.description || '',
    benefits: listText(item.benefits),
    amountText: item.amountText || '',
    startDate: dateInput(item.startDate),
    documents: listText(item.documents),
    applyUrl: item.applyUrl || '',
    officialWebsite: item.officialWebsite || '',
    sourceUrl: item.sourceUrl || '',
    isActive: item.isActive === false ? 'false' : 'true',
    rules,
  };
}

function initialScheme(item = {}) {
  item = item ?? {};
  return {
    name: item.name || '',
    level: item.level || 'Central',
    state: item.state || '',
    description: item.description || '',
    benefits: listText(item.benefits),
    documents: listText(item.documents),
    applicationProcedure: item.applicationProcedure || '',
    officialWebsite: item.officialWebsite || '',
    criteriaText: item.eligibilityCriteria?.text || '',
    rules: ruleForm(item.eligibilityCriteria?.rules || {}),
  };
}

function initialUser(user = {}) {
  return {
    fullName: user.fullName || '',
    email: user.email || '',
    state: user.state || '',
    accountType: user.accountType || 'student',
    age: user.profile?.age ?? '',
    annualFamilyIncome: user.profile?.annualFamilyIncome ?? '',
    category: user.profile?.category || '',
    educationLevel: user.profile?.educationLevel || '',
  };
}

function textField(value, onChange, label, props = {}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} {...props} />
    </label>
  );
}

function textArea(value, onChange, label, props = {}) {
  return (
    <label className="form-field admin-field-wide">
      <span>{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} {...props} />
    </label>
  );
}

function selectField(value, onChange, label, options) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([optionValue, optionLabel]) => (
          <option value={optionValue} key={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </label>
  );
}

function RuleFields({ value, onChange }) {
  const update = (field) => (next) => onChange({ ...value, [field]: next });
  const arrays = [
    ['allowedCategories', 'Allowed categories'],
    ['allowedStates', 'Allowed states'],
    ['educationLevels', 'Education levels'],
    ['allowedCourses', 'Allowed courses'],
    ['allowedGenders', 'Allowed genders'],
    ['collegeTypes', 'College types'],
  ];
  const numbers = [
    ['minIncome', 'Minimum family income'],
    ['maxIncome', 'Maximum family income'],
    ['minAge', 'Minimum age'],
    ['maxAge', 'Maximum age'],
    ['minYear', 'Minimum study year'],
    ['maxYear', 'Maximum study year'],
  ];
  return (
    <fieldset className="admin-rules">
      <legend>Structured eligibility rules <span>Leave a rule empty when there is no restriction.</span></legend>
      <div className="field-grid">
        {arrays.map(([field, label]) => textField(
          value[field],
          update(field),
          label,
          { key: field, placeholder: 'Separate values with commas' },
        ))}
        {numbers.map(([field, label]) => textField(
          value[field],
          update(field),
          label,
          { key: field, type: 'number', min: '0', step: '1' },
        ))}
        {selectField(value.requiresDisability, update('requiresDisability'), 'Requires disability status', [
          ['', 'No restriction'],
          ['true', 'Yes'],
          ['false', 'No'],
        ])}
        {textArea(value.extraConditionsText, update('extraConditionsText'), 'Additional conditions', { rows: 3 })}
      </div>
    </fieldset>
  );
}

function ScholarshipForm({ item, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => initialScholarship(item));
  const update = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  function submit(event) {
    event.preventDefault();
    onSave({
      name: form.name.trim(),
      provider: form.provider.trim(),
      level: form.level,
      states: listValue(form.states),
      description: form.description.trim(),
      benefits: listValue(form.benefits),
      amountText: form.amountText.trim() || null,
      startDate: form.startDate || null,
      documents: listValue(form.documents),
      applyUrl: form.applyUrl.trim(),
      officialWebsite: form.officialWebsite.trim(),
      sourceUrl: form.sourceUrl.trim(),
      isActive: form.isActive === 'true',
      eligibility: rulesPayload(form.rules),
    });
  }

  return (
    <form className="admin-edit-form" onSubmit={submit}>
      <div className="field-grid">
        {textField(form.name, update('name'), 'Scholarship name', { required: true, maxLength: 200 })}
        {textField(form.provider, update('provider'), 'Provider', { maxLength: 200 })}
        {selectField(form.level, update('level'), 'Level', [
          ['Central', 'Central'], ['State', 'State'], ['Private', 'Private'],
        ])}
        {textField(form.states, update('states'), 'Available states', { placeholder: 'Blank means all India; comma-separated' })}
        {textField(form.amountText, update('amountText'), 'Award amount', { maxLength: 500, placeholder: 'Leave blank if unknown' })}
        {textField(form.startDate, update('startDate'), 'Application start date', { type: 'date' })}
        {textField(form.applyUrl, update('applyUrl'), 'Application URL', { type: 'url', maxLength: 2000 })}
        {textField(form.officialWebsite, update('officialWebsite'), 'Official website', { type: 'url', maxLength: 2000 })}
        {textField(form.sourceUrl, update('sourceUrl'), 'Source URL', { type: 'url', maxLength: 2000 })}
        {selectField(form.isActive, update('isActive'), 'Listing status', [['true', 'Active'], ['false', 'Inactive']])}
        {textArea(form.description, update('description'), 'Description', { rows: 3, maxLength: 10000 })}
        {textArea(form.benefits, update('benefits'), 'Benefits (one per line)', { rows: 3 })}
        {textArea(form.documents, update('documents'), 'Documents (one per line)', { rows: 3 })}
      </div>
      <RuleFields value={form.rules} onChange={(rules) => setForm((current) => ({ ...current, rules }))} />
      <div className="admin-modal-actions">
        <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : item?._id ? 'Save changes' : 'Create scholarship'}
        </button>
      </div>
    </form>
  );
}

function SchemeForm({ item, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => initialScheme(item));
  const update = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  function submit(event) {
    event.preventDefault();
    onSave({
      name: form.name.trim(),
      level: form.level,
      state: form.state.trim() || null,
      description: form.description.trim(),
      benefits: listValue(form.benefits),
      documents: listValue(form.documents),
      applicationProcedure: form.applicationProcedure.trim(),
      officialWebsite: form.officialWebsite.trim(),
      eligibilityCriteria: {
        text: form.criteriaText.trim(),
        rules: rulesPayload(form.rules),
      },
    });
  }

  return (
    <form className="admin-edit-form" onSubmit={submit}>
      <div className="field-grid">
        {textField(form.name, update('name'), 'Scheme name', { required: true, maxLength: 200 })}
        {selectField(form.level, update('level'), 'Level', [['Central', 'Central'], ['State', 'State']])}
        {textField(form.state, update('state'), 'State', { maxLength: 100, placeholder: 'Leave blank for central schemes' })}
        {textField(form.officialWebsite, update('officialWebsite'), 'Official website', { type: 'url', maxLength: 2000 })}
        {textArea(form.description, update('description'), 'Description', { rows: 3, maxLength: 10000 })}
        {textArea(form.criteriaText, update('criteriaText'), 'Eligibility criteria (plain-language summary)', { rows: 3, maxLength: 5000 })}
        {textArea(form.benefits, update('benefits'), 'Benefits (one per line)', { rows: 3 })}
        {textArea(form.documents, update('documents'), 'Documents (one per line)', { rows: 3 })}
        {textArea(form.applicationProcedure, update('applicationProcedure'), 'Application procedure', { rows: 3, maxLength: 10000 })}
      </div>
      <RuleFields value={form.rules} onChange={(rules) => setForm((current) => ({ ...current, rules }))} />
      <div className="admin-modal-actions">
        <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : item?._id ? 'Save changes' : 'Create scheme'}
        </button>
      </div>
    </form>
  );
}

function UserForm({ item, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => initialUser(item));
  const update = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  function submit(event) {
    event.preventDefault();
    onSave({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      state: form.state.trim() || null,
      accountType: form.accountType,
      profile: {
        age: numberValue(String(form.age)),
        annualFamilyIncome: numberValue(String(form.annualFamilyIncome)),
        category: form.category.trim() || null,
        educationLevel: form.educationLevel.trim() || null,
      },
    });
  }

  return (
    <form className="admin-edit-form" onSubmit={submit}>
      <div className="field-grid">
        {textField(form.fullName, update('fullName'), 'Full name', { required: true, maxLength: 120 })}
        {textField(form.email, update('email'), 'Email address', { type: 'email', required: true, maxLength: 254 })}
        {textField(form.state, update('state'), 'State', { maxLength: 100 })}
        {selectField(form.accountType, update('accountType'), 'Account type', [
          ['student', 'Student'], ['citizen', 'Citizen'],
        ])}
        {textField(form.age, update('age'), 'Age', { type: 'number', min: '0', max: '120' })}
        {textField(form.annualFamilyIncome, update('annualFamilyIncome'), 'Annual family income (₹)', { type: 'number', min: '0' })}
        {textField(form.category, update('category'), 'Category', { maxLength: 80 })}
        {textField(form.educationLevel, update('educationLevel'), 'Education level', { maxLength: 100 })}
      </div>
      <div className="admin-modal-actions">
        <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save user changes'}
        </button>
      </div>
    </form>
  );
}

function AdminModal({ title, children, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';
    const focusables = () => [...dialog.querySelectorAll(focusableSelector)];
    (focusables()[0] || dialog).focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const current = focusables();
      if (current.length === 0) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && document.activeElement === current[0]) {
        event.preventDefault();
        current[current.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === current[current.length - 1]) {
        event.preventDefault();
        current[0].focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) previousFocus.focus();
    };
  }, []);

  return (
    <div className="admin-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={dialogRef} className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" tabIndex="-1">
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">Admin workspace</span>
            <h2 id="admin-modal-title">{title}</h2>
          </div>
          <button className="admin-modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        {children}
      </section>
    </div>
  );
}

function ScholarshipAdminCard({ item, onEdit, onRefresh, onDelete }) {
  const [lastDate, setLastDate] = useState(dateInput(item.lastDate));
  const [deadlineVerified, setDeadlineVerified] = useState(item.deadlineVerified === true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLastDate(dateInput(item.lastDate));
    setDeadlineVerified(item.deadlineVerified === true);
  }, [item.lastDate, item.deadlineVerified]);

  async function toggleVerification() {
    setBusy(true);
    try {
      await api.patch(`/admin/scholarships/${item._id}/verify`, {
        isVerified: !item.isVerified,
      });
      toast.success(item.isVerified ? 'Scholarship marked unverified.' : 'Scholarship verified.');
      onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggleAmountVerification() {
    setBusy(true);
    try {
      await api.patch(`/admin/scholarships/${item._id}/verify`, {
        isVerified: item.isVerified,
        amountVerified: !item.amountVerified,
      });
      toast.success(item.amountVerified ? 'Amount marked unverified.' : 'Amount verified.');
      onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateDeadline(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/admin/scholarships/${item._id}/deadline`, {
        lastDate: lastDate || null,
        deadlineVerified: Boolean(lastDate) && deadlineVerified,
      });
      toast.success('Scholarship deadline updated.');
      onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="admin-record-card">
      <div className="admin-record-heading">
        <div>
          <div className="admin-record-meta">
            <span className="catalog-level">{item.level}</span>
            <span className={`admin-status ${item.isVerified ? 'admin-status-good' : 'admin-status-warn'}`}>
              {item.isVerified ? 'Verified' : 'Unverified'}
            </span>
            <span className={`admin-status ${item.isActive ? 'admin-status-good' : 'admin-status-muted'}`}>
              {item.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <h3>{item.name}</h3>
          <p>{item.provider || 'Provider not listed'} · {item.states?.length ? item.states.join(', ') : 'All India'}</p>
        </div>
        <button className="button button-outline button-small" type="button" onClick={() => onEdit(item)}>Edit</button>
      </div>
      {item.description && <p className="admin-record-description">{item.description}</p>}
      <div className="admin-record-controls">
        <button className="button button-soft button-small" type="button" onClick={toggleVerification} disabled={busy}>
          {item.isVerified ? 'Mark unverified' : 'Verify details'}
        </button>
        {item.amountText && (
          <button className="button button-soft button-small" type="button" onClick={toggleAmountVerification} disabled={busy}>
            {item.amountVerified ? 'Amount verified ✓' : 'Verify amount'}
          </button>
        )}
        <button className="button button-danger button-small" type="button" onClick={() => onDelete(item)}>
          Delete
        </button>
      </div>
      <form className="deadline-editor" onSubmit={updateDeadline}>
        <label className="form-field">
          <span>Application deadline</span>
          <input type="date" value={lastDate} onChange={(event) => setLastDate(event.target.value)} />
        </label>
        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={deadlineVerified}
            disabled={!lastDate}
            onChange={(event) => setDeadlineVerified(event.target.checked)}
          />
          <span>Deadline verified</span>
        </label>
        <button type="submit" className="button button-outline button-small" disabled={busy}>
          Update deadline
        </button>
        <span className="admin-inline-note">
          {item.deadlineVerified ? 'Verified' : 'Unverified'}
          {item.lastDate ? ` · ${dateInput(item.lastDate)}` : ' · Not announced'}
        </span>
      </form>
    </article>
  );
}

function SchemeAdminCard({ item, onEdit, onRefresh, onDelete }) {
  const [busy, setBusy] = useState(false);

  async function toggleVerification() {
    setBusy(true);
    try {
      await api.patch(`/admin/schemes/${item._id}/verify`, { isVerified: !item.isVerified });
      toast.success(item.isVerified ? 'Scheme marked unverified.' : 'Scheme verified.');
      onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="admin-record-card">
      <div className="admin-record-heading">
        <div>
          <div className="admin-record-meta">
            <span className="catalog-level">{item.level}</span>
            <span className={`admin-status ${item.isVerified ? 'admin-status-good' : 'admin-status-warn'}`}>
              {item.isVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <h3>{item.name}</h3>
          <p>{item.state || 'Central'} · Updated {new Date(item.updatedAt).toLocaleDateString('en-IN')}</p>
        </div>
        <button className="button button-outline button-small" type="button" onClick={() => onEdit(item)}>Edit</button>
      </div>
      {item.description && <p className="admin-record-description">{item.description}</p>}
      <div className="admin-record-controls">
        <button className="button button-soft button-small" type="button" onClick={toggleVerification} disabled={busy}>
          {item.isVerified ? 'Mark unverified' : 'Verify details'}
        </button>
        <button className="button button-danger button-small" type="button" onClick={() => onDelete(item)}>
          Delete
        </button>
      </div>
    </article>
  );
}

function UserAdminCard({ item, onEdit, onDelete }) {
  return (
    <article className="admin-user-card">
      <div className="user-avatar" aria-hidden="true">
        {item.fullName?.trim().charAt(0).toUpperCase() || '?'}
      </div>
      <div className="admin-user-info">
        <div className="admin-record-meta">
          <span className="admin-status admin-status-muted">{item.accountType}</span>
          <span className="admin-status admin-status-muted">{item.role}</span>
        </div>
        <h3>{item.fullName}</h3>
        <p>{item.email}</p>
        <span className="admin-user-detail">
          {item.state || 'State not added'}
          {Number.isFinite(item.profile?.age) ? ` · Age ${item.profile.age}` : ''}
          {item.profile?.category ? ` · ${item.profile.category}` : ''}
        </span>
      </div>
      <div className="admin-user-actions">
        <button className="button button-outline button-small" type="button" onClick={() => onEdit(item)}>Edit</button>
        <button className="button button-danger button-small" type="button" onClick={() => onDelete(item)}>Delete</button>
      </div>
    </article>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [editor, setEditor] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    const listRequest = tab === 'overview'
      ? Promise.resolve(null)
      : api.get(`/admin/${tab}`, {
        params: {
          page,
          limit: 10,
          ...(appliedSearch ? { q: appliedSearch } : {}),
        },
      });
    Promise.all([api.get('/admin/stats'), listRequest])
      .then(([statsResponse, listResponse]) => {
        if (!active) return;
        setStats(statsResponse.data.stats);
        setItems(listResponse?.data.items || []);
        setPagination(listResponse?.data.pagination || null);
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [tab, page, appliedSearch, refreshKey]);

  function selectTab(nextTab) {
    setTab(nextTab);
    setPage(1);
    setSearch('');
    setAppliedSearch('');
  }

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  async function saveRecord(payload) {
    setSaving(true);
    try {
      const endpoint = `/admin/${editor.type === 'scholarship' ? 'scholarships' : 'schemes'}`;
      if (editor.item?._id) {
        await api.put(`${endpoint}/${editor.item._id}`, payload);
        toast.success('Changes saved. Review verification status before publishing.');
      } else {
        await api.post(endpoint, payload);
        toast.success('Record created as unverified.');
      }
      setEditor(null);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function saveUser(payload) {
    setSaving(true);
    try {
      await api.patch(`/admin/users/${editor.item._id}`, payload);
      toast.success('User details updated.');
      setEditor(null);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(type, item) {
    if (!window.confirm(`Delete "${item.name || item.fullName}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/${type}/${item._id}`);
      toast.success(type === 'users' ? 'User account deleted.' : 'Record deleted.');
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  }

  const isCatalogTab = tab === 'scholarships' || tab === 'schemes';
  const currentLabel = TABS.find((entry) => entry.id === tab)?.label || 'Overview';

  return (
    <main className="page-wrap page-content admin-page">
      <PageHeading
        eyebrow="ScholarSetu administration"
        title="Admin dashboard"
        description="Manage catalogue records, keep verification accurate, and support registered users."
      >
        <button className="button button-outline" type="button" onClick={refresh} disabled={loading}>
          Refresh data
        </button>
      </PageHeading>
      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Admin dashboard sections">
          <span className="admin-sidebar-label">WORKSPACE</span>
          {TABS.map((entry) => (
            <button
              key={entry.id}
              className={`admin-tab${tab === entry.id ? ' admin-tab-active' : ''}`}
              type="button"
              aria-current={tab === entry.id ? 'page' : undefined}
              onClick={() => selectTab(entry.id)}
            >
              <span aria-hidden="true">{entry.symbol}</span>
              {entry.label}
              {entry.id === 'scholarships' && stats && <small>{stats.scholarships}</small>}
              {entry.id === 'schemes' && stats && <small>{stats.schemes}</small>}
              {entry.id === 'users' && stats && <small>{stats.users}</small>}
            </button>
          ))}
          <div className="admin-sidebar-note">
            <span aria-hidden="true">!</span>
            <p>Changes to opportunity details clear their verified status. Confirm sources before verifying.</p>
          </div>
        </aside>
        <section className="admin-workspace">
          {tab === 'overview' ? (
            <div className="admin-overview">
              <div className="admin-section-heading">
                <div>
                  <span className="eyebrow">At a glance</span>
                  <h2>Platform overview</h2>
                </div>
              </div>
              {loading ? <LoadingState label="Loading dashboard stats…" /> : loadError ? (
                <ErrorState message={loadError} onRetry={refresh} />
              ) : (
                <div className="admin-stats-grid">
                  {[
                    ['Registered users', stats?.users, '◉', 'admin-stat-blue'],
                    ['Scholarships', stats?.scholarships, '▤', 'admin-stat-violet'],
                    ['Active scholarships', stats?.activeScholarships, '↗', 'admin-stat-green'],
                    ['Verified scholarships', stats?.verifiedScholarships, '✓', 'admin-stat-gold'],
                    ['Government schemes', stats?.schemes, '◈', 'admin-stat-blue'],
                    ['Verified schemes', stats?.verifiedSchemes, '✓', 'admin-stat-green'],
                  ].map(([label, count, symbol, tone]) => (
                    <article className="admin-stat-card" key={label}>
                      <span className={`admin-stat-icon ${tone}`} aria-hidden="true">{symbol}</span>
                      <div><span>{label}</span><strong>{count ?? '—'}</strong></div>
                    </article>
                  ))}
                </div>
              )}
              <div className="admin-overview-note">
                <div className="admin-overview-note-icon" aria-hidden="true">✓</div>
                <div>
                  <h3>Verification is an explicit action</h3>
                  <p>Records start unverified. Edit or check sources in the Scholarships and Government schemes sections before marking details verified.</p>
                </div>
                <button className="button button-outline button-small" type="button" onClick={() => selectTab('scholarships')}>
                  Manage scholarships
                </button>
              </div>
            </div>
          ) : (
            <section className="admin-collection">
              <div className="admin-section-heading">
                <div>
                  <span className="eyebrow">Manage records</span>
                  <h2>{currentLabel}</h2>
                </div>
                {isCatalogTab && (
                  <button
                    className="button button-primary"
                    type="button"
                    onClick={() => setEditor({ type: tab === 'scholarships' ? 'scholarship' : 'scheme', item: null })}
                  >
                    <span aria-hidden="true">＋</span> Add {tab === 'scholarships' ? 'scholarship' : 'scheme'}
                  </button>
                )}
              </div>
              <form className="admin-search" onSubmit={submitSearch}>
                <label className="sr-only" htmlFor="admin-search">Search {currentLabel.toLowerCase()}</label>
                <input
                  id="admin-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${currentLabel.toLowerCase()}…`}
                />
                <button className="button button-outline" type="submit">Search</button>
                {appliedSearch && (
                  <button
                    className="button button-quiet"
                    type="button"
                    onClick={() => { setSearch(''); setAppliedSearch(''); setPage(1); }}
                  >
                    Clear
                  </button>
                )}
              </form>
              <div className="admin-results-heading">
                <span>{pagination ? `${pagination.total} ${tab === 'users' ? 'users' : 'records'}` : currentLabel}</span>
                {tab === 'users' && <span>Passwords are never available in user management.</span>}
              </div>
              {loading ? (
                <LoadingState label={`Loading ${currentLabel.toLowerCase()}…`} />
              ) : loadError ? (
                <ErrorState message={loadError} onRetry={refresh} />
              ) : items.length === 0 ? (
                <EmptyState title={`No ${currentLabel.toLowerCase()} found`}>
                  {appliedSearch ? 'Try another search term or clear your search.' : 'Records will appear here when available.'}
                </EmptyState>
              ) : tab === 'scholarships' ? (
                <div className="admin-record-list">
                  {items.map((item) => (
                    <ScholarshipAdminCard
                      key={item._id}
                      item={item}
                      onEdit={(record) => setEditor({ type: 'scholarship', item: record })}
                      onRefresh={refresh}
                      onDelete={(record) => deleteItem('scholarships', record)}
                    />
                  ))}
                </div>
              ) : tab === 'schemes' ? (
                <div className="admin-record-list">
                  {items.map((item) => (
                    <SchemeAdminCard
                      key={item._id}
                      item={item}
                      onEdit={(record) => setEditor({ type: 'scheme', item: record })}
                      onRefresh={refresh}
                      onDelete={(record) => deleteItem('schemes', record)}
                    />
                  ))}
                </div>
              ) : (
                <div className="admin-user-list">
                  {items.map((item) => (
                    <UserAdminCard
                      key={item._id}
                      item={item}
                      onEdit={(record) => setEditor({ type: 'user', item: record })}
                      onDelete={(record) => deleteItem('users', record)}
                    />
                  ))}
                </div>
              )}
              {pagination?.pages > 1 && (
                <nav className="pagination" aria-label={`${currentLabel} pages`}>
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {pagination.page} of {pagination.pages}</span>
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </button>
                </nav>
              )}
            </section>
          )}
        </section>
      </div>
      {editor && (
        <AdminModal
          title={editor.item ? `Edit ${editor.type}` : `Add ${editor.type}`}
          onClose={() => setEditor(null)}
        >
          {editor.type === 'scholarship' ? (
            <ScholarshipForm
              item={editor.item}
              onSave={saveRecord}
              onCancel={() => setEditor(null)}
              saving={saving}
            />
          ) : editor.type === 'scheme' ? (
            <SchemeForm
              item={editor.item}
              onSave={saveRecord}
              onCancel={() => setEditor(null)}
              saving={saving}
            />
          ) : (
            <UserForm
              item={editor.item}
              onSave={saveUser}
              onCancel={() => setEditor(null)}
              saving={saving}
            />
          )}
        </AdminModal>
      )}
    </main>
  );
}
