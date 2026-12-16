const copyButton = document.querySelector('#copy-code');
const codeField = document.querySelector('#invite-code');
const copyStatus = document.querySelector('#copy-status');

copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codeField.value);
    copyStatus.textContent = copyButton.dataset.success;
  } catch {
    codeField.focus();
    codeField.select();
    copyStatus.textContent = copyButton.dataset.failure;
  }
});

for (const cover of document.querySelectorAll('[data-youtube]')) {
  cover.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = cover.dataset.youtube;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.className = 'pi-demo-frame';
    frame.title = cover.dataset.playerTitle;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1';
    cover.replaceWith(frame);
    frame.focus();
  });
}
