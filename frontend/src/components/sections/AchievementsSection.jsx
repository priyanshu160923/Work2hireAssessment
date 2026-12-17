import { Award, BadgeCheck, ExternalLink } from 'lucide-react';
import SectionHeading from './SectionHeading.jsx';

export default function AchievementsSection({ certifications, achievements }) {
  const hasCerts = certifications && certifications.length > 0;
  const hasAchievements = achievements && achievements.length > 0;

  if (!hasCerts && !hasAchievements) return null;

  return (
    <section id="achievements" className="scroll-mt-24">
      <SectionHeading title="Certifications & Achievements" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {hasCerts && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-blue-600" />
              Certifications
            </h3>
            <ul className="space-y-3.5">
              {certifications.map((cert, idx) => (
                <li key={`${cert.title}-${idx}`} className="text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-slate-900">{cert.title}</span>
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 shrink-0"
                        aria-label="View credential"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  {(cert.issuer || cert.date) && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[cert.issuer, cert.date].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasAchievements && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              Achievements & Honors
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-700 list-disc list-inside">
              {achievements.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
