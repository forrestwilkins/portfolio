import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';

const CONTENT_PATH = 'content/content.yaml';

class ContentService {
  async getSection(key: string): Promise<unknown> {
    const source = await readFile(CONTENT_PATH, 'utf8');
    const content: unknown = parse(source);

    if (!content || typeof content !== 'object' || Array.isArray(content)) {
      throw new Error('Invalid content file');
    }

    return (content as Record<string, unknown>)[key];
  }
}

const contentService = new ContentService();
export default contentService;
