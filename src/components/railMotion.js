// Motion depends on consent and a visible page, not a desktop GPU name.
// Safari can omit deviceMemory and renderer strings on fast integrated GPUs.
export function autoRide(overview, reducedMotion, connection) {
  return overview && !reducedMotion && !connection?.saveData;
}

// A browser can reject a multisampled context but still support WebGL 2.
// Keep the same canvas available for the interactive fallback on failure.
export function railContext(canvas, light = false) {
  const preferred = { alpha: false, antialias: !light, powerPreference: light ? 'low-power' : 'default' };
  for (const options of [preferred, { alpha: false, antialias: false }]) {
    try {
      const context = canvas.getContext('webgl2', options);
      if (context && !context.isContextLost?.()) return context;
    } catch {
      // Some privacy configurations throw rather than returning null.
    }
  }
  return null;
}

// Keep the viewport and DOM at native size. Lower only the moving 3D
// buffer under sustained frame pressure, then redraw the settled shot.
export function rideResolution(width, height, dpr, light) {
  const ceiling = Math.min(dpr || 1, light ? 1 : 1.5,
    Math.sqrt((light ? 1000000 : 8294400) / Math.max(1, width * height)));
  const floor = Math.min(ceiling, .75);
  let ratio = ceiling;
  let slow = 0;
  let moving = false;
  return (active, elapsed) => {
    if (!active) {
      slow = 0;
      ratio = ceiling;
    } else if (moving) {
      slow = elapsed > 47 ? slow + (elapsed > 100 ? 2 : 1) : Math.max(0, slow - 1);
      if (slow >= 8) {
        ratio = Math.max(floor, ratio * .8);
        slow = 0;
      }
    }
    moving = active;
    return ratio;
  };
}
