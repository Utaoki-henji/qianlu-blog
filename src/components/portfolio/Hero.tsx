import { useEffect, useRef, useState } from 'react';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, CodeXml, Pause, Play } from 'lucide-react';

import SpotlightCanvas from './canvas/SpotlightCanvas';
import AuroraBackground from './background/AuroraBackground';
import FloatingShapes from './background/FloatingShapes';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { SOCIAL_ICONS } from './icons/social-icon-map';
import { useMotionTier } from './hooks/use-motion-tier';
import { duration } from './lib/motion';
import { playFrames, stopPanel } from '../../lib/panel';
import { FOCUS_RING_CLASS, PRESS_CLASS } from './lib/press';
import { cn } from './lib/utils';
import { SOCIAL_LINKS } from '../../data/social';
import { SITE } from '../../data/site';
import type { ui } from '../../i18n/ui';

type Copy = (typeof ui)['zh' | 'en'];

interface Props {
  hero: Copy['hero'];
  social: Copy['social'];
  socialTitle: string;
  hasPosts: boolean;
}

export default function Hero({ hero, social, socialTitle, hasPosts }: Props) {
  const motionTier = useMotionTier();
  const [still, setStill] = useState(false);
  const backgroundAction = still ? hero.resumeBackground : hero.pauseBackground;
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const scrollTrigger = useRef<ScrollTrigger | undefined>(undefined);

  function toggleBackground() {
    const layer = bgRef.current!;
    const transform = getComputedStyle(layer).transform;
    if (still) {
      // 暂停期间可能滚到了别处。从停住的画面平滑接回当前滚动位置。
      scrollTrigger.current?.enable(false);
      layer.style.removeProperty('--held-depth');
      playFrames(layer, [{ transform }, {}], duration.base, 'enter');
    } else {
      stopPanel(layer);
      scrollTrigger.current?.disable(false);
      // WebKit 仍会根据滚动时间线更新 paused 动画，显式保留实际显示的帧。
      layer.style.setProperty('--held-depth', transform);
    }
    setStill(!still);
  }

  // 首帧、移动端与减少动效都不依赖 GSAP。只在桌面首屏联动背景。
  useEffect(() => {
    if (motionTier !== 'full' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const section = sectionRef.current!;
    const layer = bgRef.current!;
    const desktop = window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
    const nativeScroll = CSS.supports('view-timeline-name: --hero-exit') &&
      CSS.supports('animation-range: exit-crossing 0% exit-crossing 100%');
    let visible = true;
    const pause = () => {
      // 平板宽度的英文导航也会使用折叠菜单，打开时暂停下方的光斑和漂移。
      const blocked = !visible || document.hidden || !!document.querySelector('.site-dialog[open], .mobile-menu[open]');
      section.toggleAttribute('data-paused', blocked);
      const trigger = scrollTrigger.current;
      if (!trigger || section.hasAttribute('data-still')) return;
      if (blocked) trigger.disable(false);
      else trigger.enable(false);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      pause();
    });
    observer?.observe(section);
    // 顶层 dialog 抢走鼠标后，WebKit 不一定向背景分派 pointerleave。
    const modal = new MutationObserver(pause);
    document.querySelectorAll('.site-dialog, .mobile-menu').forEach(panel => modal.observe(panel, { attributeFilter: ['open'] }));
    document.addEventListener('visibilitychange', pause);
    pause();

    let generation = 0;
    let revert: (() => void) | undefined;
    const sync = async () => {
      const id = ++generation;
      stopPanel(layer);
      revert?.();
      revert = undefined;
      if (!desktop.matches || nativeScroll) return;
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
        if (id !== generation) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          scrollTrigger.current = gsap.to(layer, {
            scale: 1.05, yPercent: 2, ease: 'none',
            scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
          }).scrollTrigger;
          if (section.matches('[data-still], [data-paused]')) scrollTrigger.current?.disable(false);
        }, section);
        revert = () => {
          scrollTrigger.current = undefined;
          ctx.revert();
        };
      } catch {
        // 动效分包不可用时继续保留纯 CSS 背景。
      }
    };

    void sync();
    desktop.addEventListener('change', sync);
    return () => {
      generation++;
      stopPanel(layer);
      revert?.();
      observer?.disconnect();
      modal.disconnect();
      section.removeAttribute('data-paused');
      desktop.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [motionTier]);

  return (
    <section
      id="home"
      data-hero=""
      data-still={still ? '' : undefined}
      ref={sectionRef}
      className="hero-stage bg-cream relative isolate flex min-h-screen items-center justify-center overflow-hidden"
    >
      {/* 背景层：纯代码生成的极光渐变 + 漂浮几何（不含任何图片）。
          isolate 让 -z-10 层留在本 section 的层叠上下文内，
          避免逃逸到根层叠上下文后被页面底色(bg-cream)盖住。 */}
      <div ref={bgRef} className="hero-backdrop absolute inset-0 -z-10">
        <AuroraBackground />
        <FloatingShapes />
        {/* 超大背景字：仅提供英文节奏，不参与语义与交互 */}
        <span
          aria-hidden="true"
          className="text-ink/[0.03] pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[clamp(4rem,16vw,16rem)] font-bold tracking-[-0.06em] whitespace-nowrap uppercase select-none"
        >
          QIANLU
        </span>
      </div>

      {motionTier === 'full' && !still && <SpotlightCanvas />}

      <div className="relative container mx-auto px-4 py-28 sm:px-6 lg:px-8">
        <div className="hero-content mx-auto max-w-3xl text-center">
          <div className="hero-badge">
            <Badge variant="secondary" className="bg-clay/10 text-clay mb-8">
              {hero.badge}
            </Badge>
          </div>

          <h1
            className="text-gradient text-display mb-6 pb-[0.06em] font-bold text-balance"
          >
            {SITE.brand}
          </h1>

          <p className="text-ink/85 text-lead mb-5 font-medium text-balance">
            {hero.tagline1}
          </p>

          <p
            className="text-ink/75 mx-auto mb-12 max-w-2xl text-base leading-relaxed text-balance whitespace-pre-line sm:text-lg sm:whitespace-normal"
          >
            {hero.tagline2}
          </p>

          <div
            className="hero-actions mb-14 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4"
          >
            <Button size="lg" asChild>
              <a className="hero-btn-primary" href="#tools">
                <CodeXml aria-hidden="true" />
                {hero.ctaProjects}
              </a>
            </Button>
            {hasPosts && (
              <Button size="lg" variant="outline" asChild
                className="border-ink/40 text-ink hover:bg-ink/5 hover:text-ink bg-transparent">
                <a className="hero-btn-ghost" href="#latest-posts">
                  {hero.ctaPosts}
                  <ArrowRight aria-hidden="true" />
                </a>
              </Button>
            )}
          </div>

          <nav data-hero-social="" aria-label={socialTitle} className="flex items-center justify-center gap-1">
            {SOCIAL_LINKS.map((link) => {
              const Icon = SOCIAL_ICONS[link.id];
              return (
                <a
                  key={link.id}
                  data-hero-social-link={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social[link.id]}
                  aria-label={social[link.id]}
                  className={cn(
                    'text-ink/70 hover:bg-ink/5 hover:text-clay rounded-full p-3 transition-colors',
                    PRESS_CLASS,
                    FOCUS_RING_CLASS
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" focusable="false" />
                </a>
              );
            })}
          </nav>
        </div>
      </div>
      <a href="#home-content" aria-label={hero.scrollHint} title={hero.scrollHint}
         className="text-ink/50 hover:text-clay absolute bottom-4 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-full transition-colors hover:bg-ink/5">
        <ArrowDown className="size-4" aria-hidden="true" />
      </a>
      {motionTier === 'full' && (
        <Button type="button" variant="ghost" size="icon" className="hero-pause absolute right-5 bottom-4 size-11 text-ink/60 hover:text-clay"
          title={backgroundAction} aria-label={backgroundAction} onClick={toggleBackground}>
          {still ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </Button>
      )}
    </section>
  );
}
