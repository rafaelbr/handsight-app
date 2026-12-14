// Colour names for the probe readout.
//
// The lookup is a nearest-neighbour search over the colour table used by the
// ESP32 firmware (cor.h): the squared RGB distance is computed for every entry
// and the closest one wins. This avoids the trap of naming colours from HSL,
// where a nearly white pixel can report saturation 1.0 and be called "Orange"
// because the hue is derived from a 19-unit difference between channels.
//
// Nine entries are appended to the firmware table. An audit of the RGB cube
// showed that every dark family collapsed into the gray entries: shadowed
// foliage, wood and cloth all read Black or Gray, because the original table has
// no very dark representative of each hue. The eight dark entries give the
// colour families their own anchors in the shadows, and the golden entry stops
// bright gold from reading Brown. They are marked with their own full names
// below.
//
// Every entry carries two names. `full` keeps the original CSS-style name (or a
// descriptive one for the appended entries), for a future detailed readout.
// `basic` folds it into the small spoken vocabulary, with the same rules as the
// firmware: the gray family is split by perceptual luminance, and every "Light"
// tone is called White.

// The last nine entries of each table are appended to the firmware data:
// DeepGreen, DeepOlive, DeepBlue, DeepRed, DeepBrown, DeepPurple, DeepPink,
// DeepTeal and Golden.
const RED = [
  0, 28, 54, 79, 105, 128, 169, 192, 211, 220, 106, 131, 105, 72, 25, 0, 0, 0,
  0, 100, 65, 30, 0, 135, 135, 173, 70, 176, 112, 119, 0, 0, 64, 72, 32, 0, 0,
  127, 102, 95, 47, 0, 0, 152, 144, 143, 60, 46, 0, 0, 34, 50, 0, 124, 127,
  173, 154, 107, 85, 128, 189, 218, 184, 139, 160, 188, 205, 210, 244, 255,
  245, 222, 210, 123, 147, 138, 75, 148, 153, 186, 128, 139, 255, 238, 218,
  221, 199, 255, 255, 219, 255, 255, 240, 205, 220, 128, 139, 178, 165, 250,
  233, 255, 255, 255, 255, 255, 255, 255, 255, 255, 240, 240, 248, 255, 255,
  255, 245, 245, 253, 255, 250, 255, 250, 255, 255, 255, 255, 250, 255, 255,
  255, 238, 255, 255, 230, 216, 240, 224, 176, 175, 240, 245, 255,
  42, 65, 50, 80, 80, 60, 75, 45, 250,
];

const GREEN = [
  0, 28, 54, 79, 105, 128, 169, 192, 211, 220, 90, 111, 89, 61, 25, 0, 0, 0, 0,
  149, 105, 144, 191, 206, 206, 216, 130, 196, 128, 136, 255, 206, 224, 209,
  178, 139, 128, 255, 205, 158, 79, 250, 255, 251, 238, 188, 179, 139, 100,
  128, 139, 205, 255, 252, 255, 255, 205, 142, 107, 128, 83, 165, 134, 69, 82,
  143, 133, 105, 164, 222, 222, 184, 180, 104, 112, 43, 0, 0, 50, 85, 0, 0, 0,
  130, 112, 160, 21, 20, 105, 112, 182, 192, 128, 92, 20, 0, 0, 34, 42, 128,
  150, 160, 127, 99, 0, 69, 140, 165, 215, 255, 230, 248, 248, 250, 245, 250,
  245, 245, 245, 255, 240, 248, 235, 235, 228, 255, 250, 250, 239, 218, 228,
  232, 228, 240, 230, 191, 255, 255, 224, 238, 255, 255, 255,
  60, 70, 55, 35, 52, 35, 25, 75, 210,
];

const BLUE = [
  0, 28, 54, 79, 105, 128, 169, 192, 211, 220, 205, 255, 205, 139, 112, 128,
  139, 205, 255, 237, 225, 255, 255, 250, 235, 230, 180, 222, 144, 153, 255,
  209, 208, 204, 170, 139, 128, 212, 170, 160, 79, 154, 127, 152, 144, 143,
  113, 87, 0, 0, 34, 50, 0, 0, 0, 47, 50, 35, 47, 0, 107, 32, 11, 19, 45, 143,
  63, 30, 96, 173, 179, 135, 140, 238, 219, 226, 130, 211, 204, 211, 128, 139,
  255, 238, 214, 221, 133, 147, 180, 147, 193, 203, 128, 92, 60, 0, 0, 34, 42,
  114, 122, 122, 80, 71, 0, 0, 0, 0, 0, 0, 140, 255, 255, 250, 238, 240, 245,
  220, 230, 240, 230, 220, 215, 205, 196, 224, 205, 210, 213, 185, 181, 170,
  225, 245, 250, 216, 255, 255, 230, 238, 240, 250, 255,
  32, 20, 85, 40, 25, 85, 70, 80, 60,
];

const FULL = [
  "Black", "Grey11", "Grey21", "Grey31", "DimGray", "Gray", "DarkGray",
  "Silver", "LightGrey", "Gainsboro", "SlateBlue", "SlateBlue1", "SlateBlue3",
  "DarkSlateBlue", "MidnightBlue", "Navy", "DarkBlue", "MediumBlue", "Blue",
  "CornflowerBlue", "RoyalBlue", "DodgerBlue", "DeepSkyBlue", "LightSkyBlue",
  "SkyBlue", "LightBlue", "SteelBlue", "LightSteelBlue", "SlateGray",
  "LightSlateGray", "Cyan", "DarkTurquoise", "Turquoise", "MediumTurquoise",
  "LightSeaGreen", "DarkCyan", "Teal", "Aquamarine", "MediumAquamarine",
  "CadetBlue", "DarkSlateGray", "MediumSpringGreen", "SpringGreen", "PaleGreen",
  "LightGreen", "DarkSeaGreen", "MediumSeaGreen", "SeaGreen", "DarkGreen",
  "Green", "ForestGreen", "LimeGreen", "Lime", "LawnGreen", "Chartreuse",
  "GreenYellow", "YellowGreen", "OliveDrab", "DarkOliveGreen", "Olive",
  "DarkKhaki", "Goldenrod", "DarkGoldenrod", "SaddleBrown", "Sienna",
  "RosyBrown", "Peru", "Chocolate", "SandyBrown", "NavajoWhite", "Wheat",
  "BurlyWood", "Tan", "MediumSlateBlue", "MediumPurple", "BlueViolet", "Indigo",
  "DarkViolet", "DarkOrchid", "MediumOrchid", "Purple", "DarkMagenta",
  "Magenta", "Violet", "Orchid", "Plum", "MediumVioletRed", "DeepPink",
  "HotPink", "PaleVioletRed", "LightPink", "Pink", "LightCoral", "IndianRed",
  "Crimson", "Maroon", "DarkRed", "FireBrick", "Brown", "Salmon", "DarkSalmon",
  "LightSalmon", "Coral", "Tomato", "Red", "OrangeRed", "DarkOrange", "Orange",
  "Gold", "Yellow", "Khaki", "AliceBlue", "GhostWhite", "Snow", "Seashell",
  "FloralWhite", "WhiteSmoke", "Beige", "OldLace", "Ivory", "Linen",
  "Cornsilk", "AntiqueWhite", "BlanchedAlmond", "Bisque", "LightYellow",
  "LemonChiffon", "LightGoldenrodYellow", "PapayaWhip", "PeachPuff",
  "Moccasin", "PaleGoldenrod", "MistyRose", "LavenderBlush", "Lavender",
  "Thistle", "Azure", "LightCyan", "PowderBlue", "PaleTurquoise", "Honeydew",
  "MintCream", "White",
  "DeepGreen", "DeepOlive", "DeepBlue", "DeepRed", "DeepBrown",
  "DeepPurple", "DeepPink", "DeepTeal", "Golden",
];

const BASIC = [
  "Black","Gray","Gray","Gray","Gray","Gray","Gray","Gray","Gray","Gray",
  "Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue",
  "Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue","Blue",
  "Cyan","Cyan","Cyan","Cyan","Cyan","Cyan","Cyan","Cyan","Cyan","Cyan",
  "Green","Green","Green","Green","Green","Green","Green","Green","Green",
  "Green","Green","Green","Green","Green","Green","Green","Green","Green",
  "Green","Green","Brown","Brown","Brown","Brown","Brown","Brown","Brown",
  "Brown","Brown","Brown","Brown","Brown","Brown","Purple","Purple","Purple",
  "Purple","Purple","Purple","Purple","Purple","Purple","Purple","Purple",
  "Purple","Purple","Pink","Pink","Pink","Pink","Pink","Pink","Pink","Pink",
  "Pink","Red","Red","Red","Red","Red","Red","Red","Red","Red","Red",
  "Orange","Orange","Orange","Yellow","Yellow","Yellow","Light","Light",
  "Light","Light","Light","Light","Light","Light","Light","Light","Light",
  "Light","Light","Light","Light","Light","Light","Light","Light","Light",
  "Light","Light","Light","Light","Light","Light","Light","Light","Light",
  "Light","Light","White",
  "Green","Green","Blue","Red","Brown","Purple","Pink","Cyan","Yellow"
];

// Returns the palette entry closest to the given colour, with both names and
// the squared distance. Squared distance is enough to rank the entries and
// avoids a square root per candidate.
export function nearestColour(r, g, b) {
  let index = 0;
  let distance = Infinity;

  for (let i = 0; i < RED.length; i++) {
    const dr = r - RED[i];
    const dg = g - GREEN[i];
    const db = b - BLUE[i];
    const d = dr * dr + dg * dg + db * db;
    if (d < distance) {
      distance = d;
      index = i;
    }
  }

  return { index, full: FULL[index], basic: BASIC[index], distance };
}

// The name spoken for a colour: the nearest entry folded into the basic
// vocabulary. A pixel with almost no chroma is named by brightness alone,
// before the palette is consulted, so warm or cool grays are not dragged into a
// colour family by the nearest dark entry. The "Light" family is simply White.
export function basicColourName(r, g, b) {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  if (chroma < 12) return neutralName(r, g, b);

  const { basic } = nearestColour(r, g, b);
  if (basic === "Gray") return neutralName(r, g, b);
  if (basic === "Light") return "White";
  return basic;
}

// Black, Gray or White by perceptual luminance, the same split the firmware
// uses for the gray family.
function neutralName(r, g, b) {
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  if (luminance < 60) return "Black";
  if (luminance > 200) return "White";
  return "Gray";
}
