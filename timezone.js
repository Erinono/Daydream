!function(){const e=new Date,t=e.toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});console.log('DreamJournal UTC mode: '+t)}();

// Load the journal pagination correction after the existing deferred scripts so it
// can replace the older reversed pagination behavior without changing other features.
window.addEventListener('load', () => {
  const script = document.createElement('script');
  script.src = 'book-navigation-fix.js';
  document.head.append(script);
}, { once: true });
