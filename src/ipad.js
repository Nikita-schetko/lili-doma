// Safari in desktop mode on iPad can identify itself as a Mac.
export function isIPad(nav){
  const ua=nav.userAgent||'';
  return /iPad/.test(ua)||(!/iPhone|iPod|Android/.test(ua)&&
    (/Macintosh/.test(ua)||nav.platform==='MacIntel')&&nav.maxTouchPoints>1)
}
