// The preview contains synthetic course data. Only these paths can be served.
const previewPath = /^(?:index\.html|app\/[a-z-]+\.(?:js|css)|lib\/hanzi-writer\.min\.js|data\/js\/(?:b[1-4]|b1-chars|b1-tts|games-b1|hsk|hsk-idx|hsk-tts)\.js|audio\/b1\/smoke-tone\.mp3)$/;

const previewCsp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

module.exports = { previewCsp, previewPath };
