export const mockDeals = [
  {
    id: '1',
    name: 'OpenAI',
    domain: 'openai.com',
    sector: ['AI/ML', 'Deeptech'],
    status: 'Working',
    founders: [
      { name: 'Sam Altman', role: 'CEO' },
      { name: 'Greg Brockman', role: 'President' }
    ],
    metrics: {
      stage: 'Growth',
      askAmount: '$6.5B',
      valuation: '$150B',
      arr: '$3.4B',
      burnRate: '$500M'
    },
    aiAnalysis: {
      fitScore: 9.8,
      thesisAlignment: 'Perfect alignment with our Deeptech thesis. Unprecedented ARR growth rate.',
      redFlags: ['High computational burn rate', 'Complex non-profit governance structure']
    },
    notes: [
      "🤖 [Granola AI Summary]: Sam heavily emphasized the transition to o1 reasoning models. Key takeaway: they are prioritizing compute allocation toward inference rather than just training. Board structure remains a slight blocker for the C-corp transition.",
      "Follow up with Legal regarding the non-profit cap on returns."
    ],
    aiResearch: {
      competitors: "Anthropic (Claude 3), Google (Gemini Ultra), Meta (Llama 3)",
      aboutSpace: "Foundational LLM development requires massive capital expenditures. Competition is entirely based on compute availability and talent retention.",
      news: "Recently launched a massive funding round led by Thrive Capital at $150B valuation.",
      nextRefreshDays: 6
    },
    metadata: {
      sourcedFrom: "LinkedIn Outbound",
      sourcedBy: { initials: "BG", name: "Bhavya Goyal" },
      relevantPartner: { initials: "KA", name: "Kevin" },
      relevantCompanies: ["Anthropic", "Cohere", "Mistral"],
      reminders: "Take next update on 10th June",
      team: [
        { initials: "NA", role: "Analyst" },
        { initials: "AG", role: "VP" }
      ]
    },
    recentMessages: [
      { source: 'gmail', content: 'Term sheet review from Legal Team: "Cap table looks standard, but governance requires IC approval."' },
      { source: 'whatsapp', content: 'Sam Altman: "Looking forward to wrapping this up by Friday."' }
    ],
    agenticActions: [
      { type: 'EXTRACT_FINANCIALS', status: 'COMPLETED', analysisLog: 'Parsed Q3 financials. Extracted ARR of $3.4B and gross margin of 41%.' },
      { type: 'THESIS_SCORING', status: 'COMPLETED', analysisLog: 'Scored 9.8/10 based on firm focus on foundational AI models.' }
    ]
  },
  {
    id: '2',
    name: 'Stripe',
    domain: 'stripe.com',
    sector: ['Fintech', 'Payments'],
    status: 'Tracking',
    founders: [
      { name: 'Patrick Collison', role: 'CEO' },
      { name: 'John Collison', role: 'President' }
    ],
    metrics: {
      stage: 'Growth',
      askAmount: '$0',
      valuation: '$65B',
      arr: '$14B',
      burnRate: '$0'
    },
    aiAnalysis: {
      fitScore: 9.5,
      thesisAlignment: 'Core infrastructure play. Dominates internet GDP.',
      redFlags: []
    },
    notes: [
      "Patrick highlighted their new crypto gateway features."
    ],
    aiResearch: {
      competitors: "Adyen, PayPal, Square",
      aboutSpace: "Online payment processing is becoming a commodity, but Stripe is expanding deeply into banking-as-a-service and crypto.",
      news: "Acquired Bridge to expand stablecoin capabilities.",
      nextRefreshDays: 6
    },
    metadata: {
      sourcedFrom: "Direct Network",
      sourcedBy: { initials: "NA", name: "Naval" },
      relevantPartner: { initials: "KA", name: "Kevin" },
      relevantCompanies: ["Plaid", "Adyen"],
      reminders: "Check in post-earnings",
      team: [
        { initials: "NA", role: "Analyst" },
        { initials: "AG", role: "Associate" }
      ]
    },
    recentMessages: [
      { source: 'gmail', content: 'Q4 Investor Update: Free cash flow positive for 4 consecutive quarters.' }
    ],
    agenticActions: [
      { type: 'SENTIMENT_ANALYSIS', status: 'COMPLETED', analysisLog: 'Analyzed Q4 Investor Update email. Sentiment is highly positive and confident.' }
    ]
  },
  {
    id: '3',
    name: 'SpaceX',
    domain: 'spacex.com',
    sector: ['Aerospace', 'Deeptech'],
    status: 'Call Done',
    founders: [
      { name: 'Elon Musk', role: 'CEO' }
    ],
    metrics: {
      stage: 'Growth',
      askAmount: '$750M',
      valuation: '$200B',
      arr: '$9B',
      burnRate: '$1.2B'
    },
    aiAnalysis: {
      fitScore: 8.9,
      thesisAlignment: 'Starlink revenue provides immense downside protection for Starship development.',
      redFlags: ['Key person risk', 'Regulatory hurdles with FAA']
    },
    notes: [
      "FAA approvals for Starship Flight 6 are pending."
    ],
    aiResearch: {
      competitors: "Blue Origin, Rocket Lab, ULA",
      aboutSpace: "Commercial space flight is a massive moat. Reusability completely changed unit economics.",
      news: "Successfully caught the Super Heavy booster with the launch tower.",
      nextRefreshDays: 4
    },
    metadata: {
      sourcedFrom: "Secondary Market",
      sourcedBy: { initials: "BG", name: "Bhavya Goyal" },
      relevantPartner: { initials: "KA", name: "Kevin" },
      relevantCompanies: ["Relativity Space", "Anduril"],
      reminders: "Follow up with SPV syndicator"
    },
    recentMessages: [
      { source: 'slack', content: 'Partner note: We need to dig deeper into the Starlink terminal margins before IC.' }
    ],
    agenticActions: [
      { type: 'LEGAL_REVIEW', status: 'PENDING', analysisLog: 'Agent currently scanning the 400-page FAA compliance document for potential launch delays.' }
    ]
  },
  {
    id: '4',
    name: 'Anthropic',
    domain: 'anthropic.com',
    sector: ['AI/ML', 'Foundation Models'],
    status: 'Pipeline',
    founders: [{ name: 'Dario Amodei', role: 'CEO' }],
    metrics: { stage: 'Growth', askAmount: '$2B', valuation: '$18B', arr: '$800M', burnRate: '$400M' },
    aiAnalysis: { fitScore: 9.2, thesisAlignment: 'Strong alternative to OpenAI with focus on safety.', redFlags: [] },
    notes: ["Team is very research focused."],
    aiResearch: { competitors: "OpenAI, Google", aboutSpace: "High capital requirements.", news: "Launched Claude 3 Opus.", nextRefreshDays: 2 },
    metadata: { sourcedFrom: "Inbound", sourcedBy: { initials: "BG", name: "Bhavya" }, relevantPartner: { initials: "KA", name: "Kevin" }, team: [{ initials: "NA", role: "Analyst" }] }
  },
  {
    id: '5',
    name: 'Vercel',
    domain: 'vercel.com',
    sector: ['DevTools', 'Cloud'],
    status: 'Passed',
    founders: [{ name: 'Guillermo Rauch', role: 'CEO' }],
    metrics: { stage: 'Series E', askAmount: '$0', valuation: '$3.2B', arr: '$100M', burnRate: '$20M' },
    aiAnalysis: { fitScore: 7.5, thesisAlignment: 'Great product but valuation is too rich for our current fund cycle.', redFlags: ["High valuation multiple"] },
    notes: ["Passed due to valuation."],
    aiResearch: { competitors: "Netlify, AWS", aboutSpace: "Frontend cloud infrastructure.", news: "v0 generated massive hype.", nextRefreshDays: 14 },
    metadata: { sourcedFrom: "Network", sourcedBy: { initials: "AG", name: "Associate" }, relevantPartner: { initials: "KA", name: "Kevin" }, team: [{ initials: "AG", role: "Associate" }] }
  },
  {
    id: '6',
    name: 'Anduril',
    domain: 'anduril.com',
    sector: ['Defense', 'Deeptech'],
    status: 'Working',
    founders: [{ name: 'Palmer Luckey', role: 'Founder' }],
    metrics: { stage: 'Growth', askAmount: '$500M', valuation: '$14B', arr: '$500M', burnRate: '$100M' },
    aiAnalysis: { fitScore: 9.7, thesisAlignment: 'Rebuilding the defense prime model from software up.', redFlags: ["Gov procurement cycles"] },
    notes: ["Lattice OS is a massive moat."],
    aiResearch: { competitors: "Lockheed, Palantir", aboutSpace: "Software-defined defense tech.", news: "Won new DoD drone contract.", nextRefreshDays: 5 },
    metadata: { sourcedFrom: "Outbound", sourcedBy: { initials: "BG", name: "Bhavya" }, relevantPartner: { initials: "KA", name: "Kevin" }, team: [{ initials: "NA", role: "Analyst" }, { initials: "AG", role: "VP" }] }
  },
  {
    id: '7',
    name: 'Scale AI',
    domain: 'scale.com',
    sector: ['Data', 'AI/ML'],
    status: 'Pipeline',
    founders: [{ name: 'Alexandr Wang', role: 'CEO' }],
    metrics: { stage: 'Series F', askAmount: '$1B', valuation: '$13.8B', arr: '$700M', burnRate: '$50M' },
    aiAnalysis: { fitScore: 8.8, thesisAlignment: 'Picks and shovels for the AI gold rush.', redFlags: [] },
    notes: ["Data labeling is commoditizing but their enterprise deals are sticky."],
    aiResearch: { competitors: "Labelbox, Snorkel", aboutSpace: "RLHF data preparation.", news: "Raised massive Series F.", nextRefreshDays: 7 },
    metadata: { sourcedFrom: "Referral", sourcedBy: { initials: "NA", name: "Naval" }, relevantPartner: { initials: "KA", name: "Kevin" }, team: [{ initials: "NA", role: "Analyst" }] }
  }
];
