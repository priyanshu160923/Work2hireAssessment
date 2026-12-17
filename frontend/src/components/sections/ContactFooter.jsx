import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';

export default function ContactFooter({ name, contact }) {
  const hasContact =
    contact?.email ||
    contact?.phone ||
    contact?.location ||
    contact?.links?.length > 0;

  if (!hasContact && !name) return null;

  return (
    <footer id="contact" className="bg-slate-950 text-slate-300 border-t border-white/10 mt-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          {name && <p className="text-white font-semibold text-base">{name}</p>}
          {contact?.location && (
            <p className="mt-1 text-sm text-slate-400 inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              {contact.location}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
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
          {contact?.links?.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              {link.label}
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
