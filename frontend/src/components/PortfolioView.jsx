import { useState } from 'react';
import { ArrowLeft, Menu, Printer, X } from 'lucide-react';
import AboutSection from './sections/AboutSection.jsx';
import AchievementsSection from './sections/AchievementsSection.jsx';
import ContactFooter from './sections/ContactFooter.jsx';
import EducationSection from './sections/EducationSection.jsx';
import ExperienceSection from './sections/ExperienceSection.jsx';
import HeroSection from './sections/HeroSection.jsx';
import ProjectsSection from './sections/ProjectsSection.jsx';
import SkillsSection from './sections/SkillsSection.jsx';

function buildBrandLabel(name) {
  if (!name) return 'PORTFOLIO';
  const firstWord = name.trim().split(/\s+/)[0] || 'PORTFOLIO';
  return `${firstWord.toUpperCase()}.DEV`;
}

export default function PortfolioView({ profile, meta, sourceFileName, onReset }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hasContact = Boolean(
    profile.contact?.email ||
      profile.contact?.phone ||
      profile.contact?.location ||
      profile.contact?.links?.length > 0
  );

  // Build navigation links dynamically so empty sections never appear in the navbar
  const navItems = [
    profile.about ? { id: 'about', label: 'About' } : null,
    profile.experience?.length > 0 ? { id: 'experience', label: 'Experience' } : null,
    profile.skills?.all?.length > 0 ? { id: 'skills', label: 'Skills' } : null,
    profile.projects?.length > 0 ? { id: 'projects', label: 'Projects' } : null,
    profile.education?.length > 0 ? { id: 'education', label: 'Education' } : null,
    profile.certifications?.length > 0 || profile.achievements?.length > 0
      ? { id: 'achievements', label: 'Achievements' }
      : null,
    hasContact ? { id: 'contact', label: 'Contact' } : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Utility bar for switching resumes / printing */}
      <div className="no-print bg-slate-900 text-slate-300 text-xs border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 truncate">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="truncate">
              Generated from <strong className="text-white">{sourceFileName}</strong>
              {meta?.parserUsed ? ` (${meta.parserUsed} parser)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Upload Another Resume
            </button>
          </div>
        </div>
      </div>

      {/* Portfolio Navigation */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-white/10 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a
            href="#top"
            className="font-bold tracking-wider text-sm sm:text-base text-white hover:text-blue-400 transition-colors"
          >
            {buildBrandLabel(profile.name)}
          </a>

          {navItems.length > 0 && (
            <>
              <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
                {navItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </>
          )}
        </div>

        {mobileMenuOpen && navItems.length > 0 && (
          <nav className="md:hidden border-t border-white/10 bg-slate-950 px-4 py-3 flex flex-col gap-2">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-sm text-slate-300 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        <HeroSection
          name={profile.name}
          headline={profile.headline}
          contact={profile.contact}
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14 sm:space-y-16">
          <AboutSection about={profile.about} />
          <ExperienceSection experience={profile.experience} />
          <SkillsSection skills={profile.skills} />
          <ProjectsSection projects={profile.projects} />
          <EducationSection education={profile.education} />
          <AchievementsSection
            certifications={profile.certifications}
            achievements={profile.achievements}
          />
        </div>
      </main>

      <ContactFooter name={profile.name} contact={profile.contact} />
    </div>
  );
}
