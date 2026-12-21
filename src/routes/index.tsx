import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { Fragment, lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, Award, Box, Check, ChevronDown, ChevronUp, Cloud, Code2, Database, Download, FileText, GitBranch, Github, Layers3, Mail, MapPin, Menu, Monitor, Phone, Play, Server, ShieldCheck, Terminal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { saveThenNotifyContact } from '@/lib/contact-flow';
import type { AppsScriptPayload } from '@/lib/apps-script-contact';
import { submitContactMessage } from '@/lib/contact.functions';
import { contactSubmissionSchema, type ContactFieldName } from '@/lib/contact-schema';
import { certifications, contact, experiences, pipeline, projects, skillGroups } from '@/lib/portfolio-data';

const TechnologyOrbit = lazy(() => import('@/components/technology-orbit'));
const navigation = [ ['home', 'Home'], ['about', 'About'], ['skills', 'Skills'], ['experience', 'Experience'], ['projects', 'Projects'], ['pipeline', 'Pipeline'], ['certifications', 'Certifications'], ['contact', 'Contact'] ];
const stages = [ ['about', 'CODE'], ['skills', 'BUILD'], ['experience', 'TEST'], ['projects', 'CONTAINERIZE'], ['certifications', 'DEPLOY'], ['monitor', 'MONITOR'] ];
const icons = { cloud: Cloud, git: GitBranch, box: Box, activity: Activity, terminal: Terminal, shield: ShieldCheck, server: Server, database: Database, file: FileText };
const pipelineIcons = [Github, GitBranch, Code2, Check, Box, Layers3, Cloud, Server, Activity, Monitor];

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Premchand P — DevOps Engineer | Engineering the Flow' },
    { name: 'description', content: 'Explore Premchand P’s DevOps portfolio: AWS infrastructure, CI/CD automation, Docker, Kubernetes, engineering projects and cloud internships.' },
    { property: 'og:title', content: 'Premchand P — Engineering the Flow' },
    { property: 'og:description', content: 'Cloud infrastructure. Automated delivery. Reliable systems. Explore the DevOps portfolio of Premchand P.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

function SectionHeader({ label, note }: { label: string; note: string }) {
  return <div className="section-header"><span className="label">{label}</span><span className="rule" /><span className="section-note">{note}</span></div>;
}

function ResumeButton() {
  return contact.resumeUrl ? <Button variant="editorialOutline" asChild><a href={contact.resumeUrl} download={contact.resumeFilename}><Download /> DOWNLOAD RESUME</a></Button> : <Button variant="editorialOutline" disabled title="Resume PDF has not been provided"><Download /> RESUME PENDING</Button>;
}

function Index() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('home');
  const [expandedItems, setExpandedItems] = useState<number[]>(() => experiences.map((_, index) => index));
  const [pipelineIndex, setPipelineIndex] = useState(0);
  const [caseIndex, setCaseIndex] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactFieldName, string>>>({});
  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const formStartedAt = useRef<number>(0);
  const submissionInFlight = useRef(false);
  const saveContact = useServerFn(submitContactMessage);
  const contactMutation = useMutation({
    mutationFn: (payload: AppsScriptPayload) => saveThenNotifyContact(payload, (input) => saveContact({ data: input })),
    retry: false,
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const currentProject = caseIndex === null ? undefined : projects[caseIndex];
  const currentPipeline = pipeline[pipelineIndex] ?? pipeline[0];
  const toggleExperience = (index: number) => setExpandedItems((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      const first = visible[0]; if (first) setActive(first.target.id);
    }, { rootMargin: '-10% 0px -50% 0px', threshold: [0, 0.15, 0.3] });
    document.querySelectorAll('main > section[id]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    formStartedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (caseIndex !== null) dialog.current?.showModal();
    else dialog.current?.close();
  }, [caseIndex]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      subject: String(data.get('subject') ?? ''),
      message: String(data.get('message') ?? ''),
      website: String(data.get('website') ?? ''),
      startedAt: formStartedAt.current || Date.now(),
    };

    const parsed = contactSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Partial<Record<ContactFieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'name' || key === 'email' || key === 'subject' || key === 'message') {
          if (!nextErrors[key]) nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormFeedback({ type: 'error', message: 'Please review the highlighted fields and try again.' });
      return;
    }

    setFieldErrors({});
    setFormFeedback(null);
    submissionInFlight.current = true;
    setIsSubmitting(true);

    try {
      const result = await contactMutation.mutateAsync(payload);
      if (result.ok) {
        form.reset();
        formStartedAt.current = Date.now();
        setFormFeedback({ type: 'success', message: 'Thank you — your message has been sent successfully. I will respond shortly.' });
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setFormFeedback({ type: 'error', message: result.error });
      }
    } catch {
      setFormFeedback({ type: 'error', message: 'Unable to submit your message right now. Please try again shortly.' });
    } finally {
      submissionInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return <>
    <header className="container site-nav">
      <a className="brand-wordmark" href="#home" aria-label="Premchand P home">PREMCHAND <span className="brand-initial">P</span></a>
      <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
        {navigation.map(([id, label]) => <a key={id} href={`#${id}`} className={active === id ? 'active' : ''} onClick={() => setMenuOpen(false)}>{label}</a>)}
      </nav>
      <div className="nav-availability"><span className="status-dot" /> OPEN TO OPPORTUNITIES</div>
      <Button className="mobile-toggle" variant="tool" size="icon" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
    </header>
    <main>
      <section className="hero" id="home">
        <div className="orbit-scene"><ClientOnly fallback={<div />}><Suspense fallback={<div />}><TechnologyOrbit /></Suspense></ClientOnly><div className="orbit-caption"><div className="orbit-symbol">P.</div><span>CONNECTED BY DESIGN.<br />ENGINEERED TO DELIVER.</span></div></div>
        <div className="container hero-content">
          <div className="hero-topline"><div className="hero-identity"><div className="identity-line" /><div><strong>PREMCHAND P</strong><span>DEVOPS ENGINEER</span></div></div><div className="hero-edition">CLOUD · CODE · CONTINUITY<br />PORTFOLIO / 2026</div></div>
          <h1>ENGINEERING<br /><em>the flow.</em></h1>
          <p className="hero-description">Building reliable cloud infrastructure, automated delivery pipelines and scalable containerized environments.</p>
          <div className="hero-actions"><Button variant="editorial" asChild><a href="#projects">EXPLORE MY WORK <ArrowUpRight /></a></Button><ResumeButton /></div>
          <div className="hero-bottom"><div className="hero-tech">AWS <b>·</b> DOCKER <b>·</b> KUBERNETES <b>·</b> JENKINS</div><a className="scroll-label" href="#about">SCROLL TO DISCOVER <ArrowDown size={14} /></a></div>
        </div>
      </section>
      <div className="expertise-band"><div className="container expertise-grid">
        <div className="expertise-heading">Precision in code.<br /><em>Purpose in every deploy.</em></div>
        {[{ Icon: Cloud, title: 'CLOUD INFRASTRUCTURE', text: 'Secure foundations. Scalable environments.' }, { Icon: GitBranch, title: 'CI/CD AUTOMATION', text: 'From source to release. Without the friction.' }, { Icon: Box, title: 'CONTAINER ORCHESTRATION', text: 'Consistent workloads. Connected services.' }, { Icon: Activity, title: 'OBSERVABILITY', text: 'Clear signals. Reliable systems.' }].map(({ Icon, title, text }) => <div className="expertise-item" key={title}><Icon /><h3>{title}</h3><p>{text}</p></div>)}
      </div></div>
      <section id="about" className="section"><div className="container">
        <SectionHeader label="01 / CODE" note="THE PERSON BEHIND THE PIPELINE" />
        <div className="about-grid"><div><h2 className="section-title">The engineer behind<br /><em>the infrastructure.</em></h2><div className="about-name">Premchand P</div><p className="label">DEVOPS ENGINEER / AWS · CI/CD · DOCKER · KUBERNETES</p></div>
          <div className="about-copy"><p>DevOps Engineer with hands-on experience in AWS infrastructure, CI/CD pipelines, containerization, Linux administration, and application deployment support.</p><p>Skilled in troubleshooting pipeline failures, deployment issues, and Kubernetes pod errors, performing root cause analysis and documenting fixes as SOPs and runbooks. Experienced with Jenkins, Docker, Kubernetes, Prometheus, and Grafana, with a strong foundation in Bash and Python scripting, networking basics, and access controls.</p><p>My focus: reliable, automated cloud environments — and the careful engineering that keeps them running.</p><div className="about-meta"><MapPin />{contact.location}</div></div>
        </div>
      </div></section>
      <section id="skills" className="section skills-section"><div className="container">
        <SectionHeader label="02 / BUILD" note="A PURPOSE-BUILT TOOLKIT" />
        <div className="skills-top"><h2 className="section-title">Tools that build<br /><em>the foundation.</em></h2><p>Cloud to containers. Source control to observability. The tools behind the work.</p></div>
        <div className="skills-grid">{skillGroups.map((group) => { const Icon = icons[group.icon as keyof typeof icons]; return <div className="skill-group" key={group.title}><div className="skill-group-head"><Icon /><h3>{group.title}</h3></div><div className="skill-tags">{group.skills.map((skill) => <span className="skill-tag" key={skill}>{skill}</span>)}</div></div>; })}</div>
      </div></section>
      <section id="experience" className="section"><div className="container">
        <SectionHeader label="03 / TEST" note="LEARNING THROUGH REAL-WORLD EXECUTION" />
        <h2 className="section-title">Experience built<br /><em>through execution.</em></h2>
        <div className="experience-list">{experiences.map((experience, index) => { const isExpanded = expandedItems.includes(index); return <article className="experience-row" key={experience.company}><div className="experience-date">{experience.date}<span>REMOTE / INTERNSHIP</span></div><div className="experience-detail"><Button className="experience-summary" variant="tool" onClick={() => toggleExperience(index)} aria-expanded={isExpanded} aria-controls={`experience-${index}`}><div><h3>{experience.company}</h3><p>{experience.role}</p></div>{isExpanded ? <ChevronUp /> : <ChevronDown />}</Button><div className="skill-tags">{experience.tags.map((tag) => <span className="skill-tag" key={tag}>{tag}</span>)}</div>{isExpanded && <ul id={`experience-${index}`} className="experience-points">{experience.points.map((point) => <li key={point}>{point}</li>)}</ul>}</div></article>; })}</div>
      </div></section>
      <section id="projects" className="section projects-section"><div className="container">
        <SectionHeader label="04 / CONTAINERIZE" note="SELECTED ENGINEERING PROJECTS" />
        <div className="project-heading"><h2 className="section-title">Systems built.<br /><em>Problems solved.</em></h2><p>THREE PROJECTS. ONE ENGINEERING MINDSET.</p></div>
        <div className="projects-grid">{projects.map((project, index) => { const Icon = index === 0 ? GitBranch : index === 1 ? Layers3 : Terminal; return <article key={project.id} className="project-item"><a href="#project-case-study" onClick={(event) => { event.preventDefault(); setCaseIndex(index); }} aria-label={`View case study: ${project.fullTitle}`}><div className={`project-visual ${index === 1 ? 'cluster-visual' : index === 2 ? 'deploy-visual' : ''}`}><span className="visual-number">PROJECT / {project.id}</span><div className="visual-emblem"><Icon /></div><div className="architecture-mini">{project.nodes.map((node, i) => <Fragment key={node}>{i > 0 && <ArrowRight />}<span>{node}</span></Fragment>)}</div><span className="visual-category">{index === 1 ? 'MICROSERVICES / CONNECTED BY KUBERNETES' : index === 0 ? 'SOURCE → DELIVERY → OBSERVABILITY' : 'AUTOMATED RELEASE / REPEATABLE BY DESIGN'}</span></div></a><div className="project-caption"><div><h3>{project.title}</h3><p>{project.category}</p></div><Button variant="tool" className="project-open" onClick={() => setCaseIndex(index)} aria-label={`Open ${project.fullTitle}`}><ArrowUpRight /></Button></div></article>; })}</div>
      </div></section>
      <section id="pipeline" className="section pipeline-section"><div className="container">
        <SectionHeader label="PIPELINE / AUTOMATION" note="THE DELIVERY JOURNEY" />
        <div className="pipeline-heading"><h2 className="section-title">From code<br /><em>to cloud.</em></h2><p>A streamlined workflow transforming source code into reliable deployments and observable infrastructure.</p></div>
        <div className="pipeline-nodes" role="tablist" aria-label="Delivery pipeline stages">{pipeline.map((node, index) => { const Icon = pipelineIcons[index] ?? Code2; return <Button variant="tool" className={`pipeline-node ${index === pipelineIndex ? 'selected' : ''}`} key={node.name} onClick={() => setPipelineIndex(index)} role="tab" id={`pipeline-tab-${index}`} aria-selected={index === pipelineIndex} aria-controls="pipeline-panel"><span className="node-icon"><Icon /></span><span>{node.name}</span></Button>; })}</div>
        {currentPipeline && <div className="pipeline-detail" id="pipeline-panel" role="tabpanel" aria-labelledby={`pipeline-tab-${pipelineIndex}`}><div><span className="label">{currentPipeline.stage}</span><h3>{currentPipeline.name}</h3></div><p>{currentPipeline.detail}</p><div className="label">RELATED WORK<br />{currentPipeline.project}</div></div>}
      </div></section>
      <section id="certifications" className="section"><div className="container">
        <SectionHeader label="05 / DEPLOY" note="EDUCATION & CREDENTIALS" />
        <h2 className="section-title">Learning. Building.<br /><em>Evolving.</em></h2>
        <div className="education-grid"><div><span className="label">EDUCATION</span><div className="education-block"><span className="label">2022 — 2026</span><h3>PERI Institute of Technology</h3><p>Chennai · Bachelor of Engineering<br />Computer Science and Engineering</p><p className="label">CGPA / 8 OF 10</p></div><div className="education-block"><h3>Agathiya Matriculation<br />Higher Secondary School</h3><p>HSE (Class XII) · 75%<br />SSLC (Class X) · 92%</p></div></div><div><p className="label">CERTIFICATIONS & INTERNSHIPS</p><div className="credential-grid">{certifications.map(([title, provider]) => <article className="credential" key={`${title}-${provider}`}><Award /><h3>{title}</h3><p>{provider}</p></article>)}</div></div></div>
      </div></section>
      <section id="monitor" className="section monitor-section"><div className="container">
        <SectionHeader label="06 / MONITOR" note="OBSERVABILITY, BY DESIGN" />
        <div className="monitor-grid"><div><h2 className="section-title">Reliability doesn’t end<br /><em>at deployment.</em></h2><p className="monitor-copy">Logs, signals, and context. From Prometheus to Grafana, observability turns infrastructure behavior into understanding — and understanding into better decisions.</p></div><div className="monitor-visual"><div className="monitor-visual-top"><span>INFRASTRUCTURE SIGNALS</span><span>CONCEPTUAL VISUALIZATION / NOT LIVE DATA</span></div><svg viewBox="0 0 450 130" role="img" aria-label="Abstract infrastructure signal illustration, not live metrics">{[20, 50, 80, 110].map((y) => <line key={y} x1="0" x2="450" y1={y} y2={y} className="graph-grid" />)}<path className="graph-line" d="M0 88 L18 88 L30 70 L45 79 L65 76 L78 42 L94 65 L115 64 L130 73 L150 40 L160 58 L185 56 L200 28 L213 50 L237 54 L260 72 L280 47 L294 57 L320 48 L332 24 L350 38 L372 40 L395 18 L410 36 L450 28" /><path className="graph-line-secondary" d="M0 110 L25 103 L49 107 L70 90 L88 95 L112 87 L135 95 L157 82 L184 88 L205 73 L228 82 L250 77 L276 85 L294 65 L321 76 L346 61 L375 67 L399 53 L426 64 L450 52" /></svg><div className="monitor-legend"><span><span className="status-dot" />PROMETHEUS / SIGNALS</span><span><span className="status-dot" />GRAFANA / VISIBILITY</span></div></div></div>
      </div></section>
      <section id="contact" className="section"><div className="container">
        <SectionHeader label="07 / CONNECT" note="THE NEXT DEPLOYMENT STARTS WITH A CONVERSATION" />
        <div className="contact-grid"><div><h2 className="section-title">Let’s build<br /><em>something reliable.</em></h2><p className="contact-copy">Interested in cloud infrastructure, DevOps automation, CI/CD and building reliable systems? Let’s connect.</p><div className="contact-links"><a href={`mailto:${contact.email}`}><Mail />{contact.email}</a><a href="tel:+919677509465"><Phone />{contact.phone}</a><span><MapPin />{contact.location}</span></div><div className="social-links"><a href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">LINKEDIN ↗</a><a href={contact.githubUrl} target="_blank" rel="noopener noreferrer">GITHUB ↗</a></div></div><form className="contact-form" onSubmit={sendMessage} noValidate><input className="hp-field" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" /><label>NAME<input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.name)} />{fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}</label><label>EMAIL<input name="email" type="email" required maxLength={255} autoComplete="email" placeholder="you@example.com" disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.email)} />{fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}</label><label className="full">SUBJECT<input name="subject" required maxLength={160} placeholder="Let’s talk about…" disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.subject)} />{fieldErrors.subject && <span className="field-error">{fieldErrors.subject}</span>}</label><label className="full">MESSAGE<textarea name="message" required maxLength={4000} placeholder="Tell me what you have in mind." disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.message)} />{fieldErrors.message && <span className="field-error">{fieldErrors.message}</span>}</label>{formFeedback && <div className={`full form-feedback ${formFeedback.type === 'success' ? 'is-success' : 'is-error'}`} role={formFeedback.type === 'error' ? 'alert' : 'status'}>{formFeedback.message}</div>}<div className="full form-action"><Button type="submit" variant="editorial" disabled={isSubmitting} aria-busy={isSubmitting}>{isSubmitting ? 'SENDING…' : 'SEND MESSAGE'} {!isSubmitting && <ArrowUpRight />}</Button><span>Direct inquiry form.</span></div></form></div>
      </div></section>
    </main>
    <footer className="container footer"><div className="footer-main"><a href="#home" className="footer-name"><span className="logo">P.</span><div><strong>PREMCHAND P</strong><small>DEVOPS ENGINEER</small><small>AWS · CI/CD · DOCKER · KUBERNETES</small></div></a><div className="footer-links"><a href="#about">About</a><a href="#projects">Projects</a><a href={`mailto:${contact.email}`}>Email <ArrowUpRight size={10} /></a><a href="#home" aria-label="Back to top"><ArrowUpRight size={16} /></a></div></div><div className="footer-bottom"><span>© 2026 PREMCHAND P. ALL RIGHTS RESERVED.</span><span>PRECISION IN CODE. PURPOSE IN EVERY DEPLOY.</span></div></footer>
    <nav className="progress-rail" aria-label="Engineering journey">{stages.map(([id, stage]) => <a key={id} href={`#${id}`} className={active === id ? 'current' : ''} aria-label={stage} title={stage} />)}</nav>
    <dialog ref={dialog} className="case-dialog" id="project-case-study" onClose={() => setCaseIndex(null)} onClick={(event) => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) setCaseIndex(null); } }}>
      {currentProject && <><Button variant="tool" size="icon" className="case-close" onClick={() => setCaseIndex(null)} aria-label="Close case study"><X /></Button><span className="label">PROJECT / {currentProject.id}</span><h2>{currentProject.fullTitle}</h2><div className="skill-tags">{currentProject.tech.map((tech) => <span className="skill-tag" key={tech}>{tech}</span>)}</div><h3>TECHNICAL ARCHITECTURE</h3><div className="case-architecture">{currentProject.nodes.map((node, index) => <Fragment key={node}>{index > 0 && <ArrowRight />}<span>{node}</span></Fragment>)}</div><h3>ENGINEERING CONTRIBUTIONS</h3><ul>{currentProject.contributions.map((point) => <li key={point}>{point}</li>)}</ul></>}
    </dialog>
  </>;
}
