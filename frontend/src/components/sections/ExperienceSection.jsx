import { Briefcase, Calendar, MapPin } from 'lucide-react';
import SectionHeading from './SectionHeading.jsx';

export default function ExperienceSection({ experience }) {
  if (!experience || experience.length === 0) return null;

  return (
    <section id="experience" className="scroll-mt-24">
      <SectionHeading title="Work Experience & Internships" />
      <div className="space-y-5">
        {experience.map((item, idx) => (
          <article
            key={`${item.company || 'role'}-${idx}`}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 transition-shadow hover:shadow-md"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div>
                {item.role && (
                  <h3 className="text-lg font-semibold text-slate-900">{item.role}</h3>
                )}
                {item.company && (
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 mt-0.5">
                    <Briefcase className="w-4 h-4 shrink-0" />
                    {item.company}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500">
                {item.duration && (
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md font-medium text-slate-700">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.duration}
                  </span>
                )}
                {item.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.location}
                  </span>
                )}
              </div>
            </div>

            {item.highlights?.length > 0 && (
              <ul className="mt-4 space-y-2 text-sm text-slate-600 list-disc list-inside">
                {item.highlights.map((bullet, bIdx) => (
                  <li key={bIdx} className="leading-relaxed">
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
