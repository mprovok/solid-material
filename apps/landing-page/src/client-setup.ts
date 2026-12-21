// Let the server-rendered document paint before hydration starts.
// oxlint-disable-next-line promise/avoid-new -- rAF is callback-only; double-rAF defers hydration past the first paint
await new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(resolve));
});
