// Median filter.
//
// The filter is the heart of the reading view: it turns a photograph into
// flat, uniform patches, the way a coarse sensor would read it. The window
// slides one pixel at a time and the histogram follows it, so the cost of a
// pixel does not grow with the size of the window: the median is found by
// keeping the count of the values below it up to date, instead of walking
// through the whole histogram again for every pixel.
//
// The band the full window never reaches is smoothed with the same sliding
// trick, one row and one column at a time. The window of a border pixel is
// clamped to the pixels that actually exist, so every pixel gets a median
// with no invented neighbours, and the rank stays the upper median the
// interior uses.
//
// The picture can be an ImageData or any object with the same shape:
// { width, height, data }. The functions never touch the DOM.

// How many lines of the picture are smoothed between two yields. Small
// enough for the page to keep answering, big enough for the generator to
// stay out of the way.
const ROW_BLOCK = 3;

// Median of the clamped window of a single pixel. Only used when the window
// is bigger than the frame, where every pixel sees the whole picture.
function borderMedian(src, w, h, x, y, half, hist, channel = 0) {
  hist.fill(0);

  const y0 = y - half < 0 ? 0 : y - half;
  const y1 = y + half > h - 1 ? h - 1 : y + half;
  const x0 = x - half < 0 ? 0 : x - half;
  const x1 = x + half > w - 1 ? w - 1 : x + half;

  for (let yy = y0; yy <= y1; yy++) {
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx++) hist[src[(row + xx) * 4 + channel]]++;
  }

  const n = (y1 - y0 + 1) * (x1 - x0 + 1);
  const target = (n >> 1) + 1;
  let acc = 0;
  let m = 0;
  while (acc < target) acc += hist[m++];
  return m - 1;
}

// One channel of the picture, median smoothed.
//
// channel -1 is the gray path: the median is written to the three colour
// channels at once. A kernel with even k always uses a
// (2 * floor(k / 2) + 1) window.
//
// The work is a generator: it yields between blocks of lines, so a big
// picture can be smoothed without freezing the page.
function* medianChannelSteps(src, out, w, h, half, channel, hist) {
  const gray = channel < 0;
  const off = gray ? 0 : channel;

  // A window wider or taller than the frame: every pixel sees everything.
  if (2 * half >= w || 2 * half >= h) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const m = borderMedian(src, w, h, x, y, half, hist, off);
        const i = (y * w + x) * 4;
        if (gray) {
          out[i] = out[i + 1] = out[i + 2] = m;
          out[i + 3] = 255;
        } else {
          out[i + off] = m;
        }
      }
      yield;
    }
    return;
  }

  const win = 2 * half + 1;
  const n = win * win;
  const target = (n >> 1) + 1;

  // ---- the interior: the window fits completely ----
  for (let y = half; y < h - half; y++) {
    hist.fill(0);
    for (let yy = -half; yy <= half; yy++) {
      const row = (y + yy) * w;
      for (let xx = 0; xx <= 2 * half; xx++) hist[src[(row + xx) * 4 + off]]++;
    }

    // The count of the window values below the current median.
    let m = 0;
    let below = 0;
    while (below + hist[m] < target) {
      below += hist[m];
      m++;
    }

    for (let x = half; x < w - half; x++) {
      const i = (y * w + x) * 4;
      if (gray) {
        out[i] = out[i + 1] = out[i + 2] = m;
        out[i + 3] = 255;
      } else {
        out[i + off] = m;
      }

      const nx = x + 1;
      if (nx > w - half - 1) continue;

      const add = nx + half;
      const del = x - half;
      for (let yy = -half; yy <= half; yy++) {
        const row = (y + yy) * w;
        const a = src[(row + add) * 4 + off];
        const d = src[(row + del) * 4 + off];
        hist[a]++;
        hist[d]--;
        if (a < m) below++;
        if (d < m) below--;
      }

      while (below + hist[m] < target) {
        below += hist[m];
        m++;
      }
      while (m > 0 && below >= target) {
        m--;
        below -= hist[m];
      }
    }

    if ((y - half) % ROW_BLOCK === ROW_BLOCK - 1) yield;
  }

  // ---- the border: the window is clamped to the frame ----
  // The rows first: every pixel of the top and bottom band, the window
  // sliding sideways.
  for (let y = 0; y < half; y++) {
    medianBorderRow(src, out, w, h, y, half, gray, off, hist);
    yield;
  }
  for (let y = h - half; y < h; y++) {
    medianBorderRow(src, out, w, h, y, half, gray, off, hist);
    yield;
  }
  // Then the columns, for the pixels the rows did not reach.
  for (let x = 0; x < half; x++) {
    medianBorderCol(src, out, w, h, x, half, gray, off, hist);
    yield;
  }
  for (let x = w - half; x < w; x++) {
    medianBorderCol(src, out, w, h, x, half, gray, off, hist);
    yield;
  }
}

// One border row: the median of every pixel of the row, with the window
// clamped to the frame. The window grows and shrinks at the edges, so the
// rank it points at changes with it.
function medianBorderRow(src, out, w, h, y, half, gray, off, hist) {
  const y0 = y - half < 0 ? 0 : y - half;
  const y1 = y + half > h - 1 ? h - 1 : y + half;
  const ky = y1 - y0 + 1;

  hist.fill(0);
  let x0 = 0;
  let x1 = half > w - 1 ? w - 1 : half;
  for (let yy = y0; yy <= y1; yy++) {
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx++) hist[src[(row + xx) * 4 + off]]++;
  }

  let m = 0;
  let below = 0;

  for (let x = 0; x < w; x++) {
    const nx0 = x - half < 0 ? 0 : x - half;
    const nx1 = x + half > w - 1 ? w - 1 : x + half;

    while (x1 < nx1) {
      x1++;
      for (let yy = y0; yy <= y1; yy++) {
        const row = yy * w;
        const v = src[(row + x1) * 4 + off];
        hist[v]++;
        if (v < m) below++;
      }
    }
    while (x0 < nx0) {
      for (let yy = y0; yy <= y1; yy++) {
        const row = yy * w;
        const v = src[(row + x0) * 4 + off];
        hist[v]--;
        if (v < m) below--;
      }
      x0++;
    }

    const size = (x1 - x0 + 1) * ky;
    const target = (size >> 1) + 1;
    while (below + hist[m] < target) {
      below += hist[m];
      m++;
    }
    while (m > 0 && below >= target) {
      m--;
      below -= hist[m];
    }

    const i = (y * w + x) * 4;
    if (gray) {
      out[i] = out[i + 1] = out[i + 2] = m;
      out[i + 3] = 255;
    } else {
      out[i + off] = m;
    }
  }
}

// One border column, for the rows the border rows did not reach: the window
// is full in the vertical direction and slides down.
function medianBorderCol(src, out, w, h, x, half, gray, off, hist) {
  const x0 = x - half < 0 ? 0 : x - half;
  const x1 = x + half > w - 1 ? w - 1 : x + half;
  const kx = x1 - x0 + 1;
  const win = 2 * half + 1;
  const target = ((kx * win) >> 1) + 1;

  hist.fill(0);
  // The first window of the column: the rows around the first line of the
  // column, which is the top of the band the border rows did not reach.
  const firstY = half;
  const firstY0 = firstY - half < 0 ? 0 : firstY - half;
  const firstY1 = firstY + half > h - 1 ? h - 1 : firstY + half;
  for (let yy = firstY0; yy <= firstY1; yy++) {
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx++) hist[src[(row + xx) * 4 + off]]++;
  }

  let m = 0;
  let below = 0;
  while (below + hist[m] < target) {
    below += hist[m];
    m++;
  }

  for (let y = half; y <= h - half - 1; y++) {
    const i = (y * w + x) * 4;
    if (gray) {
      out[i] = out[i + 1] = out[i + 2] = m;
      out[i + 3] = 255;
    } else {
      out[i + off] = m;
    }

    const ny = y + 1;
    if (ny > h - half - 1) continue;

    const delRow = (y - half) * w;
    const addRow = (y + half + 1) * w;
    for (let xx = x0; xx <= x1; xx++) {
      const a = src[(addRow + xx) * 4 + off];
      const d = src[(delRow + xx) * 4 + off];
      hist[a]++;
      hist[d]--;
      if (a < m) below++;
      if (d < m) below--;
    }

    while (below + hist[m] < target) {
      below += hist[m];
      m++;
    }
    while (m > 0 && below >= target) {
      m--;
      below -= hist[m];
    }
  }
}

// The median of the picture, in blocks.
//
// The gray path writes the median of the first channel to the three colour
// channels. The colour path smooths the three channels on their own, which
// turns the photograph into flat, uniform patches of colour without
// quantizing anything.
//
// The picture is only written when the whole median is done, so a filter that
// is interrupted leaves the previous frame untouched.
export function* medianFilterSteps(image, k, colour) {
  const src = new Uint8ClampedArray(image.data);
  const out = new Uint8ClampedArray(image.data);
  const half = Math.floor(k / 2);
  const hist = new Uint32Array(256);

  if (half < 1) {
    if (!colour) {
      for (let i = 3; i < out.length; i += 4) out[i] = 255;
    }
    image.data.set(out);
    return;
  }

  if (colour) {
    for (let c = 0; c < 3; c++) {
      yield* medianChannelSteps(src, out, image.width, image.height, half, c, hist);
    }
  } else {
    yield* medianChannelSteps(src, out, image.width, image.height, half, -1, hist);
  }

  image.data.set(out);
}
