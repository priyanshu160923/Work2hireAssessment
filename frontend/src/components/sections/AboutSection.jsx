import SectionHeading from './SectionHeading.jsx';

export default function AboutSection({ about }) {
  if (!about) return null;

  return (
    <section id="about" className="scroll-mt-24">
      <SectionHeading title="About Me" />
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 sm:p-7">
        <p className="text-slate-700 leading-relaxed text-base">{about}</p>
      </div>
    </section>
  );
}
