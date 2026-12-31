const STORAGE_KEY_PROGRESS = 'aroha_guest_progress_v1';
const STORAGE_KEY_BOOKMARKS = 'aroha_guest_bookmarks_v1';
const STORAGE_KEY_RESUME = 'aroha_guest_resume_v1';

const SUBJECT_OFFERINGS = [
  {
    _id: 'cs-301-offering',
    subjectId: {
      _id: 'subj-cs-301',
      title: 'Control Systems',
      subjectCode: 'EE-PC501',
    },
    semesterNumber: 5,
    availabilityScope: 'core_engineering',
  },
  {
    _id: 'ss-302-offering',
    subjectId: {
      _id: 'subj-ss-302',
      title: 'Signals & Systems',
      subjectCode: 'EC-PC402',
    },
    semesterNumber: 4,
    availabilityScope: 'core_engineering',
  },
  {
    _id: 'de-201-offering',
    subjectId: {
      _id: 'subj-de-201',
      title: 'Digital Electronics',
      subjectCode: 'EC-PC301',
    },
    semesterNumber: 3,
    availabilityScope: 'core_engineering',
  },
  {
    _id: 'em-101-offering',
    subjectId: {
      _id: 'subj-em-101',
      title: 'Engineering Mathematics III',
      subjectCode: 'BS-M301',
    },
    semesterNumber: 3,
    availabilityScope: 'common_syllabus',
  },
];

const TREES = {
  'cs-301-offering': [
    {
      _id: 'u-cs-1',
      unitNumber: 1,
      title: 'Introduction to Control Systems',
      slug: 'intro-control-systems',
      description: 'Open-loop vs closed-loop configurations, transfer functions, and block diagram reduction.',
      chapters: [
        {
          _id: 'c-cs-1-1',
          chapterNumber: 1,
          title: 'Modeling & Transfer Functions',
          slug: 'modeling-transfer-functions',
          displayOrder: 0,
          description: 'Mathematical modeling of physical LTI systems in the Laplace domain.',
          topics: [
            {
              _id: 't-cs-tf',
              title: 'Transfer Function Fundamentals',
              slug: 'transfer-function-fundamentals',
              displayOrder: 0,
              estimatedStudyMinutes: 15,
              description: 'How Laplace transforms turn linear differential equations into algebraic input-output ratios.',
              learningObjectives: [
                'Define the transfer function of a linear time-invariant (LTI) system.',
                'List the zero-initial-condition requirement before applying the Laplace transform.',
                'Identify poles and zeros from a rational transfer function.',
              ],
            },
            {
              _id: 't-cs-block',
              title: 'Block Diagram Reduction',
              slug: 'block-diagram-reduction',
              displayOrder: 1,
              estimatedStudyMinutes: 18,
              description: 'Simplifying cascade, parallel, and feedback interconnections to find the closed-loop gain.',
              learningObjectives: [
                'Apply series, parallel, and negative feedback reduction rules.',
                'Move summing points and take-off points accurately.',
              ],
            },
            {
              _id: 't-cs-sfg',
              title: 'Signal Flow Graphs & Mason’s Gain Formula',
              slug: 'signal-flow-graphs-masons-gain',
              displayOrder: 2,
              estimatedStudyMinutes: 20,
              description: 'Direct algebraic evaluation of overall transmittance without repeated block redrawing.',
              learningObjectives: [
                'Identify forward paths, individual loops, and non-touching loops.',
                'Compute the overall system gain using Mason’s Gain Formula.',
              ],
            },
          ],
        },
        {
          _id: 'c-cs-1-2',
          chapterNumber: 2,
          title: 'Feedback Characteristics',
          slug: 'feedback-characteristics',
          displayOrder: 1,
          description: 'Sensitivity, disturbance rejection, and steady-state gain trade-offs.',
          topics: [
            {
              _id: 't-cs-sens',
              title: 'Sensitivity & Disturbance Rejection',
              slug: 'sensitivity-disturbance-rejection',
              displayOrder: 0,
              estimatedStudyMinutes: 14,
              description: 'Why negative feedback makes system gain resilient to parameter drift and noise.',
              learningObjectives: [
                'Derive closed-loop sensitivity with respect to forward-path gain G(s).',
                'Compare disturbance attenuation in open-loop vs closed-loop systems.',
              ],
            },
          ],
        },
      ],
    },
    {
      _id: 'u-cs-2',
      unitNumber: 2,
      title: 'Time Domain Analysis & Stability',
      slug: 'time-domain-stability',
      description: 'Transient response metrics, damping ratio, steady-state errors, and Routh–Hurwitz criterion.',
      chapters: [
        {
          _id: 'c-cs-2-1',
          chapterNumber: 1,
          title: 'Second-Order System Response',
          slug: 'second-order-response',
          displayOrder: 0,
          description: 'Step response characteristics under varying damping ratios.',
          topics: [
            {
              _id: 't-cs-2nd',
              title: 'Damping Ratio & Time-Domain Specifications',
              slug: 'damping-ratio-specifications',
              displayOrder: 0,
              estimatedStudyMinutes: 22,
              description: 'Relating pole locations to rise time, peak time, settling time, and percent overshoot.',
              learningObjectives: [
                'Classify responses as undamped, underdamped, critically damped, and overdamped.',
                'Compute maximum overshoot and settling time from ζ and ωn.',
              ],
            },
            {
              _id: 't-cs-routh',
              title: 'Routh–Hurwitz Stability Criterion',
              slug: 'routh-hurwitz-criterion',
              displayOrder: 1,
              estimatedStudyMinutes: 20,
              description: 'Determining right-half-plane poles directly from the characteristic polynomial coefficients.',
              learningObjectives: [
                'Construct the Routh array cleanly including special zero-row cases.',
                'Find the range of gain K for closed-loop stability.',
              ],
            },
          ],
        },
      ],
    },
  ],
  'ss-302-offering': [
    {
      _id: 'u-ss-1',
      unitNumber: 1,
      title: 'Signals & LTI System Properties',
      slug: 'signals-lti-properties',
      description: 'Classification of continuous-time and discrete-time signals and core system tests.',
      chapters: [
        {
          _id: 'c-ss-1-1',
          chapterNumber: 1,
          title: 'Classification & Operations',
          slug: 'classification-operations',
          displayOrder: 0,
          description: 'Energy vs power signals, even/odd decomposition, and time scaling.',
          topics: [
            {
              _id: 't-ss-energy',
              title: 'Energy and Power Signals',
              slug: 'energy-and-power-signals',
              displayOrder: 0,
              estimatedStudyMinutes: 12,
              description: 'Integral and summation definitions for classifying practical engineering waveforms.',
              learningObjectives: [
                'Evaluate total energy E and average power P of standard waveforms.',
                'Determine whether a signal is energy, power, or neither.',
              ],
            },
            {
              _id: 't-ss-conv',
              title: 'Convolution Integral & Impulse Response',
              slug: 'convolution-integral',
              displayOrder: 1,
              estimatedStudyMinutes: 18,
              description: 'Computing the zero-state output of any LTI system using its impulse response h(t).',
              learningObjectives: [
                'Apply commutativity, associativity, and distributivity of convolution.',
                'Evaluate graphical convolution of rectangular pulses.',
              ],
            },
          ],
        },
      ],
    },
  ],
  'de-201-offering': [
    {
      _id: 'u-de-1',
      unitNumber: 1,
      title: 'Boolean Algebra & Logic Simplification',
      slug: 'boolean-algebra-simplification',
      description: 'Canonical SOP/POS forms, De Morgan’s laws, and Karnaugh maps.',
      chapters: [
        {
          _id: 'c-de-1-1',
          chapterNumber: 1,
          title: 'Karnaugh Map Minimization',
          slug: 'k-map-minimization',
          displayOrder: 0,
          description: 'Grouping minterms and don’t-care conditions to minimize gate count.',
          topics: [
            {
              _id: 't-de-kmap',
              title: '4-Variable K-Maps & Don’t-Care Conditions',
              slug: 'four-variable-kmaps',
              displayOrder: 0,
              estimatedStudyMinutes: 16,
              description: 'Systematic prime implicant selection for hazard-free minimal SOP expressions.',
              learningObjectives: [
                'Construct Gray-code ordered 4-variable Karnaugh maps.',
                'Use don’t-care cells selectively to enlarge prime implicants.',
              ],
            },
          ],
        },
      ],
    },
  ],
  'em-101-offering': [
    {
      _id: 'u-em-1',
      unitNumber: 1,
      title: 'Laplace Transforms',
      slug: 'laplace-transforms',
      description: 'Forward and inverse transforms for solving engineering differential equations.',
      chapters: [
        {
          _id: 'c-em-1-1',
          chapterNumber: 1,
          title: 'Core Theorems & Applications',
          slug: 'core-theorems-applications',
          displayOrder: 0,
          description: 'Shifting theorems, initial/final value theorems, and partial fractions.',
          topics: [
            {
              _id: 't-em-ivt',
              title: 'Initial & Final Value Theorems',
              slug: 'initial-final-value-theorems',
              displayOrder: 0,
              estimatedStudyMinutes: 14,
              description: 'Finding steady-state and starting values directly in the s-domain.',
              learningObjectives: [
                'Apply IVT and FVT only when pole-stability conditions hold.',
                'Spot common exam traps where FVT fails for oscillatory signals.',
              ],
            },
          ],
        },
      ],
    },
  ],
};

const THEORY_BY_TOPIC = {
  't-cs-tf': [
    {
      type: 'definition',
      order: 0,
      content: 'The transfer function of an LTI system is the ratio of the Laplace transform of the output to the Laplace transform of the input, assuming all initial conditions are zero: $G(s) = Y(s) / U(s)$.',
    },
    {
      type: 'formula',
      order: 1,
      content: '$G(s) = K \\cdot (s - z_1)(s - z_2)\\cdots / (s - p_1)(s - p_2)\\cdots$ where $K$ is the gain factor, $z_i$ are zeros (roots of numerator), and $p_i$ are poles (roots of denominator) in $s$-domain (unit of $s$: $\\mathrm{rad/s}$).',
    },
    {
      type: 'workedExample',
      order: 2,
      content: 'For an RC low-pass filter with $R = 1\\,\\mathrm{k\\Omega}$ and $C = 1\\,\\mathrm{\\mu F}$, $V_o(s)/V_i(s) = 1 / (1 + RCs) = 1 / (1 + 10^{-3}s)$. The single pole sits at $s = -1000\\,\\mathrm{rad/s}$.',
    },
    {
      type: 'mistake',
      order: 3,
      content: 'Never compute a transfer function when initial capacitor voltage or inductor current is non-zero — separate the zero-input response first.',
    },
    {
      type: 'revision',
      order: 4,
      content: 'Poles determine stability and transient decay rate; zeros shape overshoot and frequency-response tilt.',
    },
  ],
  't-cs-block': [
    {
      type: 'concept',
      order: 0,
      content: 'Complex control loops reduce systematically by combining cascade blocks ($G_1 G_2$), parallel branches ($G_1 \\pm G_2$), and unity/non-unity feedback loops.',
    },
    {
      type: 'formula',
      order: 1,
      content: 'Negative feedback loop: $T(s) = G(s) / (1 + G(s)H(s))$. Positive feedback loop: $T(s) = G(s) / (1 - G(s)H(s))$. Here $G(s)$ is forward gain and $H(s)$ is feedback gain (dimensionless when $Y$ and $U$ share units).',
    },
    {
      type: 'examRelevance',
      order: 2,
      content: 'Frequently asked as a 5–10 mark problem in semester exams; always label intermediate signals so partial credit is preserved.',
    },
  ],
  't-cs-sfg': [
    {
      type: 'definition',
      order: 0,
      content: 'A signal flow graph (SFG) represents linear algebraic equations with nodes (variables) and directed weighted branches (transmittances).',
    },
    {
      type: 'formula',
      order: 1,
      content: 'Mason’s Gain Formula: $T = (\\sum P_k \\Delta_k) / \\Delta$, where $P_k$ is the $k$-th forward path gain, $\\Delta = 1 - \\sum L_i + \\sum L_i L_j - \\dots$ is the graph determinant, and $\\Delta_k$ is the cofactor of path $k$.',
    },
    {
      type: 'mistake',
      order: 2,
      content: 'A loop touches a forward path if they share even a single node — double check shared nodes before excluding a loop from $\\Delta_k$.',
    },
  ],
  't-cs-sens': [
    {
      type: 'formula',
      order: 0,
      content: 'Closed-loop sensitivity to forward gain: $S_G^T = (\\partial T / T) / (\\partial G / G) = 1 / (1 + G(s)H(s))$. Since $|1 + GH| \\gg 1$ in the operating band, sensitivity drops sharply compared to open-loop ($S_G^T = 1$).',
    },
    {
      type: 'revision',
      order: 1,
      content: 'Sensitivity to feedback sensor $H(s)$ approaches $-1$, which is why precision sensors are critical in closed-loop control.',
    },
  ],
  't-cs-2nd': [
    {
      type: 'formula',
      order: 0,
      content: 'Standard second-order form: $G(s) = \\omega_n^2 / (s^2 + 2\\zeta\\omega_n s + \\omega_n^2)$, where $\\zeta$ is the dimensionless damping ratio and $\\omega_n$ is the undamped natural frequency ($\\mathrm{rad/s}$).',
    },
    {
      type: 'formula',
      order: 1,
      content: 'For $0 < \\zeta < 1$: Percent overshoot $\\%OS = 100 \\cdot e^{-\\zeta\\pi / \\sqrt{1 - \\zeta^2}}$, Peak time $t_p = \\pi / \\omega_d$ (s), and 2% settling time $t_s \\approx 4 / (\\zeta\\omega_n)$ (s), with $\\omega_d = \\omega_n\\sqrt{1 - \\zeta^2}$.',
    },
    {
      type: 'examRelevance',
      order: 2,
      content: 'Nearly every Control Systems exam includes at least one numerical problem computing $\\%OS$, $t_r$, $t_p$, and $t_s$ from $G(s)$.',
    },
  ],
  't-cs-routh': [
    {
      type: 'concept',
      order: 0,
      content: 'The number of sign changes in the first column of the Routh array equals the number of characteristic equation roots in the open right half of the $s$-plane.',
    },
    {
      type: 'mistake',
      order: 1,
      content: 'If all coefficients are not strictly positive or any coefficient is zero, the system is already not asymptotically stable — state that immediately before building the array.',
    },
  ],
  't-ss-energy': [
    {
      type: 'formula',
      order: 0,
      content: 'Total energy: $E = \\int_{-\\infty}^{\\infty} |x(t)|^2 dt$ (units: $\\mathrm{J}$ if $x$ is normalized to $1\\,\\Omega$). Average power: $P = \\lim_{T \\to \\infty} (1/2T) \\int_{-T}^{T} |x(t)|^2 dt$ (units: $\\mathrm{W}$).',
    },
    {
      type: 'revision',
      order: 1,
      content: 'Energy signals have $0 < E < \\infty, P = 0$. Power signals have $0 < P < \\infty, E = \\infty$. A ramp signal is neither.',
    },
  ],
  't-ss-conv': [
    {
      type: 'formula',
      order: 0,
      content: 'Continuous-time convolution: $y(t) = x(t) * h(t) = \\int_{-\\infty}^{\\infty} x(\\tau) h(t - \\tau) d\\tau$, where $x(t)$ is input, $h(t)$ is impulse response, and $\\tau$ is the dummy time variable ($\\mathrm{s}$).',
    },
    {
      type: 'concept',
      order: 1,
      content: 'Use flip-shift-multiply-integrate: keep the simpler waveform stationary and flip/slide the shorter pulse across it.',
    },
  ],
  't-de-kmap': [
    {
      type: 'concept',
      order: 0,
      content: 'Adjacent cells in a Karnaugh map differ by exactly one bit (Gray code ordering: 00, 01, 11, 10), including wrap-around edges and corners.',
    },
    {
      type: 'revision',
      order: 1,
      content: 'Group sizes must be powers of 2 ($1, 2, 4, 8, 16$). Include don’t-care ($X$) cells only when they enlarge an existing group of $1$s.',
    },
  ],
  't-em-ivt': [
    {
      type: 'formula',
      order: 0,
      content: 'Initial Value Theorem: $f(0^+) = \\lim_{s \\to \\infty} sF(s)$. Final Value Theorem: $\\lim_{t \\to \\infty} f(t) = \\lim_{s \\to 0} sF(s)$ (valid only if all poles of $sF(s)$ lie strictly in the open left half-plane).',
    },
    {
      type: 'mistake',
      order: 1,
      content: 'Applying FVT to $f(t) = \\sin(\\omega t)$ gives $0$ incorrectly because its poles lie on the imaginary axis ($s = \\pm j\\omega$).',
    },
  ],
};

const ALL_PYQS = [
  {
    _id: 'pyq-cs-1',
    subjectOfferingId: 'cs-301-offering',
    topicId: 't-cs-tf',
    questionText: 'Define the transfer function of a linear time-invariant system and state two key limitations of the transfer function approach.',
    year: 2023,
    session: 'Odd Sem',
    marks: 5,
    difficulty: 'easy',
    solution: 'The transfer function G(s) = Y(s)/U(s) is the ratio of Laplace transforms of output and input under zero initial conditions. Limitations: (1) applicable only to LTI systems, (2) ignores initial conditions and internal state variables (only input-output behavior is captured).',
  },
  {
    _id: 'pyq-cs-2',
    subjectOfferingId: 'cs-301-offering',
    topicId: 't-cs-sfg',
    questionText: 'Using Mason’s Gain Formula, explain the meaning of Δ and Δk for a signal flow graph containing two non-touching loops.',
    year: 2022,
    session: 'Odd Sem',
    marks: 5,
    difficulty: 'medium',
    solution: 'Δ = 1 - (L1 + L2) + L1·L2 when L1 and L2 share no nodes. Δk is formed by removing all loops from Δ that share any node with the k-th forward path Pk.',
  },
  {
    _id: 'pyq-cs-3',
    subjectOfferingId: 'cs-301-offering',
    topicId: 't-cs-2nd',
    questionText: 'A unity feedback system has G(s) = 25 / (s(s + 5)). Calculate the damping ratio ζ, natural frequency ωn, percent overshoot, and 2% settling time for a unit step input.',
    year: 2024,
    session: 'Odd Sem',
    marks: 10,
    difficulty: 'medium',
    solution: 'Closed-loop T(s) = 25 / (s^2 + 5s + 25). Comparing with s^2 + 2ζωn s + ωn^2 gives ωn = 5 rad/s and 2ζωn = 5 ⇒ ζ = 0.5. %OS = 100·exp(-0.5π/√0.75) ≈ 16.3%. Settling time (2%) ts = 4/(ζωn) = 4/2.5 = 1.6 s.',
  },
  {
    _id: 'pyq-cs-4',
    subjectOfferingId: 'cs-301-offering',
    topicId: 't-cs-routh',
    questionText: 'Determine the range of K > 0 for stability of the characteristic equation s^3 + 6s^2 + 11s + K = 0 using the Routh–Hurwitz criterion.',
    year: 2023,
    session: 'Even Sem',
    marks: 5,
    difficulty: 'easy',
    solution: 'First column entries: 1, 6, (66 - K)/6, K. For all entries > 0 we need 0 < K < 66. At K = 66, sustained oscillations occur at ω = √11 rad/s.',
  },
  {
    _id: 'pyq-cs-5',
    subjectOfferingId: 'cs-301-offering',
    topicId: 't-cs-block',
    questionText: 'Derive the closed-loop transfer function C(s)/R(s) for a negative feedback system with forward gain G(s) and feedback path H(s), and explain why it reduces error.',
    year: 2021,
    session: 'Odd Sem',
    marks: 5,
    difficulty: 'easy',
    solution: 'E(s) = R(s) - H(s)C(s) and C(s) = G(s)E(s). Substituting gives C(s)(1 + G(s)H(s)) = G(s)R(s), so C(s)/R(s) = G(s)/(1 + G(s)H(s)). Increasing loop gain GH shrinks steady-state error.',
  },
  {
    _id: 'pyq-ss-1',
    subjectOfferingId: 'ss-302-offering',
    topicId: 't-ss-energy',
    questionText: 'Determine whether x(t) = e^(-2t)u(t) is an energy signal, a power signal, or neither.',
    year: 2023,
    session: 'Even Sem',
    marks: 5,
    difficulty: 'easy',
    solution: 'E = ∫₀^∞ e^(-4t) dt = 1/4 = 0.25 (finite and positive). Average power P = 0. Therefore, x(t) is an energy signal.',
  },
  {
    _id: 'pyq-ss-2',
    subjectOfferingId: 'ss-302-offering',
    topicId: 't-ss-conv',
    questionText: 'State the commutativity and associativity properties of continuous-time convolution and explain their physical meaning for cascaded LTI blocks.',
    year: 2022,
    session: 'Even Sem',
    marks: 5,
    difficulty: 'medium',
    solution: 'Commutativity: x*h = h*x (input and impulse response are interchangeable). Associativity: (x*h1)*h2 = x*(h1*h2) (cascaded LTI blocks can be combined in any order).',
  },
  {
    _id: 'pyq-de-1',
    subjectOfferingId: 'de-201-offering',
    topicId: 't-de-kmap',
    questionText: 'Simplify F(A, B, C, D) = Σm(0, 2, 5, 7, 8, 10, 13, 15) using a 4-variable Karnaugh map.',
    year: 2023,
    session: 'Odd Sem',
    marks: 10,
    difficulty: 'medium',
    solution: 'Corners (0, 2, 8, 10) form a quad giving B′D′. Inner cells (5, 7, 13, 15) form a quad giving BD. Minimal SOP: F = BD + B′D′ = B ⊙ D (XNOR).',
  },
  {
    _id: 'pyq-em-1',
    subjectOfferingId: 'em-101-offering',
    topicId: 't-em-ivt',
    questionText: 'Verify whether the Final Value Theorem applies to F(s) = s / (s^2 + 9), and explain your conclusion.',
    year: 2024,
    session: 'Odd Sem',
    marks: 5,
    difficulty: 'medium',
    solution: 'sF(s) = s^2 / (s^2 + 9) has poles at s = ±j3 on the imaginary axis (not strictly in the open left half-plane). Therefore, FVT does not apply because cos(3t) oscillates forever without a limit.',
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted preview contexts.
  }
}

function getProgressMap() {
  return readJson(STORAGE_KEY_PROGRESS, {});
}

function findOfferingTree(offeringId) {
  return TREES[offeringId] || [];
}

function findChain(offeringId, unitSlug, chapterSlug, topicSlug) {
  const offering = SUBJECT_OFFERINGS.find((o) => o._id === offeringId) || null;
  const tree = findOfferingTree(offeringId);
  let unit = null;
  let chapter = null;
  let topic = null;

  for (const u of tree) {
    if (unitSlug && u.slug === unitSlug) {
      unit = u;
    }
    for (const ch of u.chapters || []) {
      if (chapterSlug && ch.slug === chapterSlug) {
        unit = unit || u;
        chapter = ch;
        if (topicSlug) {
          topic = (ch.topics || []).find((t) => t.slug === topicSlug) || null;
        }
      }
    }
  }

  return { offering, unit, chapter, topic };
}

function findTopicMeta(topicId) {
  for (const offering of SUBJECT_OFFERINGS) {
    for (const u of TREES[offering._id] || []) {
      for (const ch of u.chapters || []) {
        for (const t of ch.topics || []) {
          if (t._id === topicId) {
            return { offering, unit: u, chapter: ch, topic: t };
          }
        }
      }
    }
  }
  return null;
}

export const guestApi = {
  listApplicableSubjectOfferings: async () => ({
    data: { items: SUBJECT_OFFERINGS },
  }),

  getSubjectOffering: async (offeringId) => ({
    data: {
      subjectOffering: SUBJECT_OFFERINGS.find((o) => o._id === offeringId) || null,
    },
  }),

  getUnitTree: async (offeringId) => ({
    data: { tree: findOfferingTree(offeringId) },
  }),

  getStudentCatalog: async (offeringId) => ({
    data: { tree: findOfferingTree(offeringId) },
  }),

  resolveCataloguePath: async ({ subjectOfferingId, unitSlug, chapterSlug, topicSlug }) => {
    const chain = findChain(subjectOfferingId, unitSlug, chapterSlug, topicSlug);
    if (topicSlug && !chain.topic) {
      throw new Error('Topic not available');
    }
    if (chapterSlug && !chain.chapter) {
      throw new Error('Chapter not available');
    }
    if (unitSlug && !chain.unit) {
      throw new Error('Unit not available');
    }
    return { data: chain };
  },

  getTheoryContentPreview: async (topicId) => ({
    data: {
      published: THEORY_BY_TOPIC[topicId]
        ? { blocks: THEORY_BY_TOPIC[topicId] }
        : null,
    },
  }),

  getPyqsByTopic: async (topicId) => ({
    data: {
      items: ALL_PYQS.filter((p) => p.topicId === topicId),
    },
  }),

  searchPyqs: async (params = {}) => {
    const q = (params.q || '').trim().toLowerCase();
    const filtered = ALL_PYQS.filter((pyq) => {
      if (params.subjectOfferingId && pyq.subjectOfferingId !== params.subjectOfferingId) return false;
      if (params.year && String(pyq.year) !== String(params.year)) return false;
      if (params.marks && String(pyq.marks) !== String(params.marks)) return false;
      if (params.difficulty && pyq.difficulty !== params.difficulty) return false;
      if (q) {
        const hay = `${pyq.questionText} ${pyq.solution || ''} ${pyq.session || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const page = Number(params.page) || 1;
    const limit = Number(params.limit) || 20;
    const start = (page - 1) * limit;
    return {
      data: {
        items: filtered.slice(start, start + limit),
        total: filtered.length,
      },
    };
  },

  getResume: async () => ({
    data: { resume: readJson(STORAGE_KEY_RESUME, null) },
  }),

  recordResume: (resume) => {
    writeJson(STORAGE_KEY_RESUME, resume);
  },

  getProgress: async (offeringId) => {
    const tree = findOfferingTree(offeringId);
    const saved = getProgressMap();
    const offeringSaved = saved[offeringId] || {};
    const topics = [];
    for (const u of tree) {
      for (const ch of u.chapters || []) {
        for (const t of ch.topics || []) {
          const entry = offeringSaved[t._id];
          topics.push({
            topicId: t._id,
            topicTitle: t.title,
            slug: t.slug,
            chapterSlug: ch.slug,
            status: entry?.status || 'not_started',
            completedAt: entry?.completedAt || null,
          });
        }
      }
    }
    return { data: { topics, lastLocation: readJson(STORAGE_KEY_RESUME, {}) } };
  },

  saveProgress: async (offeringId, { topicId, status }) => {
    const saved = getProgressMap();
    if (!saved[offeringId]) saved[offeringId] = {};
    saved[offeringId][topicId] = {
      status,
      completedAt: status === 'completed' ? new Date().toISOString() : null,
    };
    writeJson(STORAGE_KEY_PROGRESS, saved);
    return { data: { ok: true } };
  },

  listBookmarks: async () => ({
    data: { items: readJson(STORAGE_KEY_BOOKMARKS, []) },
  }),

  addBookmark: async ({ entityType, entityId, subjectOfferingId }) => {
    const items = readJson(STORAGE_KEY_BOOKMARKS, []);
    const exists = items.some((b) => b.entityType === entityType && (b.entityId === entityId));
    if (exists) return { data: { ok: true } };

    let entry = {
      _id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      entityType,
      entityId,
      subjectOfferingId: subjectOfferingId || null,
      createdAt: new Date().toISOString(),
    };

    if (entityType === 'topic') {
      const meta = findTopicMeta(entityId);
      if (meta) {
        entry.subjectOfferingId = meta.offering._id;
        entry.topicId = {
          _id: meta.topic._id,
          title: meta.topic.title,
          slug: meta.topic.slug,
          chapterSlug: meta.chapter.slug,
        };
        entry.subjectTitle = meta.offering.subjectId?.title;
      }
    } else if (entityType === 'pyq') {
      const pyq = ALL_PYQS.find((p) => p._id === entityId);
      if (pyq) {
        const offering = SUBJECT_OFFERINGS.find((o) => o._id === pyq.subjectOfferingId);
        entry.subjectOfferingId = pyq.subjectOfferingId;
        entry.pyqId = {
          _id: pyq._id,
          questionText: pyq.questionText,
        };
        entry.subjectTitle = offering?.subjectId?.title;
      }
    }

    items.unshift(entry);
    writeJson(STORAGE_KEY_BOOKMARKS, items);
    return { data: { item: entry } };
  },

  removeBookmark: async (bookmarkId) => {
    const items = readJson(STORAGE_KEY_BOOKMARKS, []).filter((b) => b._id !== bookmarkId);
    writeJson(STORAGE_KEY_BOOKMARKS, items);
    return { data: { ok: true } };
  },
};
