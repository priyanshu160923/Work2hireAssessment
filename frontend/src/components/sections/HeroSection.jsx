import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';

export default function HeroSection({ name, headline, contact }) {
  const hasAnyHeroInfo =
    name ||
    headline ||
    contact?.email ||
    contact?.phone ||
    contact?.location ||
    contact?.links?.length > 0;

  if (!hasAnyHeroInfo) return null;

  return (
    <section className="bg-slate-950 text-white border-b border-white/10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        {name && (
          <>
            <p className="text-blue-400 font-medium text-sm sm:text-base mb-2">Hello, I&apos;m</p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              {name}
            </h1>
          </>
        )}

        {headline && (
          <p className="mt-3 text-lg sm:text-2xl text-slate-300 font-normal max-w-3xl">
            {headline}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-slate-300">
          {contact?.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-400" />
              {contact.location}
            </span>
          )}
          {contact?.email && (
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4 text-blue-400" />
              {contact.email}
            </a>
          )}
          {contact?.phone && (
            <a
              href={`tel:${contact.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 text-blue-400" />
              {contact.phone}
            </a>
          )}
        </div>

        {contact?.links?.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {contact.links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-blue-600 text-sm font-medium text-white border border-white/10 transition-colors"
              >
                {link.label}
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
