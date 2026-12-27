import { Link } from 'react-router-dom';

const hierarchy = ['Institution', 'Subject', 'Unit', 'Chapter', 'Topic', 'Theory', 'Mapped PYQs'];

const features = [
  {
    title: 'Structured theory',
    text: 'Topics break into clear blocks such as definitions, concepts, formulas and worked examples, so you always know what to study next.',
  },
  {
    title: 'Questions mapped to topics',
    text: 'Previous-year questions are connected to the topics they test, making practice relevant to what you are currently studying.',
  },
  {
    title: 'Progress you can resume',
    text: 'Mark topics complete, bookmark what matters, and pick up where you left off instead of starting from the top.',
  },
];

const faqs = [
  {
    q: 'What is AROHA?',
    a: 'AROHA is a topic-first learning platform. It organises a syllabus into subjects, units, chapters and topics, and pairs each topic with structured theory and relevant questions.',
  },
  {
    q: 'How is content organised?',
    a: 'Content follows an institution, subject, unit, chapter and topic structure. Each topic has its own theory blocks and a mapped set of questions. Only published, verified content is visible to students.',
  },
  {
    q: 'What does verified mean?',
    a: 'Verified content has been checked for question text, options, marks and source reference. Material that is still an extraction draft or unverified is not shown to students.',
  },
  {
    q: 'Can I track my progress?',
    a: 'Yes. You can mark topics complete, see progress across subjects and units, bookmark topics and questions, and resume a topic from where you stopped.',
  },
  {
    q: 'Is AROHA free?',
    a: 'AROHA is provided at no cost during its pilot phase. Future pricing, if any, will be communicated clearly before it applies.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="text-xl font-bold text-slate-900">AROHA</Link>
          <nav aria-label="Primary" className="hidden items-center gap-6 text-sm md:flex">
            <a href="#how-it-works" className="text-slate-700 hover:text-blue-600">How it works</a>
            <a href="#features" className="text-slate-700 hover:text-blue-600">Features</a>
            <a href="#faq" className="text-slate-700 hover:text-blue-600">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="hidden text-sm font-medium text-slate-700 hover:text-slate-900 sm:inline">Log in</Link>
            <Link
              to="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="px-4 py-16 sm:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-4xl font-bold leading-tight text-slate-900 sm:text-5xl md:text-6xl">
              One topic at a time, properly structured.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 sm:text-xl">
              AROHA turns your syllabus into subjects, units, chapters and topics, with theory and
              relevant previous-year questions in one place.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="w-full rounded-lg bg-blue-600 px-6 py-3 text-base font-medium text-white transition hover:bg-blue-700 sm:w-auto"
              >
                Create a free account
              </Link>
              <a
                href="#how-it-works"
                className="w-full rounded-lg border border-slate-300 bg-white px-6 py-3 text-base font-medium text-slate-700 transition hover:bg-slate-100 sm:w-auto"
              >
                See how it works
              </a>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-slate-200 bg-white px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">From syllabus to study session</h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
                AROHA follows the structure of your course so every topic has a clear place and purpose.
              </p>
            </div>
            <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {hierarchy.map((level, index) => (
                <li key={level} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <span className="font-medium text-slate-900">{level}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-center text-sm text-slate-500">
              The topic is the smallest first-class destination: open it and go straight to the theory and questions that matter.
            </p>
          </div>
        </section>

        <section id="features" className="px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">What you get</h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
                Focused study material, relevant practice and a clear record of progress.
              </p>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-slate-600">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16">
          <div className="mx-auto max-w-3xl rounded-2xl bg-slate-900 p-8 text-center text-white sm:p-12">
            <h2 className="text-2xl font-bold sm:text-3xl">Start with one topic</h2>
            <p className="mt-3 text-slate-300">
              Create an account, complete your academic profile, and open the first topic in your syllabus.
            </p>
            <Link
              to="/register"
              className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-medium text-slate-900 transition hover:bg-slate-100"
            >
              Get started
            </Link>
          </div>
        </section>

        <section id="faq" className="border-t border-slate-200 bg-white px-4 py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-3xl font-bold text-slate-900 sm:text-4xl">Questions</h2>
            <div className="mt-8 space-y-4">
              {faqs.map((faq) => (
                <details key={faq.q} className="rounded-xl border border-slate-200 p-5">
                  <summary className="cursor-pointer font-semibold text-slate-900">{faq.q}</summary>
                  <p className="mt-3 text-slate-600">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-600 sm:flex-row">
          <p>AROHA — structured academic learning for engineering students.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-slate-900">Privacy</Link>
            <Link to="/terms" className="hover:text-slate-900">Terms</Link>
            <Link to="/login" className="hover:text-slate-900">Log in</Link>
            <Link to="/register" className="font-medium text-blue-600 hover:underline">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}