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
