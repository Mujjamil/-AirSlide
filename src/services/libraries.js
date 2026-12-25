// Only fetch the tools a visitor uses. Concurrent requests share a download.
const pending = new Map();

function loadScript(name, url) {
  if (window[name]) return Promise.resolve();
  if (pending.has(name)) return pending.get(name);

  const script = document.createElement('script');
  const download = new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      pending.delete(name);
      if (window[name]) resolve();
      else {
        script.remove();
        reject(new Error('Could not load ' + name + '. Check your connection and try again.'));
      }
    };
    const timeout = setTimeout(finish, 15000);
    script.onload = script.onerror = finish;
    script.crossOrigin = 'anonymous';
    script.src = url;
    document.head.appendChild(script);
  });
  pending.set(name, download);
  return download;
}

export function loadCameraTools() {
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe';
  return Promise.all([
    loadScript('Camera', base + '/camera_utils/camera_utils.js'),
    loadScript('Hands', base + '/hands/hands.js'),
  ]);
}

export async function loadPdfTools() {
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';
  await loadScript('pdfjsLib', base + '/pdf.min.js');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + '/pdf.worker.min.js';
}
