// One optional, pre-baked conifer, not a forest generator in the runtime.
// Never turn arbitrary URL values into asset paths.
const variants = ['off', 'spruce', 'pine'];

export function railChoice(pathname, search, device) {
  if (pathname !== '/' || !search || device.connection?.saveData ||
    ['slow-2g', '2g'].includes(device.connection?.effectiveType) ||
    (device.deviceMemory > 0 && device.deviceMemory <= 2) ||
    (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 2)) return null;
  const choice = new URLSearchParams(search).get('rail-tree');
  return variants.includes(choice) ? choice : null;
}

export function nextRailTree(search, current) {
  const params = new URLSearchParams(search);
  params.set('rail-tree', variants[(variants.indexOf(current) + 1) % variants.length]);
  return '?' + params.toString();
}

async function loadTree(choice, signal) {
  const [{ GLTFLoader }, response] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    fetch('/rail/rail-' + choice + '.glb', { signal }),
  ]);
  if (!response.ok) throw new Error('Trackside model unavailable');
  const bytes = await response.arrayBuffer();
  if (signal.aborted) return;
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  return gltf.scene;
}

// The embedded bark and foliage maps belong solely to this pilot.
function release(tree) {
  if (!tree) return;
  tree.removeFromParent();
  tree.traverse(part => {
    if (!part.isMesh) return;
    part.geometry.dispose();
    const map = part.material.map;
    map?.image?.close?.();
    map?.dispose();
    part.material.dispose();
  });
}

export function tracksidePilot(original, request, report, load = loadTree) {
  let selected, pending, current;
  function swap(tree, state) {
    release(current);
    current = tree;
    original.visible = !tree;
    if (tree) {
      tree.position.copy(original.position);
      tree.traverse(part => {
        if (part.isMesh) part.castShadow = part.receiveShadow = true;
      });
      original.parent.add(tree);
    }
    report(state);
    request();
  }
  return {
    select(choice) {
      if (selected === choice) return;
      selected = choice;
      pending?.abort();
      if (!choice || choice === 'off') return swap(null, 'off');
      pending = new AbortController();
      const { signal } = pending;
      report('loading');
      // Keep the existing silhouette until the replacement has decoded.
      load(choice, signal).then(tree => {
        if (signal.aborted) release(tree);
        else swap(tree, choice);
      }).catch(() => {
        if (!signal.aborted) swap(null, 'failed');
      });
    },
    dispose() {
      pending?.abort();
      release(current);
    },
  };
}
