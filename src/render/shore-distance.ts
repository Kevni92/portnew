const maxDistance = 250;

// Signed square root of the shore distance in G; R retains vector coverage.
export function encodeShoreDistance(
  rgba: Uint8ClampedArray, width: number, height: number, dx: number, dy: number,
  distance: Float32Array = new Float32Array(width * height),
): void {
  const diagonal = Math.hypot(dx, dy);
  distance.fill(maxDistance);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const coverage = rgba[index * 4]!;
      const land = coverage >= 128;
      if (coverage > 0 && coverage < 255) {
        distance[index] = Math.abs(coverage / 255 - 0.5) * Math.min(dx, dy);
      }
      if (x + 1 < width && land !== (rgba[(index + 1) * 4]! >= 128)) {
        distance[index] = Math.min(distance[index]!, dx * 0.5);
        distance[index + 1] = Math.min(distance[index + 1]!, dx * 0.5);
      }
      if (y + 1 < height && land !== (rgba[(index + width) * 4]! >= 128)) {
        distance[index] = Math.min(distance[index]!, dy * 0.5);
        distance[index + width] = Math.min(distance[index + width]!, dy * 0.5);
      }
    }
  }

  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const index = row + x;
      let nearest = distance[index]!;
      if (x > 0) nearest = Math.min(nearest, distance[index - 1]! + dx);
      if (y > 0) {
        nearest = Math.min(nearest, distance[index - width]! + dy);
        if (x > 0) nearest = Math.min(nearest, distance[index - width - 1]! + diagonal);
        if (x + 1 < width) nearest = Math.min(nearest, distance[index - width + 1]! + diagonal);
      }
      distance[index] = nearest;
    }
  }
  for (let y = height - 1; y >= 0; y -= 1) {
    const row = y * width;
    for (let x = width - 1; x >= 0; x -= 1) {
      const index = row + x;
      let nearest = distance[index]!;
      if (x + 1 < width) nearest = Math.min(nearest, distance[index + 1]! + dx);
      if (y + 1 < height) {
        nearest = Math.min(nearest, distance[index + width]! + dy);
        if (x > 0) nearest = Math.min(nearest, distance[index + width - 1]! + diagonal);
        if (x + 1 < width) nearest = Math.min(nearest, distance[index + width + 1]! + diagonal);
      }
      distance[index] = nearest;
      const magnitude = nearest < maxDistance ? Math.sqrt(nearest / maxDistance) * 127 : 127;
      rgba[index * 4 + 1] = 128 + (rgba[index * 4]! >= 128 ? magnitude : -magnitude);
    }
  }
}
