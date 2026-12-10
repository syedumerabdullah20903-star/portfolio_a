export type SectionId =
  | 'hero'
  | 'about'
  | 'experience'
  | 'certifications'
  | 'skills'
  | 'contact';

export interface NetworkNodeItem {
  id: string;
  label: string;
  category: 'Core Skill' | 'Certification' | 'Area of Interest' | 'Experience';
  position: [number, number, number];
  connections: number[];
  size?: number;
}

export const PROFILE = {
  name: 'Syed Umer Abdullah',
  title: 'Economics & Finance Graduate — Audit & Risk Management',
  location: 'Karachi, Sindh',
  email: 'syedumerabdullah9469@gmail.com',
  phone: '03405688728',
  linkedin: 'https://www.linkedin.com/in/syed-umar-abdullah-7271262b8',
  github: 'https://github.com/syedumerabdullah20903-star',
  summary:
    'BS Economics & Finance graduate with a strong foundation in financial accounting, corporate finance, and economic analysis, plus client-facing sales experience. Detail-oriented, analytically minded, Excel-proficient, targeting audit and risk management in banking.',
  education: {
    degree: 'BS Economics & Finance',
    institution: 'Minhaj University Lahore',
    period: '2022–2026',
  },
  languages: ['English (Fluent)', 'Urdu (Fluent)'] as const,
} as const;

export const EXPERIENCE = [
  {
    company: 'Adams Housing, Multan',
    role: 'Sales Intern',
    bullets: [
      'Guided clients through property inquiries and available housing options',
      'Supported the sales team on client engagement and lead conversion targets',
      'Developed communication, negotiation, and client-relationship skills',
    ],
  },
] as const;

export const CERTIFICATIONS = [
  {
    title: 'Micro Data Mining Using Stata',
    category: 'Quantitative Analysis',
  },
  {
    title: 'Artificial Intelligence',
    category: 'Analytical Foundations',
  },
] as const;

export const SKILLS = [
  'Microeconomics & Macroeconomics',
  'Microsoft Excel',
  'Microsoft Office (Word, PowerPoint)',
  'Research & Report Writing',
  'Analytical & Problem-Solving',
  'Sales & Client Communication',
] as const;

export const AREAS_OF_INTEREST = [
  'Audit',
  'Online Fraud & Risk Management',
  'Investment & Risk Analysis',
  'Banking Operations',
  'Financial Analysis',
  'Corporate Finance',
] as const;

export const NAV_ITEMS: ReadonlyArray<{ id: Exclude<SectionId, 'hero'>; label: string }> = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

/**
 * 3D Holographic Risk Network constellation nodes & edge topology.
 * Every label corresponds strictly to verified skills, certifications, interests, or experience.
 */
export const NETWORK_NODES: readonly NetworkNodeItem[] = [
  {
    id: 'audit',
    label: 'Audit',
    category: 'Area of Interest',
    position: [0.28, 0.72, 0.85],
    connections: [1, 2, 3, 4, 6],
    size: 0.135,
  },
  {
    id: 'fraud-risk',
    label: 'Online Fraud & Risk Management',
    category: 'Area of Interest',
    position: [-1.15, 0.78, 0.35],
    connections: [0, 2, 5, 7],
    size: 0.095,
  },
  {
    id: 'excel',
    label: 'Microsoft Excel',
    category: 'Core Skill',
    position: [1.18, 0.65, -0.25],
    connections: [0, 1, 3, 8, 9],
    size: 0.1,
  },
  {
    id: 'investment-risk',
    label: 'Investment & Risk Analysis',
    category: 'Area of Interest',
    position: [0.85, -0.82, 0.55],
    connections: [0, 2, 4, 10],
    size: 0.09,
  },
  {
    id: 'corporate-finance',
    label: 'Corporate Finance',
    category: 'Area of Interest',
    position: [-0.88, -0.78, 0.5],
    connections: [0, 3, 6, 11],
    size: 0.09,
  },
  {
    id: 'stata',
    label: 'Micro Data Mining Using Stata',
    category: 'Certification',
    position: [-1.52, -0.1, -0.65],
    connections: [1, 6, 7],
    size: 0.095,
  },
  {
    id: 'financial-analysis',
    label: 'Financial Analysis',
    category: 'Area of Interest',
    position: [-0.25, 0.95, -0.85],
    connections: [0, 4, 5, 8],
    size: 0.085,
  },
  {
    id: 'ai',
    label: 'Artificial Intelligence',
    category: 'Certification',
    position: [-0.4, -1.18, -0.7],
    connections: [1, 4, 5, 11],
    size: 0.085,
  },
  {
    id: 'econ',
    label: 'Micro & Macroeconomics',
    category: 'Core Skill',
    position: [1.38, -0.12, -0.88],
    connections: [2, 6, 9, 10],
    size: 0.085,
  },
  {
    id: 'research',
    label: 'Research & Report Writing',
    category: 'Core Skill',
    position: [0.42, 1.24, 0.45],
    connections: [2, 6, 8],
    size: 0.08,
  },
  {
    id: 'banking',
    label: 'Banking Operations',
    category: 'Area of Interest',
    position: [1.55, -0.65, -0.1],
    connections: [3, 8, 11],
    size: 0.085,
  },
  {
    id: 'sales',
    label: 'Sales & Client Communication',
    category: 'Experience',
    position: [0.22, -1.15, 0.85],
    connections: [4, 7, 10],
    size: 0.085,
  },
];
