const THREAT_WORDS = [
  "kill","die","rape","acid","harass","abuse","threat","blackmail","leak","hack",
  "bitch","slut","whore","chutiya","randi","suicide","burn","bomb","shoot","knife"
];

let last = 0;

function scan() {
  if (Date.now() - last < 8000) return;
  const text = document.body.innerText.toLowerCase();
  const found = THREAT_WORDS.filter(w => text.includes(w));
  if (found.length > 0) {
    last = Date.now();
    chrome.runtime.sendMessage({
      type: 'THREAT',
      keywords: found,
      text: document.body.innerText
    });
  }
}

// Watch every text change
new MutationObserver(() => setTimeout(scan, 1500)).observe(document.body, {
  childList: true, subtree: true, characterData: true
});

// First scan after load
window.addEventListener('load', () => setTimeout(scan, 3000));
setTimeout(scan, 2000);