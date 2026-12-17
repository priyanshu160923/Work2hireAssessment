import { GraduationCap } from 'lucide-react';
import SectionHeading from './SectionHeading.jsx';

export default function EducationSection({ education }) {
  if (!education || education.length === 0) return null;

  return (
    <section id="education" className="scroll-mt-24">
      <SectionHeading title="Education" />
      <div className="space-y-4">
        {education.map((edu, idx) => (
          <article
            key={`${edu.institution || 'edu'}-${idx}`}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0 mt-0.5">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  {edu.institution && (
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                      {edu.institution}
                    </h3>
                  )}
                  {(edu.degree || edu.field) && (
                    <p className="text-sm text-slate-600 mt-0.5">
                      {[edu.degree, edu.field].filter(Boolean).join(' — ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm sm:text-right">
                {edu.duration && (
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                    {edu.duration}
                  </span>
                )}
                {edu.grade && (
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                    {edu.grade}
                  </span>
                )}
              </div>
            </div>

            {edu.highlights?.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm text-slate-600 list-disc list-inside">
                {edu.highlights.map((item, hIdx) => (
                  <li key={hIdx}>{item}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
