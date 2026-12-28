'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import AOS from 'aos';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'aos/dist/aos.css';
import './scroll-effects.css';

gsap.registerPlugin(ScrollTrigger);

export default function ScrollEffects() {
  const pathname = usePathname();
  const progressRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
    const updateScrollTrigger = () => ScrollTrigger.update();
    const tick = (time) => lenis.raf(time * 1000);

    lenis.on('scroll', updateScrollTrigger);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', updateScrollTrigger);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !progressRef.current) return;

    const progressTween = gsap.to(progressRef.current, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'max',
        scrub: 0.2,
      },
    });

    return () => progressTween.kill();
  }, []);

  useEffect(() => {
    AOS.init({
      duration: 600,
      easing: 'ease-out-cubic',
      once: true,
      offset: 72,
      disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const main = document.querySelector('main');
    if (!main) return;

    const applyPageAnimations = () => {
      if (pathname !== '/') {
        main.querySelectorAll(':scope > :not(.modal-backdrop)').forEach((element, index) => {
          if (element.hasAttribute('data-aos')) return;
          element.setAttribute('data-aos', 'fade-up');
          element.setAttribute('data-aos-duration', '600');
          element.setAttribute('data-aos-delay', String(Math.min(index * 55, 165)));
        });
      }

      main.querySelectorAll('.about-hero > img, .auth-photo').forEach((element) => {
        element.setAttribute('data-gsap-parallax', '');
      });
    };

    applyPageAnimations();
    AOS.refreshHard();

    let observer;
    const animations = gsap.context(() => {
      const animatedElements = new WeakSet();
      const attachScrollAnimations = () => {
        gsap.utils.toArray('[data-gsap-parallax]').forEach((element) => {
          if (animatedElements.has(element)) return;
          animatedElements.add(element);
          gsap.to(element, {
            yPercent: 8,
            scale: 1.06,
            ease: 'none',
            scrollTrigger: {
              trigger: element.closest('.hero-visual') || element.closest('.about-hero') || element,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          });
        });
      };

      if (!reducedMotion) attachScrollAnimations();

      observer = new MutationObserver(() => {
        applyPageAnimations();
        AOS.refreshHard();
        if (!reducedMotion) {
          animations.add(attachScrollAnimations);
          ScrollTrigger.refresh();
        }
      });
      observer.observe(main, { childList: true, subtree: true });
    });

    return () => {
      observer?.disconnect();
      animations.revert();
    };
  }, [pathname]);

  return <div ref={progressRef} className="scroll-progress" aria-hidden="true" />;
}