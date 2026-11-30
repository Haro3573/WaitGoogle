// Ad'I as a WebMCP tool (runs in the page's own world, opt-in). WebMCP lets a page offer tools to the browser's
// AI agent, such as Gemini in Chrome once it supports WebMCP (announced as coming; Chrome 149 origin trial). This
// registers one read-only tool, adi_clicked_ad, that returns the Google ad the user clicked as Ad'I read
// it on the device. The data comes from Ad'I's background through webmcp-bridge.js, and the background answers
// only in the tab the ad was clicked in or the tab it opened.
// The API is experimental and its name has moved (navigator.modelContext, then document.modelContext); both are
// tried, with registerTool or the older provideContext.
(() => {
  if (self.__waitGoogleWebMCP) return;
  let port;
  let next = 0;
  const pending = new Map();
  addEventListener('message', event => {
    if (port || event.source !== window || !event.data?.waitGoogleWebMCPPort || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = ({ data }) => {
      const resolve = pending.get(data?.id);
      if (resolve) { pending.delete(data.id); resolve(data.result || {}); }
    };
  });
  const ask = () => new Promise(resolve => {
    if (!port) return resolve({ error: 'Ad\'I is not ready on this page yet.' });
    const id = ++next;
    pending.set(id, resolve);
    port.postMessage({ id });
    setTimeout(() => { if (pending.delete(id)) resolve({ error: 'Ad\'I did not answer.' }); }, 5000);
  });
  const tool = {
    name: 'adi_clicked_ad',
    description: 'Returns the Google ad the user clicked to reach this tab, as Ad\'I read it on their device: the ad\'s exact text lines with their roles (headline, offer or terms, call to action…), what the ad picture shows (described on the device by Gemini Nano, may contain mistakes), and the advertiser site. Use it to answer questions about that ad, such as what it offered or promised. Work only from what it returns; if it says no ad was clicked here, say so.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    async execute() {
      const result = await ask();
      return { content: [{ type: 'text', text: result.error || result.text || 'No answer from Ad\'I.' }] };
    }
  };
  function register() {
    const api = document.modelContext || navigator.modelContext;
    if (!api || self.__waitGoogleWebMCP) return Boolean(self.__waitGoogleWebMCP);
    try {
      if (typeof api.registerTool === 'function') api.registerTool(tool);
      else if (typeof api.provideContext === 'function') api.provideContext({ tools: [tool] });
      else return false;
      self.__waitGoogleWebMCP = true;
      return true;
    } catch (error) {
      console.warn('Ad\'I could not register its WebMCP tool:', error);
      return false;
    }
  }
  if (!register()) addEventListener('DOMContentLoaded', register, { once: true });
})();
