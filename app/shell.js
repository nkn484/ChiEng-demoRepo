'use strict';

const legacyNavigation = new URLSearchParams(location.search).get('legacy') === '1';
let navigation = 0;

async function showCurrentRoute() {
  const request = ++navigation;
  const route = parseLessonHash(location.hash);
  if (route) {
    const lessons = await loadBook(route.book);
    if (request !== navigation) return;

    if (lessons?.[route.lessonIndex]) {
      S.level = 'b';
      await openLesson(route.book, route.lessonIndex);
      if (request === navigation && route.blockIndex !== null) {
        document.getElementById(`b${route.blockIndex}`)?.scrollIntoView({ block: 'start' });
      }
      return;
    }
  }
  await renderHome();
}

function navigateToLesson(book, lessonIndex) {
  if (!legacyNavigation) {
    const hash = lessonHash(book, lessonIndex);
    if (location.hash !== hash) history.pushState(null, '', hash);
    return showCurrentRoute();
  }
  return openLesson(book, lessonIndex);
}

document.getElementById('home-btn').onclick = () => {
  if (location.hash) {
    const home = location.pathname + location.search;
    if (legacyNavigation) history.replaceState(null, '', home);
    else history.pushState(null, '', home);
  }
  return showCurrentRoute();
};

if (!legacyNavigation) window.addEventListener('popstate', showCurrentRoute);
showCurrentRoute();
