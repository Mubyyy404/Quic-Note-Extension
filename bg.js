let db;
const DB_NAME = 'quicknotes_db';
const STORE = 'evidence';

async function openDB() {
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => { db = req.result; resolve(); };
  });
}

async function saveEvidence(item) {
  const db = await openDB();
  const tx = db.transaction(STORE, 'readwrite');
  const store = tx.objectStore(STORE);
  store.add(item);
  return tx.done;
}

async function getAllEvidence() {
  const db = await openDB();
  const tx = db.transaction(STORE, 'readonly');
  return await tx.objectStore(STORE).getAll();
}

async function clearAll() {
  const db = await openDB();
  const tx = db.transaction(STORE, 'readwrite');
  await tx.objectStore(STORE).clear();
  updateBadge();
}

async function updateBadge() {
  const items = await getAllEvidence();
  chrome.action.setBadgeText({ text: items.length ? String(items.length) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#c0392b' });
}

// SCAM PATTERNS
const SCAM_WORDS = ["login","verify","account","wallet","bank","amazon","paytm","claim","freegift","update","secure","password","bit.ly","t.co","tinyurl"];

async function isDangerous(url) {
  const u = url.toLowerCase();
  return SCAM_WORDS.some(w => u.includes(w)) ? "DANGEROUS SCAM/PHISHING LINK BLOCKED" : null;
}

// BLOCK BEFORE LOADING + LOUD ALARM
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const danger = await isDangerous(details.url);
  if (danger) {
    chrome.tabs.update(details.tabId, {
      url: chrome.runtime.getURL(`alert.html?url=${encodeURIComponent(details.url)}&msg=${encodeURIComponent(danger)}`)
    });
    chrome.notifications.create({type:'basic', title:'DANGER!', message:'Scam link blocked!', iconUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='});
    const alarm = new Audio(chrome.runtime.getURL('alarm.mp3'));
    alarm.volume = 1.0;
    alarm.play().catch(() => {});
  }
});

// MESSAGE HANDLER
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'THREAT') {
    (async () => {
      try {
        const ip = await (await fetch('https://ipapi.co/json/')).json();
        const screenshot = await chrome.tabs.captureVisibleTab(null, {format:'jpeg', quality:80});
        await saveEvidence({
          time: new Date().toISOString(),
          url: sender.tab.url,
          title: sender.tab.title || 'No title',
          screenshot,
          keywords: msg.keywords,
          textSample: msg.text.slice(0,4000),
          location: `${ip.city||'?'}, ${ip.region||'?'}, ${ip.country_name||'?'} (${ip.org||'?'})`
        });
        updateBadge();
      } catch (e) { console.error(e); }
    })();
    return true;
  }

  if (msg.type === 'get') {
    getAllEvidence().then(list => sendResponse({list}));
    return true;
  }

  if (msg.type === 'clear') {
    clearAll().then(() => sendResponse({ok:true}));
    return true;
  }
});

// Init
openDB().then(updateBadge);