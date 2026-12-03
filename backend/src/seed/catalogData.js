function emptyEligibilityRules() {
  return {
    allowedCategories: [],
    maxIncome: null,
    minIncome: null,
    allowedStates: [],
    educationLevels: [],
    allowedCourses: [],
    minYear: null,
    maxYear: null,
    minAge: null,
    maxAge: null,
    allowedGenders: [],
    requiresDisability: null,
    collegeTypes: [],
    extraConditionsText: 'Not verified - check the official website.',
  };
}

const portalUrl = 'https://scholarships.gov.in/';

export const scholarshipSeedRecords = [
  {
    name: 'PM-USP - Central Sector Scheme of Scholarship for College and University Students (CSSS)',
    provider: '',
    level: 'Central',
    states: [],
    description: 'Listed on the National Scholarship Portal. Eligibility, award, document and date details are not verified in ScholarSetu; check the official portal.',
    benefits: [],
    amountText: null,
    amountVerified: false,
    startDate: null,
    lastDate: null,
    deadlineVerified: false,
    documents: [],
    applyUrl: '',
    officialWebsite: portalUrl,
    sourceUrl: portalUrl,
    isVerified: false,
    isActive: true,
    eligibility: emptyEligibilityRules(),
  },
  {
    name: 'PM YASASVI Central Sector Scheme of Top Class Education in Schools for OBC, EBC and DNT Students',
    provider: '',
    level: 'Central',
    states: [],
    description: 'Listed on the National Scholarship Portal. Eligibility, award, document and date details are not verified in ScholarSetu; check the official portal.',
    benefits: [],
    amountText: null,
    amountVerified: false,
    startDate: null,
    lastDate: null,
    deadlineVerified: false,
    documents: [],
    applyUrl: '',
    officialWebsite: portalUrl,
    sourceUrl: portalUrl,
    isVerified: false,
    isActive: true,
    eligibility: emptyEligibilityRules(),
  },
];

export const governmentSchemeSeedRecords = [
  {
    name: 'PM-KISAN Samman Nidhi',
    level: 'Central',
    state: null,
    description: 'Official PM-KISAN portal. Eligibility, benefit and application details are not verified in ScholarSetu; check the official website.',
    benefits: [],
    eligibilityCriteria: {
      text: 'Not verified - check the official website.',
      rules: emptyEligibilityRules(),
    },
    documents: [],
    applicationProcedure: '',
    officialWebsite: 'https://pmkisan.gov.in/',
    isVerified: false,
  },
];
