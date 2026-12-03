import { useEffect, useState } from 'react';

const states = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands',
  'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
];

const emptyProfile = {
  state: '',
  age: '',
  gender: '',
  category: '',
  annualFamilyIncome: '',
  educationLevel: '',
  course: '',
  branch: '',
  yearOfStudy: '',
  collegeType: '',
  disabilityStatus: '',
};

export function normalizeProfile(source = {}) {
  const nested = source.profile || {};
  const profile = { ...emptyProfile, ...nested };
  for (const field of Object.keys(emptyProfile)) {
    if (field !== 'state' && source[field] !== undefined && nested[field] === undefined) {
      profile[field] = source[field];
    }
  }
  profile.state = source.state ?? profile.state ?? '';
  for (const field of ['age', 'annualFamilyIncome', 'yearOfStudy']) {
    profile[field] = profile[field] === null || profile[field] === undefined
      ? ''
      : String(profile[field]);
  }
  profile.disabilityStatus = profile.disabilityStatus === true
    ? 'true'
    : profile.disabilityStatus === false
      ? 'false'
      : '';
  return profile;
}

export function toProfilePayload(values) {
  const profile = {};
  for (const field of ['age', 'annualFamilyIncome', 'yearOfStudy']) {
    profile[field] = values[field] === '' ? null : Number(values[field]);
  }
  for (const field of [
    'gender', 'category', 'educationLevel', 'course', 'branch', 'collegeType',
  ]) {
    profile[field] = values[field]?.trim() || null;
  }
  profile.disabilityStatus = values.disabilityStatus === ''
    ? null
    : values.disabilityStatus === 'true';
  return {
    state: values.state?.trim() || null,
    profile,
  };
}

function Field({ label, hint, children }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export default function ProfileFields({
  initial = {},
  onSubmit,
  submitting = false,
  submitLabel = 'Save profile',
  intro,
}) {
  const [values, setValues] = useState(() => normalizeProfile(initial));

  useEffect(() => {
    setValues(normalizeProfile(initial));
  }, [initial]);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(toProfilePayload(values));
  }

  const stateOptions = values.state && !states.includes(values.state)
    ? [values.state, ...states]
    : states;

  return (
    <form className="panel profile-form" onSubmit={submit}>
      {intro && <p className="form-intro">{intro}</p>}
      <div className="field-grid">
        <Field label="State or union territory">
          <select value={values.state} onChange={(event) => update('state', event.target.value)}>
            <option value="">Select your state</option>
            {stateOptions.map((state) => <option key={state} value={state}>{state}</option>)}
          </select>
        </Field>
        <Field label="Age">
          <input
            type="number"
            min="0"
            max="120"
            inputMode="numeric"
            value={values.age}
            onChange={(event) => update('age', event.target.value)}
            placeholder="Your age"
          />
        </Field>
        <Field label="Gender">
          <select value={values.gender || ''} onChange={(event) => update('gender', event.target.value)}>
            <option value="">Prefer not to specify</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </Field>
        <Field label="Category">
          <select value={values.category || ''} onChange={(event) => update('category', event.target.value)}>
            <option value="">Select category</option>
            {['General', 'SC', 'ST', 'OBC', 'EWS', 'Minority'].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>
        <Field label="Annual family income" hint="Enter the amount in Indian rupees.">
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={values.annualFamilyIncome}
            onChange={(event) => update('annualFamilyIncome', event.target.value)}
            placeholder="e.g. 250000"
          />
        </Field>
        <Field label="Education level">
          <select
            value={values.educationLevel || ''}
            onChange={(event) => update('educationLevel', event.target.value)}
          >
            <option value="">Select education level</option>
            {[
              'School', 'Secondary', 'Higher Secondary', 'Diploma', 'Undergraduate',
              'Postgraduate', 'Doctoral', 'Other',
            ].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </Field>
        <Field label="Course or programme">
          <input
            type="text"
            maxLength="120"
            value={values.course || ''}
            onChange={(event) => update('course', event.target.value)}
            placeholder="e.g. BSc, BTech, ITI"
          />
        </Field>
        <Field label="Branch or subject">
          <input
            type="text"
            maxLength="120"
            value={values.branch || ''}
            onChange={(event) => update('branch', event.target.value)}
            placeholder="Optional"
          />
        </Field>
        <Field label="Year of study">
          <input
            type="number"
            min="1"
            max="20"
            step="1"
            value={values.yearOfStudy}
            onChange={(event) => update('yearOfStudy', event.target.value)}
            placeholder="e.g. 1"
          />
        </Field>
        <Field label="College type">
          <select
            value={values.collegeType || ''}
            onChange={(event) => update('collegeType', event.target.value)}
          >
            <option value="">Select college type</option>
            {['Government', 'Government-aided', 'Private', 'Other'].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>
        <Field label="Disability status">
          <select
            value={values.disabilityStatus}
            onChange={(event) => update('disabilityStatus', event.target.value)}
          >
            <option value="">Prefer not to specify</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </Field>
      </div>
      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <span className="field-note">Only share details you are comfortable providing.</span>
      </div>
    </form>
  );
}
