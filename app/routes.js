'use strict';

function parseLessonHash(hash) {
  // The existing deep links use zero-based indexes, including the book 1 introduction.
  const match = /^#\/(b[1-4])\/(\d+)(?:\/(\d+))?\/?$/.exec(hash);
  if (!match) return null;

  const [, book, lesson, block] = match;
  const lessonIndex = Number(lesson);
  const blockIndex = block === undefined ? null : Number(block);
  if (!Number.isSafeInteger(lessonIndex) || (blockIndex !== null && !Number.isSafeInteger(blockIndex))) {
    return null;
  }
  return { book, lessonIndex, blockIndex };
}

function lessonHash(book, lessonIndex) {
  return `#/${book}/${lessonIndex}`;
}
