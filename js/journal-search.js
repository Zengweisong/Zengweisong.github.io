(() => {
  const dialog = document.querySelector('#journal-search');
  const open = document.querySelector('#open-search');
  const input = dialog.querySelector('input');
  const message = dialog.querySelector('[role=status]');
  const results = dialog.querySelector('.journal-results');
  let index;

  async function loadIndex() {
    const response = await fetch(dialog.dataset.index);
    if (!response.ok) throw new Error('Search index unavailable');
    const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Invalid search index');
    const template = document.createElement('template');
    return Array.from(doc.querySelectorAll('entry'), entry => {
      const title = entry.querySelector('title').textContent;
      const url = new URL(entry.querySelector('url').textContent, location.origin);
      template.innerHTML = entry.querySelector('content')?.textContent || '';
      return { title, url, text: (title + ' ' + template.content.textContent).toLowerCase() };
    }).filter(item => item.url.origin === location.origin);
  }

  async function search() {
    results.replaceChildren();
    const query = input.value.trim().toLowerCase();
    if (!query) {
      message.textContent = '';
      return;
    }
    message.textContent = '正在搜索…';
    try {
      index ??= loadIndex();
      const entries = await index;
      if (input.value.trim().toLowerCase() !== query) return;
      const words = query.split(/\s+/);
      const matches = entries.filter(item => words.every(word => item.text.includes(word)));
      matches.sort((a, b) => Number(b.title.toLowerCase().includes(query)) - Number(a.title.toLowerCase().includes(query)));
      message.textContent = matches.length ? '找到 ' + matches.length + ' 条结果' : '没有匹配的内容，试试其他关键词。';
      results.replaceChildren(...matches.map(item => {
        const link = document.createElement('a');
        link.href = item.url.href;
        link.textContent = item.title;
        return link;
      }));
    } catch {
      index = null;
      message.textContent = '搜索暂时不可用，请稍后重新输入关键词。';
    }
  }

  open.hidden = false;
  open.addEventListener('click', () => dialog.showModal());
  input.addEventListener('input', search);
  dialog.addEventListener('click', event => {
    if (event.target.closest('a')) dialog.close();
  });
})();
