export const LPU_PLACEMENT_TIERS = [
  {
    tier: 'Super-Dream & Product Drives (₹10L – ₹60L+)',
    cgpa: '7.5+ CGPA',
    academics: '60%+ in 10th & 12th',
    backlogs: '0 active backlogs',
    attendance: '75%+ aggregate attendance',
  },
  {
    tier: 'Core & Standard MNC Drives (₹5L – ₹10L)',
    cgpa: '6.5+ CGPA',
    academics: '60%+ in 10th & 12th',
    backlogs: '0 active backlogs',
    attendance: '75%+ aggregate attendance',
  },
  {
    tier: 'Entry, Startup & Campus Internship Drives',
    cgpa: '6.0+ CGPA',
    academics: '55%+ in 10th & 12th',
    backlogs: 'Up to 1 backlog (must clear before joining)',
    attendance: '75%+ (or 65%+ with approved Duty/Medical leave)',
  },
];

export const LPU_QUIZ_QUESTIONS = [
  {
    id: 'lpu_attendance_rule',
    question:
      'Under Lovely Professional University academic regulations, what is the standard minimum aggregate attendance required to appear in End-Term Exams and TPC placement drives without detention?',
    options: ['60%', '65% without any leave', '75%', '85%'],
    correctIndex: 2,
    explanation:
      'LPU enforces a 75% minimum attendance mandate across courses (approved medical/duty leave relaxation applies only per university ordinance).',
  },
  {
    id: 'lpu_backlog_policy',
    question:
      'If a student currently has 2 active reappear / backlog subjects, what happens during Super-Dream & Core MNC Campus Placement drives?',
    options: [
      'Automatic priority shortlist',
      'Ineligible for Super-Dream and Core MNC drives until backlogs are cleared',
      'Backlogs do not matter if attendance is 90%',
      'Allowed only in final convocation',
    ],
    correctIndex: 1,
    explanation:
      'Core MNC and Super-Dream recruiters require zero standing active backlogs at the time of drive registration.',
  },
  {
    id: 'lpu_dream_upgrade',
    question:
      'According to standard LPU Training & Placement Cell (TPC) policy, when a placed student receives a base mass-recruiter offer, can they apply for higher-CTC Dream / Super-Dream companies?',
    options: [
      'No, they are permanently locked out of all campus drives',
      'Yes, students may upgrade to designated Dream / Super-Dream offers meeting CGPA & CTC slabs',
      'Only if they pay a re-registration fine',
      'Only alumni are eligible',
    ],
    correctIndex: 1,
    explanation:
      'LPU TPC policy supports Dream / Super-Dream upgrade opportunities so eligible students can target higher CTC product offers.',
  },
  {
    id: 'lpu_super_dream_cgpa',
    question:
      'Which CGPA & academic benchmark typically unlocks top Product / Super-Dream drives (e.g. Microsoft, Amazon, Palo Alto)?',
    options: [
      '5.0 CGPA with 2 active backlogs',
      '7.5+ CGPA, 60%+ in 10th & 12th, and 0 active backlogs',
      '6.0 CGPA with 55% attendance',
      'Only semester 1 marks count',
    ],
    correctIndex: 1,
    explanation:
      'Top product recruiters benchmark 7.5+ CGPA (or 75%), consistent 60%+ in 10th/12th, and zero standing backlogs.',
  },
  {
    id: 'lpu_umc_integrity',
    question:
      'What is the consequence of an active UMC (Unfair Means Case) / disciplinary hold or submitting plagiarized deliverables on LPU CampusCraft?',
    options: [
      'Bonus credit toward placement readiness',
      'Temporary 1-hour warning only',
      'Disqualification from placement drives and suspension until disciplinary clearance',
      'No impact on campus verification',
    ],
    correctIndex: 2,
    explanation:
      'Both LPU University UMC ordinances and CampusCraft integrity rules require clean disciplinary standing.',
  },
  {
    id: 'lpu_tpc_readiness',
    question:
      'Before appearing for an LPU campus placement drive or client technical interview, which verification & profile step is essential?',
    options: [
      'Verified LPU Registration ID, accurate academic record, and real project portfolio',
      'Using an unverified personal alias',
      'Skipping pre-placement talks without intimation',
      'Leaving skills and project history blank',
    ],
    correctIndex: 0,
    explanation:
      'TPC registration and verified CampusCraft client matching rely on verified university credentials and authentic project records.',
  },
];
