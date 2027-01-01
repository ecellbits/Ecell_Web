import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  MapPin,
  MessageCircle,
  Phone
} from "lucide-react";
import { FaLinkedin } from "react-icons/fa";
import SEO from "../../common/SEO";
import { useLenis } from "../../SmoothScroll";
import { teenTycoonsData } from "./t3data";
import "./t3gta.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Helper to linearly interpolate RGB channels between two colors.
 */
const lerp = (start, end, t) => Math.round(start + (end - start) * t);
const lerpRgb = (a, b, t, alpha) => {
  const r = lerp(a[0], b[0], t);
  const g = lerp(a[1], b[1], t);
  const bl = lerp(a[2], b[2], t);
  return alpha === undefined ? `rgb(${r}, ${g}, ${bl})` : `rgba(${r}, ${g}, ${bl}, ${alpha})`;
};

/**
 * Animated stat counter:
 * Counts smoothly from 0 while gradually morphing color from solid GTA yellow
 * (#facc15) into the floral GTA 6 sunset gradient across the animation progress.
 */
function AnimatedStatCounter({ stat, shouldStart, delay = 0 }) {
  const [displayValue, setDisplayValue] = useState(() =>
    stat.decimals > 0 ? (0).toFixed(stat.decimals) : "0"
  );
  const [progress, setProgress] = useState(0);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (!shouldStart || hasStartedRef.current) return undefined;
    hasStartedRef.current = true;

    const counter = { val: 0 };
    const tween = gsap.to(counter, {
      val: stat.target,
      duration: 1.9,
      delay,
      ease: "power2.out",
      onUpdate: function () {
        const p = this.progress();
        const formatted =
          stat.decimals > 0
            ? counter.val.toFixed(stat.decimals)
            : Math.round(counter.val).toString();
        setDisplayValue(formatted);
        setProgress(p);
      },
      onComplete: () => {
        const exact =
          stat.decimals > 0
            ? stat.target.toFixed(stat.decimals)
            : Math.round(stat.target).toString();
        setDisplayValue(exact);
        setProgress(1);
      }
    });

    return () => {
      tween.kill();
    };
  }, [shouldStart, stat.target, stat.decimals, delay]);

  const text = `${displayValue}${stat.suffix}`;
  // Border & corner brackets gradually morph from yellow/gold -> floral lavender/coral/peach
  const borderColor = lerpRgb([250, 204, 21], [243, 149, 155], progress, (0.22 + progress * 0.33).toFixed(3));
  const cornerTL = lerpRgb([234, 179, 8], [155, 135, 214], progress);
  const cornerBR = lerpRgb([250, 204, 21], [255, 207, 123], progress);
  const glowAlpha = (progress * 0.45).toFixed(3);
  const insetAlpha = (progress * 0.35).toFixed(3);
  const numberScale = 1 + progress * 0.05;

  return (
    <div
      className="t3-stat-card t3-card t3-frame-corner px-6 py-7 sm:py-8 text-center"
      style={{
        borderColor,
        boxShadow: `0 18px 48px -22px rgba(243, 149, 155, ${glowAlpha}), inset 0 0 40px -18px rgba(124, 114, 203, ${insetAlpha})`,
        "--t3-corner-tl": cornerTL,
        "--t3-corner-br": cornerBR
      }}
    >
      <div
        className="t3-stat-number-wrap t3-display text-5xl sm:text-6xl md:text-7xl leading-none tabular-nums"
        style={{ transform: `scale(${numberScale.toFixed(4)})` }}
        aria-label={`${stat.value} ${stat.label}`}
      >
        <span
          className="t3-stat-layer-yellow"
          style={{ opacity: (1 - progress).toFixed(3) }}
        >
          {text}
        </span>
        <span
          className="t3-stat-layer-floral"
          style={{ opacity: progress.toFixed(3) }}
          aria-hidden="true"
        >
          {text}
        </span>
      </div>
      <div className="t3-body mt-2.5 text-xs sm:text-sm uppercase tracking-[0.26em] text-white/75 font-semibold">
        {stat.label}
      </div>
    </div>
  );
}

function TeenTycoons() {
  const location = useLocation();
  const pageRef = useRef(null);
  const heroStageRef = useRef(null);
  const splashRef = useRef(null);
  const maskGroupRef = useRef(null);
  const statsRef = useRef(null);
  const timelineRef = useRef(null);
  const lenis = useLenis();

  // Always show the T3 splash gate every time the user enters /launchpad/teen_tycoons
  const [showSplash, setShowSplash] = useState(true);
  const [splashReady, setSplashReady] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [statsInView, setStatsInView] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  const {
    title,
    tagline,
    bannerImage,
    heroBgImage,
    splashBgImage,
    logoImage,
    description,
    venue,
    stats,
    timeline,
    pocs,
    faqs,
    gallery,
    registerLink
  } = teenTycoonsData;

  // Replay splash if the user clicks into T3 again with a fresh route key
  useEffect(() => {
    setShowSplash(true);
    setIntroReady(false);
    setSplashReady(false);

    let cancelled = false;
    const img = new Image();
    img.src = splashBgImage;

    const markReady = () => {
      if (!cancelled) setSplashReady(true);
    };

    if (img.complete) {
      markReady();
    } else {
      img.onload = markReady;
      img.onerror = markReady;
    }

    // Safety fallback so the splash never stalls on slow connections
    const fallback = setTimeout(markReady, 450);

    return () => {
      cancelled = true;
      clearTimeout(fallback);
    };
  }, [location.key, splashBgImage]);

  // Split verbatim description into readable paragraphs without altering any text
  const descriptionParagraphs = useMemo(() => {
    const marker = "The event culminates in the Grand Finale";
    const splitIdx = description.indexOf(marker);
    if (splitIdx === -1) return [description];
    return [
      description.slice(0, splitIdx).trim(),
      description.slice(splitIdx).trim()
    ];
  }, [description]);

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: `${title} | Launchpad 2026`,
      description,
      image: bannerImage,
      startDate: "2026-03-20T09:00:00+05:30",
      endDate: "2026-04-05T18:00:00+05:30",
      location: {
        "@type": "Place",
        name: venue,
        address: {
          "@type": "PostalAddress",
          streetAddress: "Jawahar Nagar, Shameerpet",
          addressLocality: "Hyderabad",
          postalCode: "500078",
          addressRegion: "Telangana",
          addressCountry: "IN"
        }
      },
      organizer: {
        "@type": "Organization",
        name: "E-Cell BITS Hyderabad",
        url: "https://ecellbphc.in"
      },
      offers: {
        "@type": "Offer",
        url: registerLink,
        price: "600",
        priceCurrency: "INR"
      }
    }),
    [title, description, bannerImage, venue, registerLink]
  );

  const dismissSplash = () => {
    setIntroReady(true);
    setShowSplash(false);
  };

  // Pause Lenis scroll during splash overlay & allow Escape to skip
  useEffect(() => {
    if (!showSplash) {
      if (lenis) lenis.start();
      return undefined;
    }

    if (lenis) lenis.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        dismissSplash();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (lenis) lenis.start();
    };
  }, [showSplash, lenis]);

  // Sync global Lenis scroll updates with GSAP ScrollTrigger
  useEffect(() => {
    if (!lenis) return undefined;
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    return () => {
      lenis.off("scroll", onScroll);
    };
  }, [lenis]);

  // 1. Bulletproof T3 SVG mask splash gate (uses explicit svgOrigin: "400 300")
  useEffect(() => {
    if (!showSplash || !splashReady || !splashRef.current || !maskGroupRef.current) {
      return undefined;
    }

    let heroTimer;
    const ctx = gsap.context(() => {
      gsap.set(maskGroupRef.current, {
        scale: 1,
        rotate: 0,
        opacity: 1,
        svgOrigin: "400 300"
      });
      gsap.set(splashRef.current, { opacity: 1 });

      const tl = gsap.timeline({
        onComplete: () => {
          setIntroReady(true);
          setShowSplash(false);
        }
      });

      // Brief crisp hold so users clearly see the "T3" skyline infill
      tl.to({}, { duration: 0.45 })
        .to(maskGroupRef.current, {
          rotate: 10,
          duration: 1.5,
          ease: "power4.inOut",
          svgOrigin: "400 300"
        })
        .to(
          maskGroupRef.current,
          {
            scale: 12,
            duration: 1.65,
            ease: "expo.inOut",
            svgOrigin: "400 300",
            opacity: 0,
            onStart: () => {
              heroTimer = setTimeout(() => setIntroReady(true), 600);
            }
          },
          "-=1.25"
        )
        .to(
          splashRef.current,
          {
            opacity: 0,
            duration: 0.45,
            ease: "power2.out"
          },
          "-=0.45"
        );
    }, splashRef);

    return () => {
      clearTimeout(heroTimer);
      ctx.revert();
    };
  }, [showSplash, splashReady, location.key]);

  // 2. Hero settle animation + GTA desktop mouse-move parallax
  useGSAP(
    () => {
      if (!introReady) return undefined;

      gsap.fromTo(
        ".t3-hero-viewport",
        { scale: 1.12, rotate: -2.5 },
        {
          scale: 1,
          rotate: 0,
          duration: 1.25,
          ease: "expo.out",
          clearProps: "transform"
        }
      );

      gsap.fromTo(
        ".t3-sky-layer",
        { scale: 1.16, rotate: -4 },
        { scale: 1.03, rotate: 0, duration: 1.35, ease: "expo.out" }
      );

      gsap.fromTo(
        ".t3-bg-layer",
        { scale: 1.18, rotate: -1.5 },
        { scale: 1.03, rotate: 0, duration: 1.4, ease: "expo.out" }
      );

      gsap.fromTo(
        ".t3-hero-text-layer",
        { scale: 1.1, rotate: -2, opacity: 0.3 },
        { scale: 1, rotate: 0, opacity: 1, duration: 1.2, ease: "expo.out" }
      );

      const refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 160);

      const isFinePointer =
        typeof window !== "undefined" &&
        window.matchMedia("(pointer: fine)").matches;

      let cleanupPointer = () => {};
      if (isFinePointer && heroStageRef.current) {
        const textX = gsap.quickTo(".t3-hero-text-layer", "xPercent", {
          duration: 0.7,
          ease: "power3.out"
        });
        const skyX = gsap.quickTo(".t3-sky-layer", "x", {
          duration: 0.85,
          ease: "power3.out"
        });
        const bgX = gsap.quickTo(".t3-bg-layer", "x", {
          duration: 0.65,
          ease: "power3.out"
        });
        const bgY = gsap.quickTo(".t3-bg-layer", "y", {
          duration: 0.65,
          ease: "power3.out"
        });

        const handlePointerMove = (e) => {
          const xNorm = e.clientX / window.innerWidth - 0.5;
          const yNorm = e.clientY / window.innerHeight - 0.5;
          const xMove = xNorm * 34;

          textX(xMove * 0.12);
          skyX(xMove * 0.7);
          bgX(xMove * 1.2);
          bgY(yNorm * 14);
        };

        const handlePointerLeave = () => {
          textX(0);
          skyX(0);
          bgX(0);
          bgY(0);
        };

        const stage = heroStageRef.current;
        stage.addEventListener("pointermove", handlePointerMove);
        stage.addEventListener("pointerleave", handlePointerLeave);

        cleanupPointer = () => {
          stage.removeEventListener("pointermove", handlePointerMove);
          stage.removeEventListener("pointerleave", handlePointerLeave);
        };
      }

      return () => {
        clearTimeout(refreshTimer);
        cleanupPointer();
      };
    },
    { scope: pageRef, dependencies: [introReady] }
  );

  // 3. Stats IntersectionObserver trigger (reliable across Lenis + mobile)
  useEffect(() => {
    const el = statsRef.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 4. Scroll-triggered choreography + black -> floral Timeline background transition
  useGSAP(
    () => {
      const revealEls = gsap.utils.toArray(".t3-reveal");
      revealEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true
            }
          }
        );
      });

      gsap.fromTo(
        ".t3-about-visual",
        { y: 20 },
        {
          y: -20,
          ease: "none",
          scrollTrigger: {
            trigger: "#about",
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        }
      );

      // Creative scroll transition: Timeline blooms from pure black into the floral GTA 6 sunset
      if (timelineRef.current) {
        gsap.fromTo(
          ".t3-timeline-floral-bg",
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            ease: "none",
            scrollTrigger: {
              trigger: timelineRef.current,
              start: "top 88%",
              end: "top 25%",
              scrub: 0.6
            }
          }
        );

        gsap.fromTo(
          ".t3-timeline-palm-glow",
          { opacity: 0, y: 60 },
          {
            opacity: 1,
            y: -30,
            ease: "none",
            scrollTrigger: {
              trigger: timelineRef.current,
              start: "top 75%",
              end: "bottom 40%",
              scrub: 0.8
            }
          }
        );
      }

      gsap.fromTo(
        ".t3-timeline-item",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#timeline",
            start: "top 78%",
            once: true
          }
        }
      );

      gsap.fromTo(
        ".t3-poc-card",
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#contacts",
            start: "top 84%",
            once: true
          }
        }
      );
    },
    { scope: pageRef }
  );

  const scrollToSection = (id) => {
    const el = document.querySelector(id);
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { offset: -20 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div ref={pageRef} className="t3-gta-page min-h-screen w-full">
      <SEO
        title={title}
        description={description.substring(0, 160)}
        keywords={[
          title,
          "Launchpad",
          "Launchpad 2026",
          "BITS Hyderabad",
          "Teen Tycoons BITS",
          "Startup Competition",
          "Entrepreneurship"
        ]}
        image={bannerImage}
        url="https://ecellbphc.in/launchpad/teen_tycoons"
        schemaData={jsonLd}
      />

      {/* GTA-STYLE "T3" SPLASH GATE (plays on every visit; infill = GTA Miami skyline) */}
      {showSplash && (
        <div
          ref={splashRef}
          className="t3-splash-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Teen Tycoons intro animation"
        >
          <svg
            className="t3-splash-svg"
            viewBox="0 0 800 600"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="t3SkyBack" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1b1838" />
                <stop offset="55%" stopColor="#140f24" />
                <stop offset="100%" stopColor="#050507" />
              </linearGradient>
              <mask id="t3Mask">
                <rect width="800" height="600" fill="black" />
                <g ref={maskGroupRef} className="t3-mask-group">
                  <text
                    x="400"
                    y="315"
                    fontSize="300"
                    textAnchor="middle"
                    fill="white"
                    dominantBaseline="middle"
                    fontFamily="'Pricedown', 'Arial Black', Impact, sans-serif"
                    letterSpacing="4"
                  >
                    T3
                  </text>
                </g>
              </mask>
            </defs>

            <g mask="url(#t3Mask)">
              <rect width="800" height="600" fill="url(#t3SkyBack)" />
              <image
                href={splashBgImage}
                width="800"
                height="600"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          </svg>
        </div>
      )}

      {/* 1. HERO WITH tech team/gta_theme.jpg BACKGROUND */}
      <header ref={heroStageRef} className="t3-hero-stage">
        <div className="t3-hero-viewport flex flex-col justify-between">
          {/* Matching floral GTA 6 sunset sky base */}
          <div className="t3-sky-layer" aria-hidden="true" />

          {/* User's gta_theme.jpg background (aspect-preserved via object-cover) */}
          <img
            src={heroBgImage}
            alt=""
            aria-hidden="true"
            className="t3-bg-layer"
            loading="eager"
          />

          {/* Subtle grain & readability vignette */}
          <div className="t3-hero-grain" aria-hidden="true" />
          <div className="t3-hero-vignette" aria-hidden="true" />

          {/* Top spacer for fixed E-Cell Navbar */}
          <div className="h-24 md:h-28 shrink-0" aria-hidden="true" />

          {/* Staggered Pricedown hero headline & CTA */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 pt-6 pb-10">
            <div className="t3-hero-text-layer flex flex-col items-center text-center max-w-6xl w-full">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 mb-7 sm:mb-9 bg-black/55 border border-[#ffcf7b]/50 backdrop-blur-sm">
                <span className="w-2 h-2 rounded-full bg-[#f3959b]" />
                <span className="t3-body text-[11px] sm:text-xs font-semibold uppercase tracking-[0.24em] text-white">
                  Launchpad 2026 &bull; {venue}
                </span>
              </div>

              <h1
                aria-label={title}
                className="t3-display t3-title-shadow t3-title-stroke text-white leading-[0.95] select-none w-full flex flex-col items-center gap-2 sm:gap-3"
              >
                <span className="block text-[clamp(3.6rem,13.5vw,10.5rem)] -ml-[8vw] sm:-ml-[10vw] lowercase">
                  teen
                </span>
                <span className="block text-[clamp(3.6rem,13.5vw,10.5rem)] ml-[8vw] sm:ml-[10vw] text-[#ffcf7b] lowercase">
                  tycoons
                </span>
              </h1>

              <p className="t3-body mt-14 sm:mt-16 md:mt-20 text-base sm:text-xl md:text-2xl font-medium text-white max-w-2xl leading-relaxed tracking-wide drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                {tagline}
              </p>

              <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-5">
                <a
                  href={registerLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t3-cta-primary t3-display inline-flex items-center gap-2.5 px-8 sm:px-10 py-3.5 sm:py-4 text-2xl sm:text-3xl tracking-wider no-underline"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="w-6 h-6 shrink-0" strokeWidth={2.5} />
                </a>

                <button
                  type="button"
                  onClick={() => scrollToSection("#about")}
                  className="t3-body inline-flex items-center gap-2 px-6 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-white border border-white/35 bg-black/45 hover:border-[#ffcf7b] hover:text-[#ffcf7b] backdrop-blur-sm transition-colors"
                >
                  Explore Event
                </button>
              </div>
            </div>
          </div>

          {/* Bottom bar: NO "Scroll Down" button; enlarged centered Teen Tycoons icon */}
          <div className="t3-btmbar relative z-10 w-full px-5 sm:px-10 py-5 sm:py-7">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center relative gap-3">
              <img
                src={logoImage}
                alt="Teen Tycoons emblem"
                className="t3-logo-screen h-20 sm:h-24 md:h-28 lg:h-32 w-auto object-contain"
              />

              <span className="t3-body sm:absolute sm:right-0 sm:bottom-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#ffcf7b]">
                05 Apr 2026 &bull; Grand Finale
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. ABOUT SHOWCASE SECTION */}
      <section
        id="about"
        className="relative w-full py-16 sm:py-20 lg:py-24 px-5 sm:px-8 lg:px-12 bg-black"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 t3-about-visual">
            <div className="t3-frame-corner t3-card p-3 sm:p-4">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                <img
                  src={bannerImage}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full object-cover contrast-110 brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-4">
                  <span className="t3-body text-[11px] uppercase tracking-[0.24em] text-[#ffcf7b] font-semibold">
                    {venue}
                  </span>
                  <img
                    src={logoImage}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="t3-logo-screen h-10 w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 t3-reveal">
            <span className="t3-body inline-block text-xs font-semibold uppercase tracking-[0.28em] text-[#f3959b] mb-3">
              Overview
            </span>

            <h2 className="t3-display text-5xl sm:text-6xl leading-[0.95] text-white mb-6">
              About the <span className="t3-text-floral">Event</span>
            </h2>

            <div className="space-y-4">
              {descriptionParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="t3-body text-base sm:text-lg text-white/80 leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-7 pt-7 border-t border-white/10">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 shrink-0 bg-[#eab308]/12 border border-[#eab308]/35 flex items-center justify-center text-[#facc15]">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="t3-body text-[11px] uppercase tracking-[0.2em] text-white/50 font-semibold">
                    Date
                  </div>
                  <div className="t3-body text-sm sm:text-base text-white font-medium mt-0.5">
                    20 Mar – 05 Apr 2026
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 shrink-0 bg-[#f3959b]/12 border border-[#f3959b]/40 flex items-center justify-center text-[#f3959b]">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="t3-body text-[11px] uppercase tracking-[0.2em] text-white/50 font-semibold">
                    Venue
                  </div>
                  <div className="t3-body text-sm sm:text-base text-white font-medium mt-0.5">
                    {venue}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <a
                href={registerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="t3-cta-primary t3-display inline-flex items-center gap-3 px-9 py-3.5 text-2xl sm:text-3xl tracking-wider no-underline"
              >
                <span>Register Now</span>
                <ArrowUpRight className="w-6 h-6 shrink-0" strokeWidth={2.5} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STATS COUNTERS: YELLOW -> FLORAL GTA 6 THEME ON FINALIZE */}
      <section
        id="stats"
        ref={statsRef}
        className="relative w-full py-12 sm:py-16 px-5 sm:px-8 border-y border-white/10 bg-black"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-7">
          {stats.map((stat, index) => (
            <AnimatedStatCounter
              key={stat.label}
              stat={stat}
              shouldStart={statsInView}
              delay={index * 0.14}
            />
          ))}
        </div>
      </section>

      {/* 4. EVENT TIMELINE: CREATIVE SCROLL TRANSITION BLACK -> FLORAL GTA 6 SUNSET */}
      <section
        id="timeline"
        ref={timelineRef}
        className="t3-timeline-section w-full py-20 sm:py-24 px-5 sm:px-8"
      >
        {/* Scrubbed floral gradient backdrop blooming from black on scroll */}
        <div className="t3-timeline-floral-bg" aria-hidden="true" />
        <div className="t3-timeline-palm-glow" aria-hidden="true" />

        <div className="relative z-10 max-w-5xl mx-auto">
          <div className="text-center mb-12 sm:mb-16 t3-reveal">
            <span className="t3-body inline-block text-xs font-semibold uppercase tracking-[0.28em] text-[#ffcf7b] mb-2.5 drop-shadow">
              20 Mar – 05 Apr 2026
            </span>
            <h2 className="t3-display t3-title-shadow text-5xl sm:text-6xl md:text-7xl text-white leading-none">
              Event <span className="text-[#ffcf7b]">Timeline</span>
            </h2>
          </div>

          <div className="relative">
            {/* Floral gradient spine */}
            <div
              className="t3-timeline-spine absolute left-5 md:left-1/2 top-0 bottom-0 w-px md:-translate-x-1/2"
              aria-hidden="true"
            />

            <div className="space-y-8 md:space-y-10">
              {timeline.map((item, index) => {
                const isEven = index % 2 === 0;
                return (
                  <div
                    key={item.event}
                    className={`t3-timeline-item relative flex flex-col md:flex-row items-start md:items-center w-full ${
                      isEven ? "md:flex-row-reverse" : ""
                    }`}
                  >
                    {/* Phase badge */}
                    <div
                      className="absolute left-5 md:left-1/2 -translate-x-1/2 w-9 h-9 bg-[#140f24] border-2 border-[#ffcf7b] flex items-center justify-center z-10 top-5 md:top-auto shadow-[0_0_20px_rgba(243,149,155,0.45)]"
                      aria-hidden="true"
                    >
                      <span className="t3-body text-xs font-bold text-[#ffcf7b]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <div
                      className={`w-full md:w-[45%] pl-14 md:pl-0 ${
                        isEven ? "md:text-right" : "md:text-left"
                      }`}
                    >
                      <div className="t3-timeline-card p-5 sm:p-6">
                        <span className="t3-body inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#ffcf7b] mb-1.5">
                          {item.date}
                        </span>
                        <h3 className="t3-display text-3xl sm:text-4xl text-white leading-tight mb-2">
                          {item.event}
                        </h3>
                        <p className="t3-body text-sm sm:text-[15px] text-white/82 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="hidden md:block md:w-[45%]" aria-hidden="true" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. COMPACT POINTS OF CONTACT */}
      <section
        id="contacts"
        className="t3-dark-floral-surface relative w-full py-12 sm:py-16 px-5 sm:px-8 border-t border-white/10"
      >
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8 sm:mb-10 t3-reveal">
            <span className="t3-body inline-block text-[11px] font-semibold uppercase tracking-[0.28em] text-[#f3959b] mb-2">
              Team
            </span>
            <h2 className="t3-display text-4xl sm:text-5xl text-white leading-none">
              Points of <span className="t3-text-floral">Contact</span>
            </h2>
            <p className="t3-body text-white/65 mt-2 text-xs sm:text-sm">
              Feel free to reach out for any queries!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
            {pocs.map((poc) => (
              <div
                key={poc.name}
                className="t3-poc-card t3-card t3-frame-corner p-4 flex flex-col hover:-translate-y-1.5 group"
              >
                <div className="relative h-52 sm:h-56 w-full overflow-hidden mb-4 bg-black border border-[#f3959b]/25">
                  <img
                    src={poc.image}
                    alt={poc.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    style={{ objectPosition: poc.objectPosition || "center" }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                </div>

                <h3 className="t3-display text-2xl sm:text-3xl text-white leading-tight">
                  {poc.name}
                </h3>
                <p className="t3-body text-xs font-semibold uppercase tracking-[0.2em] text-[#ffcf7b] mt-1 mb-4">
                  {poc.role}
                </p>

                <div className="mt-auto flex items-center gap-2.5">
                  <a
                    href={`tel:${poc.phone}`}
                    className="t3-body inline-flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-[#ffcf7b] text-white hover:text-black border border-white/10 hover:border-[#ffcf7b] transition-colors text-xs sm:text-sm font-semibold no-underline whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{poc.phone}</span>
                  </a>
                  <a
                    href={poc.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${poc.name} LinkedIn profile`}
                    className="w-9 h-9 shrink-0 inline-flex items-center justify-center bg-white/5 hover:bg-[#0077B5] text-white border border-white/10 hover:border-[#0077B5] transition-colors no-underline"
                  >
                    <FaLinkedin size={16} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. COMPACT FREQUENTLY ASKED QUESTIONS (2-column on desktop) */}
      <section
        id="faqs"
        className="relative w-full py-12 sm:py-16 px-5 sm:px-8 bg-[#080610] border-t border-white/10"
      >
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3.5 mb-7 sm:mb-9 t3-reveal">
            <div className="w-10 h-10 shrink-0 bg-[#f3959b]/12 border border-[#f3959b]/40 flex items-center justify-center text-[#f3959b]">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="t3-body block text-[11px] font-semibold uppercase tracking-[0.26em] text-[#ffcf7b]">
                Got Questions?
              </span>
              <h2 className="t3-display text-3xl sm:text-5xl text-white leading-none">
                Frequently Asked <span className="t3-text-floral">Questions</span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3 items-start t3-reveal">
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index;
              const panelId = `t3-faq-panel-${index}`;
              return (
                <div
                  key={faq.question}
                  className={`t3-card overflow-hidden ${
                    isOpen ? "border-[#f3959b]/65" : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left bg-transparent border-0 cursor-pointer"
                  >
                    <span
                      className={`t3-body text-sm sm:text-[15px] font-semibold leading-snug transition-colors ${
                        isOpen ? "text-[#ffcf7b]" : "text-white"
                      }`}
                    >
                      {faq.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.22 }}
                      className="text-[#f3959b] shrink-0"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="t3-body px-4 pb-3.5 pt-2.5 border-t border-white/10 text-xs sm:text-sm text-white/75 leading-relaxed">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. EVENT MEMORIES GALLERY */}
      <section
        id="gallery"
        className="relative w-full py-16 sm:py-20 bg-[#0b0816] border-t border-white/10 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center mb-10 t3-reveal">
          <span className="t3-body inline-block text-xs font-semibold uppercase tracking-[0.28em] text-[#f3959b] mb-2">
            Highlights
          </span>
          <h2 className="t3-display text-4xl sm:text-5xl text-white leading-none">
            Event <span className="t3-text-floral">Memories</span>
          </h2>
        </div>

        <div className="t3-marquee-viewport relative px-5 sm:px-0">
          <div className="t3-marquee-track">
            {[...gallery, ...gallery].map((img, idx) => (
              <div
                key={idx}
                className="w-[260px] sm:w-[380px] md:w-[440px] h-[210px] sm:h-[280px] md:h-[310px] shrink-0 overflow-hidden border border-white/10 bg-black relative group"
              >
                <img
                  src={img}
                  alt={`Teen Tycoons memory ${(idx % gallery.length) + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-end p-4">
                  <span className="t3-body text-xs uppercase tracking-[0.24em] text-[#ffcf7b] font-semibold">
                    {title}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            className="hidden sm:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0b0816] to-transparent z-10 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="hidden sm:block absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#0b0816] to-transparent z-10 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </section>

      {/* 8. FINAL REGISTRATION CALLOUT */}
      <section className="relative w-full py-16 sm:py-20 px-5 sm:px-8 bg-black border-t border-white/10 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 65% 60% at 50% 50%, rgba(127, 104, 172, 0.24) 0%, rgba(243, 149, 155, 0.14) 45%, transparent 76%)"
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-4xl mx-auto text-center t3-reveal">
          <img
            src={logoImage}
            alt="Teen Tycoons logo"
            loading="lazy"
            className="t3-logo-screen h-16 sm:h-20 w-auto mx-auto mb-5 object-contain"
          />
          <h2 className="t3-display text-5xl sm:text-7xl text-white leading-[0.9]">
            {title}
          </h2>
          <p className="t3-body mt-4 text-base sm:text-xl text-white/78 max-w-2xl mx-auto">
            {tagline}
          </p>
          <p className="t3-body mt-2 text-xs sm:text-sm uppercase tracking-[0.24em] text-[#ffcf7b] font-semibold">
            05 Apr 2026 &bull; {venue}
          </p>

          <div className="mt-8">
            <a
              href={registerLink}
              target="_blank"
              rel="noopener noreferrer"
              className="t3-cta-primary t3-display inline-flex items-center gap-3 px-10 py-3.5 text-2xl sm:text-3xl tracking-wider no-underline"
            >
              <span>Register Now</span>
              <ArrowUpRight className="w-6 h-6 shrink-0" strokeWidth={2.5} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default TeenTycoons;
