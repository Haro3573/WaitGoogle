// The isolated-world half of Ad'I's WebMCP tool (see webmcp-tool.js). The page's world cannot reach the
// extension, so this hands it a private message port and answers its requests by asking the background, which
// decides what this tab may see.
(() => {
  if (self.__waitGoogleWebMCPBridge) return;
  self.__waitGoogleWebMCPBridge = true;
  const channel = new MessageChannel();
  channel.port1.onmessage = async ({ data }) => {
    let result;
    try {
      result = await chrome.runtime.sendMessage({ webmcpClickedAd: true });
    } catch {
      result = { error: 'Ad\'I is not available. Reload the page.' };
    }
    channel.port1.postMessage({ id: data?.id, result });
  };
  window.postMessage({ waitGoogleWebMCPPort: true }, '*', [channel.port2]);
})();
