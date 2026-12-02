import React, { useRef, useState } from 'react';
import { Send, Mail, Phone } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { Reveal } from '../components/Reveal';
import { SocialLoopBar } from '../components/SocialLoopBar';
import { submitContactMessage } from '../lib/supabase';
import { usePortfolio } from '../context/PortfolioContext';

export default function Contact() {
  const { data } = usePortfolio();
  const formRef = useRef<HTMLFormElement>(null);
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

  return (
    <div className="pt-20 sm:pt-24 px-5 sm:px-6 max-w-6xl mx-auto min-h-[calc(100vh-80px)] text-textMain pb-10">
      <div className="grid grid-cols-12 gap-4 sm:gap-6 lg:gap-8">

        <Reveal delay={200} className="col-span-12 lg:col-span-5 mb-1 lg:mb-0">
          <h3 className="text-2xl sm:text-3xl font-bold mb-1.5 sm:mb-2.5 uppercase tracking-tighter">Let's Connect</h3>
          <p className="text-sm sm:text-base text-textMuted mb-4 sm:mb-6">
            Find me on these platforms or reach out directly
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 sm:gap-3.5">
            <a href={`mailto:${data.contact.email || 'umeshtemburwar2002@gmail.com'}`} className="flex items-center gap-3.5 group p-2.5 sm:p-3 rounded-2xl border border-white/10 bg-black/40 hover:border-[#FF6A00]/50 transition-colors">
              <div className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center group-hover:border-[#FF6A00] group-hover:text-[#FF6A00] transition-colors shrink-0">
                <Mail size={18} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm group-hover:text-[#FF6A00] transition-colors">Email</div>
                <div className="text-textMuted font-mono text-xs truncate">
                  {data.contact.email || 'umeshtemburwar2002@gmail.com'}
                </div>
              </div>
            </a>

            <a href={`tel:${(data.contact.phone || '+91 8856087984').replace(/\s+/g, '')}`} className="flex items-center gap-3.5 group p-2.5 sm:p-3 rounded-2xl border border-white/10 bg-black/40 hover:border-[#FF6A00]/50 transition-colors">
              <div className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center group-hover:border-[#FF6A00] group-hover:text-[#FF6A00] transition-colors shrink-0">
                <Phone size={18} />
              </div>
              <div>
                <div className="font-bold text-sm group-hover:text-[#FF6A00] transition-colors">Phone</div>
                <div className="text-textMuted font-mono text-xs">
                  {data.contact.phone || '+91 8856087984'}
                </div>
              </div>
            </a>
          </div>
        </Reveal>

        <Reveal delay={400} className="col-span-12 lg:col-span-6 lg:col-start-7">
          <form
            ref={formRef}
            onSubmit={sendEmail}
            className="flex flex-col gap-3.5 sm:gap-5"
          >
            <div className="border-b border-border pb-1 focus-within:border-primary transition-colors">
              <input name="from_name" type="text" placeholder="Your name" required className="w-full bg-transparent outline-none font-mono text-sm py-1.5 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1 focus-within:border-primary transition-colors">
              <input name="from_email" type="email" placeholder="you@email.com" required className="w-full bg-transparent outline-none font-mono text-sm py-1.5 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1 focus-within:border-primary transition-colors">
              <input name="subject" type="text" placeholder="Job opportunity / Project inquiry" required className="w-full bg-transparent outline-none font-mono text-sm py-1.5 placeholder:text-textMuted/50 text-textMain" />
            </div>
            <div className="border-b border-border pb-1 focus-within:border-primary transition-colors">
              <textarea name="message" placeholder="Tell me about your project or opportunity..." required rows={2} className="w-full bg-transparent outline-none font-mono text-sm py-1.5 placeholder:text-textMuted/50 resize-y text-textMain" />
            </div>

            {submitStatus === 'success' && (
              <div className="text-[#56D8E8] font-mono text-sm">Message sent successfully!</div>
            )}
            {submitStatus === 'error' && (
              <div className="text-red-500 font-mono text-sm">{errorMessage}</div>
            )}

            <button type="submit" disabled={isSubmitting} className="mt-3 sm:mt-4 w-full sm:w-auto self-start px-8 py-3.5 rounded-full bg-[#FF6A00] text-black hover:bg-[#ff7f24] font-mono text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? 'Sending...' : 'Send Message'} {!isSubmitting && <Send size={15} className="group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>

          {/* Below Send Message: 0.90s Logo <-> Name white loop */}
          <div className="mt-5 pt-5 border-t border-white/10">
            <SocialLoopBar className="justify-between sm:justify-start" />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
