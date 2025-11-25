document.addEventListener('DOMContentLoaded', () => {
  chrome.runtime.sendMessage({type:'get-evidence'}, r => {
    document.getElementById('count').textContent = r?.list?.length || 0;
  });
  document.getElementById('view').onclick = () => chrome.tabs.create({url:'evidence.html'});
  document.getElementById('report').onclick = () => chrome.tabs.create({url:'report.html'});
  document.getElementById('sos').onclick = () => chrome.tabs.create({url:'sos.html'});
  document.getElementById('clear').onclick = () => {
    if(confirm('Delete all evidence?')) {
      chrome.runtime.sendMessage({type:'clear-evidence'});
      document.getElementById('count').textContent = '0';
    }
  };
});
