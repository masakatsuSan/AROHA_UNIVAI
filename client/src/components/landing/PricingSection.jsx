import PropTypes from 'prop-types';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';

export const PRICING_PLANS = [
  {
    id: 'subject_149',
    name: 'Subject Pass',
    price: '₹149',
    sublabel: '1 subject',
    featured: false,
    ctaLabel: 'Select Subject',
    features: [
      'Full unit-wise theory',
      'Topic-linked PYQs',
      'Progress tracking',
    ],
  },
  {
    id: 'sprint_299',
    name: 'Exam Sprint',
    price: '₹299',
    sublabel: '4-week prep',
    featured: false,
    ctaLabel: 'Start Sprint',
    features: [
      'High-priority exam topics',
      '4-week revision roadmap',
      'Solved past papers',
    ],
  },
  {
    id: 'semester_699',
    name: 'Semester Pass',
    price: '₹699',
    sublabel: 'all 5 subjects · ~₹140/subject',
    featured: true,
    badge: 'BEST VALUE',
    ctaLabel: 'Get Semester Pass',
    features: [
      'All 5 subjects included',
      'Full 4-week Exam Sprint',
      'Official PYQs with solutions',
      'Exam priority analysis',
    ],
  },
  {
    id: 'year_1299',
    name: 'Full Year Pass',
    price: '₹1,299',
    sublabel: '2 semesters',
    featured: false,
    ctaLabel: 'Choose Annual',
    features: [
      'Both semesters covered',
      'Both Exam Sprints',
      'Early access to updates',
    ],
  },
];

export function PricingSection({
  onSelectPlan,
  selectedPlanId = null,
  isVisited = true,
}) {
  const handleSelect = (planId) => {
    if (typeof onSelectPlan === 'function') {
      onSelectPlan(planId);
    }
  };

  return (
    <section
      aria-labelledby="pricing-heading"
      className="relative overflow-x-clip"
    >
      <div className="mx-auto max-w-6xl px-6 py-20">
        {/* Centered Section Header */}
        <div className={`aroha-reveal mx-auto max-w-2xl text-center ${isVisited ? 'is-active' : ''}`}>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            TRANSPARENT PRICING
          </p>
          <h2
            id="pricing-heading"
            className="aroha-heading mt-3 text-3xl leading-[1.12] text-[#0A1628] sm:text-4xl lg:text-[2.65rem]"
          >
            Finish your semester. Skip the ₹5,000+ coaching.
          </h2>
          <p className="mt-4 font-sans text-base leading-relaxed text-[#475569]">
            One-time payment per semester. No hidden fees, no auto-renewals.
          </p>
        </div>

        {/* Four-Tier Paid Pricing Grid */}
        <div className="mt-14 grid grid-cols-1 items-center gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PRICING_PLANS.map((plan, idx) => {
            const isFeatured = plan.featured;
            const isSelected = selectedPlanId === plan.id;
            const delayClass = `aroha-reveal-delay-${Math.min(4, idx + 1)}`;

            return (
              <article
                key={plan.id}
                className={`aroha-reveal ${delayClass} ${isVisited ? 'is-active' : ''} relative flex flex-col rounded-[24px] bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 ${
                  isFeatured
                    ? 'order-first shadow-[0_24px_64px_-20px_rgba(37,99,235,0.22),0_6px_20px_-8px_rgba(37,99,235,0.10)] ring-1 ring-[#2563EB]/30 md:order-none lg:py-9'
                    : isSelected
                      ? 'shadow-[0_18px_46px_-18px_rgba(37,99,235,0.20)] ring-1 ring-[#2563EB]/30'
                      : 'shadow-[0_14px_38px_-18px_rgba(37,99,235,0.10),0_2px_10px_-4px_rgba(37,99,235,0.04)] ring-1 ring-[#E2ECFF]/65 hover:shadow-[0_20px_48px_-18px_rgba(37,99,235,0.14)]'
                }`}
              >
                {isFeatured && plan.badge && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2563EB] px-3.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.12em] text-white shadow-cta">
                    {plan.badge}
                  </span>
                )}

                <div>
                  <h3 className="font-sans text-base font-semibold tracking-[-0.01em] text-[#0A1628]">
                    {plan.name}
                  </h3>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-sans text-[2.25rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#0A1628]">
                      {plan.price}
                    </span>
                  </div>
                  <p className="mt-2 font-sans text-xs font-medium text-[#475569]">
                    {plan.sublabel}
                  </p>
                </div>

                <div className="my-6 h-px w-full bg-[#EBF2FF]" aria-hidden="true" />

                <ul className="flex-1 space-y-3 font-sans text-sm text-[#475569]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EBF2FF] text-[#2563EB]"
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      </span>
                      <span className="leading-snug text-[#0A1628]">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleSelect(plan.id)}
                  aria-pressed={isSelected}
                  className={`focus-ring mt-7 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-2.5 font-sans text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    isFeatured
                      ? 'bg-[#2563EB] text-white shadow-cta hover:-translate-y-px hover:bg-[#1D4ED8]'
                      : isSelected
                        ? 'bg-[#EBF2FF] text-[#2563EB] shadow-control'
                        : 'bg-[#F4F7FF] text-[#2563EB] hover:bg-[#EBF2FF] hover:shadow-control'
                  }`}
                >
                  <span>{plan.ctaLabel}</span>
                  {isFeatured && (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </article>
            );
          })}
        </div>

        {/* Bottom Trust Strip */}
        <div className="mt-10 flex items-center justify-center gap-2 text-center font-sans text-sm text-[#475569]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#2563EB]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>
            7-day money-back guarantee · Trusted by 10,000+ students · Zero auto-renew
          </span>
        </div>
      </div>
    </section>
  );
}

PricingSection.propTypes = {
  onSelectPlan: PropTypes.func,
  selectedPlanId: PropTypes.oneOf([
    'subject_149',
    'sprint_299',
    'semester_699',
    'year_1299',
    null,
  ]),
  isActive: PropTypes.bool,
  isVisited: PropTypes.bool,
};

export default PricingSection;
