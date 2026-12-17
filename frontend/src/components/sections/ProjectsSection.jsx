import { ExternalLink, FolderGit2 } from 'lucide-react';
import SectionHeading from './SectionHeading.jsx';

export default function ProjectsSection({ projects }) {
  if (!projects || projects.length === 0) return null;

  return (
    <section id="projects" className="scroll-mt-24">
      <SectionHeading title="Featured Projects" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {projects.map((project, idx) => (
          <article
            key={`${project.name || 'project'}-${idx}`}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {project.name || 'Project'}
                  </h3>
                  {project.duration && (
                    <span className="inline-block mt-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {project.duration}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.name || 'Project'} repository`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                      <FolderGit2 className="w-4 h-4" />
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.name || 'Project'} live demo`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              {project.description && (
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {project.description}
                </p>
              )}

              {project.highlights?.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600 list-disc list-inside">
                  {project.highlights.map((bullet, bIdx) => (
                    <li key={bIdx} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {project.techStack?.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
