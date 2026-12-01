/**
 * Lightweight deterministic DOM morpher (inspired by huggingface/moe-gallery).
 * Patches attributes and text nodes in place so 60fps SVG re-renders have zero flicker
 * and preserve focus/accessibility state.
 */
export function morph(target: Node, source: Node, isRoot = false): void {
  if (!isRoot && target instanceof Element && source instanceof Element) {
    for (const attr of Array.from(target.attributes)) {
      if (!source.hasAttribute(attr.name)) {
        target.removeAttribute(attr.name);
      }
    }
    for (const attr of Array.from(source.attributes)) {
      if (target.getAttribute(attr.name) !== attr.value) {
        target.setAttribute(attr.name, attr.value);
      }
    }
  }

  const srcChildren = source.childNodes;
  for (let i = 0; i < srcChildren.length; i++) {
    const dstChild = target.childNodes[i];
    const srcChild = srcChildren[i];
    if (!dstChild) {
      target.appendChild(srcChild.cloneNode(true));
    } else if (
      dstChild.nodeName === srcChild.nodeName &&
      dstChild.nodeType === srcChild.nodeType &&
      (!(dstChild instanceof Element) ||
        !(srcChild instanceof Element) ||
        dstChild.namespaceURI === srcChild.namespaceURI)
    ) {
      if (srcChild.nodeType === Node.TEXT_NODE) {
        if (dstChild.nodeValue !== srcChild.nodeValue) {
          dstChild.nodeValue = srcChild.nodeValue;
        }
      } else {
        morph(dstChild, srcChild, false);
      }
    } else {
      target.replaceChild(srcChild.cloneNode(true), dstChild);
    }
  }

  while (target.childNodes.length > srcChildren.length) {
    target.lastChild?.remove();
  }
}
