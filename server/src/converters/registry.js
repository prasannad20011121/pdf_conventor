import compress from './compress.js';
import pdfToJpg from './pdfToJpg.js';

// Adding a server tool = create a module like compress.js and list it here.
const converters = new Map([compress, pdfToJpg].map((c) => [c.id, c]));

export function getConverter(id) {
  return converters.get(id);
}

export function listConverters() {
  return [...converters.values()].map((c) => ({
    id: c.id,
    name: c.name,
    available: c.available(),
  }));
}
