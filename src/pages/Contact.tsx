import React, { useEffect, useRef, useState } from 'react';
import { Send, Mail, Phone } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Reveal } from '../components/Reveal';
import { IconLinkedin as Linkedin, IconInstagram as Instagram } from '../components/icons/BrandIcons';
import { submitContactMessage } from '../lib/supabase';
import { usePortfolio } from '../context/PortfolioContext';

// Custom github icon
const Github = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function Contact() {
  const { data } = usePortfolio();
  const shouldReduceMotion = useReducedMotion();
  const [showLogoNames, setShowLogoNames] = useState(false);
  const [loopPaused, setLoopPaused] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (shouldReduceMotion || loopPaused) return;
    const timer = window.setInterval(() => {
      setShowLogoNames((prev) => !prev);
    }, 900);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, loopPaused]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('Unable to send your message. Please try again.');

  const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || !formRef.current) return;

    const form = formRef.current;
    const formData = new FormData(form);
    const name = (formData.get('from_name') as string)?.trim();
    const email = (formData.get('from_email') as string)?.trim();
    const subject = (formData.get('subject') as string)?.trim();
    const message = (formData.get('message') as string)?.trim();

    if (!name || !email || !subject || !message) {
      setSubmitStatus('error');
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setSubmitStatus('error');
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    // 1. Submit to Supabase database first
    let dbSaved = false;
    try {
      const dbRes = await submitContactMessage({
        name,
        email,
        subject,
        message,
      });
      if (dbRes.success) {
        dbSaved = true;
      }
    } catch (e) {
      console.warn('Supabase contact submission notice:', e);
    }

    // 2. Also send via EmailJS if configured
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_wj63ist';
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_epchntq';
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'nM0f7KJ9W89tIlqZB';

    if (!serviceId || !templateId || !publicKey) {
      if (dbSaved) {
        setSubmitStatus('success');
        form.reset();
        setIsSubmitting(false);
        return;
      }
      setSubmitStatus('error');
      setErrorMessage(
        'Unable to send message at this moment. Please email directly at umeshtemburwar2002@gmail.com.'
      );
      setIsSubmitting(false);
      return;
    }

    emailjs
      .sendForm(serviceId, templateId, form, {
        publicKey: publicKey,
      })
      .then((response) => {
        if (import.meta.env.DEV) {
          console.info('[EmailJS Diagnostics] Delivery success:', response.status, response.text);
        }
        setSubmitStatus('success');
        form.reset();
      })
      .catch(() => {
        if (dbSaved) {
          // Message was saved to database anyway
          setSubmitStatus('success');
          form.reset();
          return;
        }
        setSubmitStatus('error');
        setErrorMessage(
          'Unable to send your message. Please try again or reach out directly.'
        );
      })
      .finally(() => setIsSubmitting(false));
  };

  const socialPlatforms = [
    {
      name: 'GitHub',
      href: data.hero.githubUrl || 'https://github.com/Umesh-Temburwar',
      external: true,
      icon: <Github size={22} />,
    },
    {
      name: 'LinkedIn',
      href: data.hero.linkedinUrl || 'https://www.linkedin.com/in/umesh-temburwar',
      external: true,
      icon: <Linkedin className="w-5 h-5" />,
    },
    {
      name: 'Instagram',
      href: data.hero.instagramUrl || 'https://www.instagram.com/umesh_temburwar',
      external: true,
      icon: <Instagram className="w-5 h-5" />,
    },
    {
      name: 'Email',
      href: `mailto:${data.contact.email || 'umeshtemburwar2002@gmail.com'}`,
      external: false,
      icon: <Mail size={22} />,
    },
    {
      name: 'Phone',
      href: `tel:${(data.contact.phone || '+91 8856087984').replace(/\s+/g, '')}`,
      external: false,
      icon: <Phone size={22} />,
    },
  ];

  return (
    <div className="pt-24 sm:pt-28 px-5 sm:px-6 max-w-6xl mx-auto min-h-[calc(100vh-80px)] text-textMain pb-12">
      <div className="grid grid-cols-12 gap-6 lg:gap-8">

        <Reveal delay={200} className="col-span-12 lg:col-span-5 mb-2 lg:mb-0">
          <h3 className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-3 uppercase tracking-tighter">Let's Connect</h3>
          <p className="text-base sm:text-lg text-textMuted mb-5 sm:mb-8">
            Find me on these platforms or reach out directly
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 sm:gap-4">
            <a href={`mailto:${data.contact.email || 'umeshtemburwar2002@gmail.com'}`} className="flex items-center gap-4 group p-3 rounded-2xl border border-white/10 bg-black/40 hover:border-[#FF6A00]/50 transition-colors">
              <div className="w-11 h-11 rounded-xl border border-white/10 flex items-center justify-center group-hover:border-[#FF6A00] group-hover:text-[#FF6A00] transition-colors shrink-0">
                <Mail size={19} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm sm:text-base group-hover:text-[#FF6A00] transition-colors">Email</div>
                <div className="text-textMuted font-mono text-xs truncate">
                  {data.contact.email || 'umeshtemburwar2002@gmail.com'}
                </div>
              </div>
            </a>

            <a href={`tel:${(data.contact.phone || '+91 8856087984').replace(/\s+/g, '')}`} className="flex items-center gap-4 group p-3 rounded-2xl border border-white/10 bg-black/40 hover:border-[#FF6A00]/50 transition-colors">
              <div className="w-11 h-11 rounded-xl border border-white/10 flex items-center justify-center group-hover:border-[#FF6A00] group-hover:text-[#FF6A00] transition-colors shrink-0">
                <Phone size={19} />
              </div>
              <div>
                <div className="font-bold text-sm sm:text-base group-hover:text-[#FF6A00] transition-colors">Phone</div>
                <div className="text-textMuted font-mono text-xs">
                  {data.contact.phone || '+91 8856087984'}
                </div>
              </div>
            </a>
          </div>

          {/* Mobile-only 0.90s Logo <-> Name animated loop (replaces bottom duplicate on mobile) */}
          <div
            className="mt-4 flex flex-wrap lg:hidden items-center justify-between gap-2"
            onMouseEnter={() => setLoopPaused(true)}
            onMouseLeave={() => setLoopPaused(false)}
          >
            {socialPlatforms.map((item) => (
              <a
                key={`mobile-${item.name}`}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                aria-label={item.name}
                title={item.name}
                className="relative flex-1 min-w-[62px] h-11 px-2 rounded-xl border border-white/10 bg-black/50 flex items-center justify-center text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] transition-colors overflow-hidden"
              >
                {shouldReduceMotion ? (
                  item.icon
                ) : (
                  <AnimatePresence mode="wait" initial={false}>
                    {showLogoNames ? (
                      <motion.span
                        key="m-name"
                        initial={{ opacity: 0, rotateX: -75, y: 6 }}
                        animate={{ opacity: 1, rotateX: 0, y: 0 }}
                        exit={{ opacity: 0, rotateX: 75, y: -6 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF6A00] whitespace-nowrap"
                      >
                        {item.name}
                      </motion.span>
                    ) : (
                      <motion.span
                        key="m-logo"
                        initial={{ opacity: 0, rotateX: -75, y: 6 }}
                        animate={{ opacity: 1, rotateX: 0, y: 0 }}
                        exit={{ opacity: 0, rotateX: 75, y: -6 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="flex items-center justify-center"
                      >
                        {item.icon}
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </a>
            ))}
          </div>
        </Reveal>

        <Reveal delay={400} className="col-span-12 lg:col-span-6 lg:col-start-7">
          <form
            ref={formRef}
            onSubmit={sendEmail}
            className="flex flex-col gap-5 sm:gap-6"
          >
            <div className="border-b border-border pb-1.5 focus-within:border-primary transition-colors">
              <input name="from_name" type="text" placeholder="Your name" required className="w-full bg-transparent outline-none font-mono text-sm py-2 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1.5 focus-within:border-primary transition-colors">
              <input name="from_email" type="email" placeholder="you@email.com" required className="w-full bg-transparent outline-none font-mono text-sm py-2 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1.5 focus-within:border-primary transition-colors">
              <input name="subject" type="text" placeholder="Job opportunity / Project inquiry" required className="w-full bg-transparent outline-none font-mono text-sm py-2 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1.5 focus-within:border-primary transition-colors">
              <textarea name="message" placeholder="Tell me about your project or opportunity..." required rows={3} className="w-full bg-transparent outline-none font-mono text-sm py-2 placeholder:text-textMuted/50 resize-y text-textMain" />
            </div>

            {submitStatus === 'success' && (
              <div className="text-[#56D8E8] font-mono text-sm">Message sent successfully!</div>
            )}
            {submitStatus === 'error' && (
              <div className="text-red-500 font-mono text-sm">{errorMessage}</div>
            )}

            <button type="submit" disabled={isSubmitting} className="w-full sm:w-auto self-start px-8 py-3.5 rounded-full bg-[#FF6A00] text-black hover:bg-[#ff7f24] font-mono text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? 'Sending...' : 'Send Message'} {!isSubmitting && <Send size={15} className="group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>
        </Reveal>

        {/* Desktop Below Form: Logo <-> Name 0.90s Animated Loop (hidden on mobile to avoid duplicate) */}
        <div
          className="hidden lg:flex col-span-12 mt-4 pt-6 border-t border-white/10 flex-wrap items-center justify-center gap-4"
          onMouseEnter={() => setLoopPaused(true)}
          onMouseLeave={() => setLoopPaused(false)}
        >
          {socialPlatforms.map((item) => (
            <a
              key={item.name}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              aria-label={item.name}
              title={item.name}
              className="relative min-w-[100px] sm:min-w-[116px] h-11 sm:h-12 px-3.5 sm:px-4 rounded-2xl border border-white/10 bg-black/50 flex items-center justify-center text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] transition-colors shadow-lg overflow-hidden"
            >
              {shouldReduceMotion ? (
                <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
                  {item.icon}
                  <span>{item.name}</span>
                </span>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  {showLogoNames ? (
                    <motion.span
                      key="name"
                      initial={{ opacity: 0, y: 10, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.92 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF6A00]"
                    >
                      {item.name}
                    </motion.span>
                  ) : (
                    <motion.span
                      key="logo"
                      initial={{ opacity: 0, y: 10, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.92 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-center"
                    >
                      {item.icon}
                    </motion.span>
                  )}
                </AnimatePresence>
              )}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
