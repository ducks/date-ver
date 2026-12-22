for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.textContent;
  button.onclick = async () => {
    const source = document.getElementById(button.dataset.copy);
    source.select();
    try {
      await navigator.clipboard.writeText(source.value);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Selected — use Ctrl+C or ⌘C';
    }
    setTimeout(() => { button.textContent = label; }, 2400);
  };
}
