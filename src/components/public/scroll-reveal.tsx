"use client";

import { useEffect } from "react";

export function ScrollReveal() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || !("IntersectionObserver" in window)) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".about-experience .about-reveal"));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("reveal-visible");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
    for (const section of sections) {
      if (section.getBoundingClientRect().top < window.innerHeight * .92) continue;
      section.classList.add("reveal-ready");
      observer.observe(section);
    }
    const reset = () => {
      if (motion.matches) {
        observer.disconnect();
        sections.forEach(section => section.classList.remove("reveal-ready", "reveal-visible"));
      }
    };
    motion.addEventListener("change", reset);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", reset);
      sections.forEach(section => section.classList.remove("reveal-ready", "reveal-visible"));
    };
  }, []);
  return null;
}
