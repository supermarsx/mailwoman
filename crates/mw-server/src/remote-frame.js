(() => {
  'use strict';
  const fragment = new URLSearchParams(location.hash.slice(1));
  const token = fragment.get('token');
  const origin = fragment.get('origin');
  const expectedOrigin = __MW_PARENT_ORIGIN__;
  const addressHandler = __MW_ADDRESS_HANDLER_SOURCE__;
  const addressHash = __MW_ADDRESS_HANDLER_HASH__;
  // The URL retains its origin even though this document's sandbox security
  // origin is opaque. Never let a fragment opt into another parent origin.
  if (!token || !/^[a-zA-Z0-9_-]{16,128}$/.test(token) || origin !== (expectedOrigin || location.origin)) return;
  if (document.referrer && new URL(document.referrer).origin !== origin) return;
  let content = document.createElement('iframe');
  content.setAttribute('sandbox', '');
  content.setAttribute('referrerpolicy', 'no-referrer');
  content.setAttribute('title', 'Message content');
  content.style.cssText = 'border:0;width:100%;height:100%;display:block';
  document.body.append(content);
  let addressPort = null;
  let portNonce = null;
  let portRevision = 0;
  let pendingPlainFont = null;
  let selectAllEnabled = false;
  // A same-document refresh builds the next document hidden beside the shown one
  // and swaps when it has loaded, so the message never blanks.
  let incoming = null;
  let swapTimer = null;
  let lastScroll = null;
  // Signed image handles are the only non-data sources a patch may introduce.
  const handleBase = new URL('./', location.href);
  const prefixes = [handleBase.origin + handleBase.pathname + 'i/', handleBase.origin + handleBase.pathname + 'p/'];
  const PATCH_ATTRS = ['src', 'srcset', 'background', 'style', 'text'];
  let documentRevision = 0;
  let displayedRevision = 0;
  let imageRetryPolicy = { attempts: 0, delayMs: 5000 };
  function retryPolicy(value) {
    return value && Number.isSafeInteger(value.attempts) && value.attempts >= 0 && value.attempts <= 8 && Number.isSafeInteger(value.delayMs) && value.delayMs >= 500 && value.delayMs <= 60000
      ? { attempts: value.attempts, delayMs: value.delayMs } : null;
  }
  function displayed(revision) {
    if (revision === documentRevision && revision > displayedRevision) {
      displayedRevision = revision;
      parent.postMessage({ type: 'mw-reader-displayed', token, revision }, origin);
    }
  }
  function closePort() { if (addressPort) addressPort.close(); addressPort = null; portNonce = null; portRevision = 0; }
  function sendPlainFont() {
    if (!addressPort || !pendingPlainFont || portRevision !== documentRevision) return;
    const faces = pendingPlainFont;
    pendingPlainFont = null;
    addressPort.postMessage({ type: 'plain-font', nonce: portNonce, revision: portRevision, faces });
  }
  function commit(next) {
    if (incoming !== next) return;
    clearTimeout(swapTimer);
    next.style.cssText = content.style.cssText;
    content.remove();
    content = next; incoming = null;
    displayed(documentRevision);
  }
  addEventListener('pagehide', closePort, { once: true });
  // Preserve the already sanitized layout; remove executable nodes/attributes
  // independently before admitting our one fixed, hash-authorized handler.
  function addressDocument(html, compatible) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script').forEach(node => node.remove());
    for (const node of doc.querySelectorAll('*')) for (const attribute of Array.from(node.attributes))
      if (/^on/i.test(attribute.name)) node.removeAttribute(attribute.name);
    let policies = Array.from(doc.querySelectorAll('meta[http-equiv]')).filter(node => node.httpEquiv.toLowerCase() === 'content-security-policy');
    if (!policies.length) { const policy = doc.createElement('meta'); policy.httpEquiv = 'Content-Security-Policy'; policy.content = "default-src 'none'; style-src 'unsafe-inline'"; doc.head.prepend(policy); policies = [policy]; }
    for (const policy of policies) {
      const directives = policy.content.split(';').filter(part => !/^\s*script-src(?:-elem|-attr)?(?:\s|$)/i.test(part));
      policy.content = directives.join(';') + "; script-src 'sha256-" + addressHash + "'; script-src-attr 'none'";
    }
    if (compatible) { const policy = doc.createElement('meta'); policy.httpEquiv = 'Content-Security-Policy'; policy.content = 'img-src ' + location.origin + ' data: blob:'; doc.head.prepend(policy); }
    const handler = doc.createElement('script'); handler.textContent = addressHandler; doc.head.append(handler);
    return '<!doctype html>' + doc.documentElement.outerHTML;
  }
  // A detached workspace window is rendered by the app window that opened it,
  // so the message comes from that window (the opener of the window holding
  // this frame), not from the parent itself. Accept exactly those two windows,
  // and only from the app origin with this frame's random token: another
  // same-origin tab, a sibling frame or a cross-origin opener is refused.
  // `opener` is readable across origins; a closed or severed one is null.
  const trusted = source => {
    if (source === parent) return true;
    try { const opener = parent.opener; return opener !== null && source === opener; } catch { return false; }
  };
  addEventListener('message', event => {
    const fromIncoming = incoming !== null && event.source === incoming.contentWindow;
    if ((fromIncoming || (event.source === content.contentWindow && !addressPort)) && event.origin === 'null' && event.data?.type === 'mw-reader-address-ready' && documentRevision > 0) {
      if (fromIncoming) closePort();
      const channel = new MessageChannel();
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
      const current = fromIncoming ? incoming : content, revision = documentRevision;
      addressPort = channel.port1; portNonce = nonce; portRevision = revision;
      channel.port1.onmessage = received => {
        const value = received.data;
        if (value?.type === 'scroll' && content === current && documentRevision === revision && value.nonce === nonce && Number.isFinite(value.x) && Number.isFinite(value.y) && value.x >= 0 && value.y >= 0 && value.x < 1e7 && value.y < 1e7) {
          const { x, y, maxY } = value;
          if (maxY !== undefined && (!Number.isFinite(maxY) || maxY < 0 || maxY >= 1e7)) return;
          lastScroll = { x, y };
          parent.postMessage({ type: 'mw-reader-scroll', token, revision, y, ...(maxY === undefined ? {} : { maxY }) }, origin);
          return;
        }
        if (value?.type === 'patch-result' && value.nonce === nonce && value.revision === revision && documentRevision === revision && typeof value.ok === 'boolean' && Number.isSafeInteger(value.id)) {
          parent.postMessage({ type: 'mw-reader-patched', token, revision, id: value.id, ok: value.ok }, origin);
          return;
        }
        if ((content !== current && incoming !== current) || documentRevision !== revision || value?.nonce !== nonce || value.revision !== revision) return;
        if (value.type === 'image-progress') {
          const { loaded, failed, pending, total } = value;
          if ([loaded, failed, pending, total].every(count => Number.isSafeInteger(count) && count >= 0 && count <= 1000000) && loaded + failed + pending === total)
            parent.postMessage({ type: 'mw-reader-image-progress', token, revision, loaded, failed, pending, total }, origin);
          return;
        }
        if (content !== current) return;
        if (value.type === 'select-all-request' && selectAllEnabled) { parent.postMessage({ type: 'mw-reader-select-all-request', token, revision }, origin); return; }
        if (value.type === 'displayed') { displayed(revision); return; }
        if (value.type !== 'address-context' || typeof value.address !== 'string' || value.address.length > 254 || !Number.isFinite(value.x) || !Number.isFinite(value.y) || value.x < 0 || value.y < 0 || value.x > current.clientWidth || value.y > current.clientHeight) return;
        const bounds = current.getBoundingClientRect();
        parent.postMessage({ type: 'mw-reader-address-context', token, revision, address: value.address, ...(value.compose === true ? {compose:true} : {}), x: bounds.left + value.x, y: bounds.top + value.y }, origin);
      };
      channel.port1.start();
      current.contentWindow.postMessage({ type: 'mw-reader-address-init', nonce, revision, prefixes, imageRetryPolicy, selectAllEnabled, ...(fromIncoming && lastScroll ? { scroll: lastScroll } : {}) }, '*', [channel.port2]);
      sendPlainFont();
      return;
    }
    if (event.origin !== origin || !event.source || !trusted(event.source)) return;
    const data = event.data;
    // The app asks again once it listens on the window holding this frame.
    if (data && data.type === 'mw-reader-ping' && data.token === token) {
      parent.postMessage({ type: 'mw-reader-ready', token }, origin);
      return;
    }
    if (data && data.type === 'mw-reader-image-retry-policy' && data.token === token) {
      const policy = retryPolicy(data.policy);
      if (data.revision !== documentRevision || !policy) return;
      imageRetryPolicy = policy;
      if (addressPort) addressPort.postMessage({ type: 'retry-policy', nonce: portNonce, revision: documentRevision, policy });
      return;
    }
    if (data?.token === token && data.revision === documentRevision && (data.type === 'mw-reader-select-policy' || data.type === 'mw-reader-select-body')) {
      if (data.type === 'mw-reader-select-policy') selectAllEnabled = data.enabled === true;
      if (addressPort && !incoming) addressPort.postMessage({ type: data.type === 'mw-reader-select-policy' ? 'select-policy' : 'select-body', nonce: portNonce, revision: documentRevision, enabled: selectAllEnabled });
      return;
    }
    if (data?.type === 'mw-reader-plain-font' && data.token === token) {
      if (documentRevision <= 0 || data.revision !== documentRevision || !Array.isArray(data.faces) || data.faces.length > 12) return;
      pendingPlainFont = data.faces;
      sendPlainFont();
      return;
    }
    // Hot patch: image-bearing attributes only, on the document already shown.
    if (data && data.type === 'mw-reader-patch' && data.token === token) {
      const ops = data.ops;
      if (!addressPort || incoming || data.revision !== documentRevision || !Number.isSafeInteger(data.id) || !Array.isArray(ops) || ops.length > 4096 ||
          !ops.every(op => op && typeof op === 'object' && (op.s === 'b' || op.s === 'h') && Number.isSafeInteger(op.i) && op.i >= 0 && PATCH_ATTRS.includes(op.a) && (op.v === null || typeof op.v === 'string' && op.v.length <= 65536))) {
        parent.postMessage({ type: 'mw-reader-patched', token, revision: data.revision, id: data.id, ok: false }, origin);
        return;
      }
      addressPort.postMessage({ type: 'patch', nonce: portNonce, revision: documentRevision, id: data.id, ops: ops.map(op => ({ s: op.s, i: op.i, a: op.a, v: op.v })) });
      return;
    }
    if (!data || data.type !== 'mw-reader-frame' || data.token !== token ||
        typeof data.html !== 'string' || data.html.length > 8 * 1024 * 1024 || !Number.isSafeInteger(data.revision) || data.revision <= documentRevision) return;
    // Sender supplies a sanitized document. The nested sandbox independently
    // forbids scripts, same-origin access, forms and top navigation. Only an
    // authenticated, explicit per-message consent permits isolated popups.
    const next = content.cloneNode(false);
    next.setAttribute('sandbox', data.linksEnabled === true ? 'allow-scripts allow-popups allow-popups-to-escape-sandbox' : 'allow-scripts');
    const revision = data.revision;
    const swap = data.swap === true && addressPort !== null;
    if (incoming) { clearTimeout(swapTimer); incoming.remove(); incoming = null; }
    if (!swap) closePort();
    documentRevision = revision;
    pendingPlainFont = null;
    selectAllEnabled = data.selectAllEnabled === true;
    imageRetryPolicy = retryPolicy(data.imageRetryPolicy) || { attempts: 0, delayMs: 5000 };
    next.addEventListener('load', () => {
      if (incoming === next) commit(next);
      else if (content === next && Number.isSafeInteger(revision) && revision > 0)
        displayed(revision);
    }, { once: true });
    // Some engines do not inherit the outer document's image CSP into srcdoc.
    // Install the compatibility restriction before any message markup can load
    // resources. An additional message CSP can narrow this policy, never relax it.
    // The leading doctype preserves standards mode for full documents/fragments.
    const compatible = new URLSearchParams(location.search).get('coep') === 'require-corp';
    next.srcdoc = addressDocument(data.html, compatible);
    if (swap) {
      next.style.cssText = content.style.cssText + ';position:absolute;left:0;top:0;visibility:hidden';
      incoming = next;
      content.after(next);
      // Never leave the old document up if the new one cannot finish loading.
      swapTimer = setTimeout(() => commit(next), 2500);
    } else {
      content.replaceWith(next);
      content = next;
    }
  });
  parent.postMessage({ type: 'mw-reader-ready', token }, origin);
})();
