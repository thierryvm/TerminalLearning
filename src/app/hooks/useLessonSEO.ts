import { useEffect } from 'react';
import { Module, Lesson } from '../data/curriculum';
import { PAGE_SEO, lessonPageSeo, shareImageAlt, shareImagePath, shareTitle, type PageSeo } from '../data/pageSeo';
import { useLocale } from '../i18n/locale';
import { useAlternates } from '../i18n/useAlternates';

const BASE_URL = 'https://terminallearning.dev';

/**
 * Set one tag of the head. The pages opened by a personal link (certificate,
 * invitation) are served without canonical nor og:url: the tag is created
 * when the visitor moves on to a page that has one.
 */
function setTag(tag: 'meta' | 'link', key: string, name: string, attr: string, value: string) {
  let el = document.head.querySelector(`${tag}[${key}="${name}"]`);
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(key, name);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/** Same values as the prerendered HTML (withHead in scripts/prerender-html.mjs). */
function applyHead(seo: PageSeo) {
  const { title, description, path } = seo;
  const url = `${BASE_URL}${path}`;
  const image = `${BASE_URL}${shareImagePath(path)}`;
  document.title = title;
  setTag('meta', 'name', 'description', 'content', description);
  setTag('link', 'rel', 'canonical', 'href', url);
  setTag('meta', 'property', 'og:title', 'content', shareTitle(seo));
  setTag('meta', 'property', 'og:description', 'content', description);
  setTag('meta', 'property', 'og:url', 'content', url);
  setTag('meta', 'property', 'og:image', 'content', image);
  setTag('meta', 'property', 'og:image:alt', 'content', shareImageAlt(seo));
  setTag('meta', 'name', 'twitter:title', 'content', shareTitle(seo));
  setTag('meta', 'name', 'twitter:description', 'content', description);
  setTag('meta', 'name', 'twitter:image', 'content', image);
}

export function usePageSEO({ title, description, path, shareTitle: own }: PageSeo) {
  useEffect(() => {
    applyHead({ title, description, path, shareTitle: own });
    return () => applyHead(PAGE_SEO.home);
  }, [title, description, path, own]);
}

export function useLessonSEO(mod: Module, lesson: Lesson, moduleId: string, lessonId: string) {
  const locale = useLocale();
  useAlternates(`/app/learn/${moduleId}/${lessonId}`);
  usePageSEO(lessonPageSeo({ id: moduleId, title: mod.title }, { ...lesson, id: lessonId }, locale));
}
