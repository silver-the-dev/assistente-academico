import DOMPurify from 'dompurify';
import { marked } from 'marked';

export function renderMarkdown(content: string) {
  return DOMPurify.sanitize(marked.parse(content, { breaks: true, gfm: true, async: false }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['img', 'form', 'input', 'button', 'style'],
    FORBID_ATTR: ['style'],
  });
}
