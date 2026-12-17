import SectionHeading from './SectionHeading.jsx';

export default function SkillsSection({ skills }) {
  const categories = skills?.categories || [];
  if (categories.length === 0) return null;

  return (
    <section id="skills" className="scroll-mt-24">
      <SectionHeading title="Technical & Professional Skills" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {categories.map((category) => (
          <div
            key={category.name}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
          >
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3.5">
              {category.name}
            </h3>
            <div className="flex flex-wrap gap-2">
              {category.items.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-medium border border-slate-200/70"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
