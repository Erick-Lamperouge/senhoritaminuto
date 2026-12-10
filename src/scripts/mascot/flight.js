/** A steady descent with smooth lateral swings, contained in the side lane. */
export function balloonTrajectory({ minX, maxX, launchTop, landingTop }) {
  const centerX = (minX + maxX) / 2;
  const amplitude = Math.max(0, (maxX - minX) / 2 - 4);
  return Array.from({ length: 49 }, (_, index) => {
    const offset = index / 48;
    return {
      offset,
      left: `${centerX + Math.sin(offset * Math.PI * 6) * amplitude}px`,
      top: `${launchTop + (landingTop - launchTop) * offset}px`,
    };
  });
}
