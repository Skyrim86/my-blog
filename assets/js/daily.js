(() => {
  const box = document.querySelector('.daily-line');
  const quotes = JSON.parse(box.dataset.lines);
  const copy = box.querySelector('[data-copy]');
  const original = copy.textContent;
  const source = box.querySelector('a');
  const line = box.querySelector('blockquote');
  let index, timer;
  function draw(i) {
    index = i % quotes.length;
    const q = quotes[index];
    line.textContent = q.line;
    source.textContent = q.source;
    source.href = q.url;
    copy.textContent = original;
  }
  function daily() {
    const now = new Date();
    draw(Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000));
    setTimeout(daily, new Date(now.getFullYear(), now.getMonth(), now.getDate()+1) - now + 50);
  }
  box.querySelector('[data-swap]').onclick = () => draw(index+1);
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(line.textContent + ' —— ' + source.textContent);
      copy.textContent = '已复制';
    } catch { copy.textContent = '请手动复制'; }
    clearTimeout(timer);
    timer = setTimeout(() => copy.textContent = original, 1800);
  };
  daily();
})();
