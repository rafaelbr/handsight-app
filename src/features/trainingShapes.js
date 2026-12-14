// The training pictures: geometric shapes, filled, on a flat background.
//
// Every shape lives in the coordinates of the picture (0 to 1) and carries the
// gray it is painted with. The difficulty is two things at once: how many
// shapes there are, and how close their grays are to each other - the closer
// they are, the harder the tones are to tell apart.
//
// The quantization levels come with the difficulty: fewer levels means fewer
// tones to tell apart, and an easier picture.
//
// The grays are chosen so that every shape lands on a DIFFERENT level of the
// quantization that goes with it - otherwise two shapes of the exercise would
// have the same tone and the exercise would have no answer. The background
// always lands on the darkest one, so it never takes a tone away from a shape.
//
// The pictures are square, so a circle is a circle and a square is a square:
// the geometry below can be trusted without an aspect correction.

/** The shape kinds, in the order the class ids take. */
export const FORMAS = ["circulo", "quadrado", "triangulo", "losango", "barra"];

/** The class name each shape gets in the mask. */
export const CLASSE = {
  fundo: "background",
  circulo: "circle",
  quadrado: "square",
  triangulo: "triangle",
  losango: "diamond",
  // "rectangle", and not "bar": the ADE20K label set already has a "bar" (the
  // counter of a pub), and the two names would fight over the same entry of
  // the translation - the real photo's bar would be announced as a rectangle.
  barra: "rectangle",
};

/**
 * One colour per class in the mask. The colours are the mask own: they say
 * which class is which, they are not the gray of the picture.
 *
 * SIMPLE colours, so that what the stage shows and what the legend says are
 * the same word: red, blue, green, yellow, purple. One colour per CLASS, not
 * per shape: five kinds of shape, five colours, and the legend and the spoken
 * name of a shape are the colour of its kind whatever the picture is.
 *
 * And they have to survive the DARKENING of the level. The stage paints a
 * shape in the colour of its class, at the brightness of the tone it carries,
 * and the darker the shape the further the colour is from the one the legend
 * shows. Each colour here was picked the hard way: it has to name the same
 * word for the colour itself AND for the same colour darkened to any of the
 * seven brightness levels the exercise uses - with a margin of four units per
 * channel on top, because the canvas rounds and a shape can be read a pixel
 * off its own edge.
 *
 * Red, blue, green and purple name the same word on all seven levels with that
 * margin. YELLOW does not: a yellow darkened past a third of the range is
 * simply olive, and the table the naming uses has no dark yellow to fall back
 * on - it names Brown, then Green, then Black. Yellow is here because it is
 * one of the five the palette promises; it is the honest limit of it.
 *
 * No colour here is black: black is the background, and a black shape would be
 * a shape nobody can see or find.
 *
 * The keys are the CLASS names (the ones of CLASSE), not the shape kinds.
 */
export const CORES = {
  background: [64, 64, 64],
  circle: [255, 25, 25],
  square: [90, 120, 255],
  triangle: [10, 255, 10],
  diamond: [255, 220, 0],
  rectangle: [170, 50, 255],
};

/**
 * The three levels of the training.
 *
 * `niveis` is the number of quantization levels the level brings: three for
 * the beginner, five in the middle, eight for the advanced. The grays are
 * chosen so that every shape lands on a different level of the quantization
 * that goes with it - otherwise the exercise would have no answer.
 */
export const NIVEIS = [
  {
    id: "beginner",
    nome: "Beginner",
    niveis: 3,
    fundo: 20,
    imagens: [
      {
        nome: "circle",
        formas: [{ tipo: "circulo", cx: 0.5, cy: 0.5, r: 0.3, cinza: 240 }],
      },
      {
        nome: "square",
        formas: [{ tipo: "quadrado", cx: 0.5, cy: 0.5, lado: 0.46, cinza: 240 }],
      },
      {
        nome: "triangle",
        formas: [{ tipo: "triangulo", cx: 0.5, cy: 0.56, lado: 0.62, cinza: 240 }],
      },
      {
        nome: "diamond",
        formas: [{ tipo: "losango", cx: 0.5, cy: 0.5, diagonal: 0.5, cinza: 240 }],
      },
      {
        nome: "bar",
        formas: [{ tipo: "barra", cx: 0.5, cy: 0.5, largura: 0.66, altura: 0.2, cinza: 240 }],
      },
      {
        nome: "circle and square",
        formas: [
          { tipo: "circulo", cx: 0.34, cy: 0.42, r: 0.22, cinza: 240 },
          { tipo: "quadrado", cx: 0.66, cy: 0.62, lado: 0.3, cinza: 130 },
        ],
      },
    ],
  },
  {
    id: "intermediate",
    nome: "Intermediate",
    niveis: 5,
    fundo: 20,
    imagens: [
      {
        nome: "circle, square and triangle",
        formas: [
          { tipo: "circulo", cx: 0.32, cy: 0.36, r: 0.22, cinza: 250 },
          { tipo: "quadrado", cx: 0.66, cy: 0.3, lado: 0.26, cinza: 145 },
          { tipo: "triangulo", cx: 0.5, cy: 0.72, lado: 0.42, cinza: 80 },
        ],
      },
      {
        nome: "two triangles and a bar",
        formas: [
          { tipo: "triangulo", cx: 0.32, cy: 0.46, lado: 0.44, cinza: 250 },
          { tipo: "triangulo", cx: 0.68, cy: 0.46, lado: 0.44, angulo: 180, cinza: 145 },
          { tipo: "barra", cx: 0.5, cy: 0.8, largura: 0.54, altura: 0.12, cinza: 80 },
        ],
      },
      {
        nome: "circle, bar, triangle and square",
        formas: [
          { tipo: "circulo", cx: 0.28, cy: 0.32, r: 0.18, cinza: 250 },
          { tipo: "barra", cx: 0.6, cy: 0.28, largura: 0.44, altura: 0.13, angulo: -18, cinza: 210 },
          { tipo: "triangulo", cx: 0.66, cy: 0.66, lado: 0.38, angulo: 180, cinza: 145 },
          { tipo: "quadrado", cx: 0.32, cy: 0.7, lado: 0.26, cinza: 80 },
        ],
      },
      {
        nome: "square, diamond, bar and circle",
        formas: [
          { tipo: "quadrado", cx: 0.3, cy: 0.32, lado: 0.28, cinza: 250 },
          { tipo: "losango", cx: 0.62, cy: 0.3, diagonal: 0.34, cinza: 210 },
          { tipo: "barra", cx: 0.5, cy: 0.56, largura: 0.56, altura: 0.12, cinza: 145 },
          { tipo: "circulo", cx: 0.5, cy: 0.8, r: 0.16, cinza: 80 },
        ],
      },
      {
        nome: "bar, circle, square and triangle",
        formas: [
          { tipo: "barra", cx: 0.5, cy: 0.22, largura: 0.6, altura: 0.14, angulo: 12, cinza: 250 },
          { tipo: "circulo", cx: 0.26, cy: 0.58, r: 0.18, cinza: 210 },
          { tipo: "quadrado", cx: 0.7, cy: 0.52, lado: 0.26, cinza: 145 },
          { tipo: "triangulo", cx: 0.48, cy: 0.78, lado: 0.34, angulo: 180, cinza: 80 },
        ],
      },
      {
        nome: "diamond, triangle, circle and bar",
        formas: [
          { tipo: "losango", cx: 0.28, cy: 0.3, diagonal: 0.32, cinza: 250 },
          { tipo: "triangulo", cx: 0.68, cy: 0.28, lado: 0.38, cinza: 210 },
          { tipo: "circulo", cx: 0.3, cy: 0.68, r: 0.17, cinza: 145 },
          { tipo: "barra", cx: 0.64, cy: 0.7, largura: 0.46, altura: 0.13, angulo: -10, cinza: 80 },
        ],
      },
    ],
  },
  {
    id: "advanced",
    nome: "Advanced",
    niveis: 8,
    fundo: 10,
    imagens: [
      {
        nome: "tree",
        formas: [
          { tipo: "barra", cx: 0.5, cy: 0.74, largura: 0.1, altura: 0.34, cinza: 110 },
          { tipo: "triangulo", cx: 0.5, cy: 0.44, lado: 0.52, cinza: 250 },
          { tipo: "triangulo", cx: 0.5, cy: 0.32, lado: 0.42, cinza: 215 },
          { tipo: "triangulo", cx: 0.5, cy: 0.2, lado: 0.3, cinza: 180 },
          { tipo: "triangulo", cx: 0.5, cy: 0.1, lado: 0.18, cinza: 145 },
        ],
      },
      {
        nome: "cloud",
        formas: [
          { tipo: "circulo", cx: 0.3, cy: 0.42, r: 0.16, cinza: 215 },
          { tipo: "circulo", cx: 0.45, cy: 0.32, r: 0.2, cinza: 250 },
          { tipo: "circulo", cx: 0.64, cy: 0.4, r: 0.15, cinza: 180 },
          { tipo: "circulo", cx: 0.55, cy: 0.5, r: 0.17, cinza: 145 },
          { tipo: "circulo", cx: 0.38, cy: 0.52, r: 0.14, cinza: 110 },
          { tipo: "barra", cx: 0.48, cy: 0.62, largura: 0.48, altura: 0.11, cinza: 75 },
        ],
      },
      {
        nome: "house",
        formas: [
          { tipo: "quadrado", cx: 0.5, cy: 0.62, lado: 0.4, cinza: 145 },
          { tipo: "triangulo", cx: 0.5, cy: 0.36, lado: 0.5, cinza: 250 },
          { tipo: "quadrado", cx: 0.4, cy: 0.66, lado: 0.1, cinza: 75 },
          { tipo: "quadrado", cx: 0.6, cy: 0.58, lado: 0.1, cinza: 215 },
          { tipo: "barra", cx: 0.72, cy: 0.28, largura: 0.07, altura: 0.2, cinza: 40 },
        ],
      },
      {
        nome: "boat",
        formas: [
          { tipo: "triangulo", cx: 0.36, cy: 0.4, lado: 0.44, cinza: 250 },
          { tipo: "barra", cx: 0.46, cy: 0.66, largura: 0.52, altura: 0.1, angulo: 8, cinza: 110 },
          { tipo: "circulo", cx: 0.78, cy: 0.26, r: 0.12, cinza: 215 },
          { tipo: "barra", cx: 0.32, cy: 0.3, largura: 0.3, altura: 0.09, angulo: -25, cinza: 180 },
          { tipo: "circulo", cx: 0.24, cy: 0.24, r: 0.09, cinza: 145 },
        ],
      },
      {
        nome: "flower",
        formas: [
          { tipo: "barra", cx: 0.5, cy: 0.74, largura: 0.07, altura: 0.34, cinza: 75 },
          { tipo: "circulo", cx: 0.5, cy: 0.32, r: 0.1, cinza: 250 },
          { tipo: "circulo", cx: 0.5, cy: 0.17, r: 0.09, cinza: 215 },
          { tipo: "circulo", cx: 0.64, cy: 0.25, r: 0.09, cinza: 180 },
          { tipo: "circulo", cx: 0.57, cy: 0.44, r: 0.09, cinza: 145 },
          { tipo: "circulo", cx: 0.41, cy: 0.42, r: 0.09, cinza: 110 },
          { tipo: "losango", cx: 0.66, cy: 0.6, diagonal: 0.16, cinza: 40 },
        ],
      },
      {
        nome: "person",
        formas: [
          { tipo: "circulo", cx: 0.5, cy: 0.2, r: 0.11, cinza: 250 },
          { tipo: "barra", cx: 0.5, cy: 0.48, largura: 0.16, altura: 0.34, cinza: 180 },
          { tipo: "barra", cx: 0.34, cy: 0.46, largura: 0.3, altura: 0.07, angulo: 20, cinza: 215 },
          { tipo: "barra", cx: 0.66, cy: 0.46, largura: 0.3, altura: 0.07, angulo: -20, cinza: 145 },
          { tipo: "barra", cx: 0.42, cy: 0.76, largura: 0.07, altura: 0.3, cinza: 110 },
          { tipo: "barra", cx: 0.58, cy: 0.76, largura: 0.07, altura: 0.3, cinza: 75 },
        ],
      },
    ],
  },
];

// ---- One brush for the picture and for the mask ----
//
// The picture and the mask are painted by the same routine, one after the
// other, and that is what keeps them in agreement: the same shape, in the same
// place, at the same size. It is also what keeps the mode quick - a canvas
// paints seven shapes in a millisecond, where testing every pixel of a
// 640 x 640 picture against every shape is millions of tests and a freeze long
// enough for the page to look broken.

// A cor de uma forma: a cor da classe, na luminancia que o exercicio pede.
//
// O ponto delicado: a quantizacao corre DEPOIS do desenho e escala os tres
// canais para levar a luminancia ao nivel mais proximo. Se a cor desenhada
// tiver uma luminancia que nao assenta num nivel, o filtro muda-a - e uma
// forma rosa pode acabar cinzenta. Por isso a cor e desenhada JA na
// luminancia do nivel: o filtro ve um valor que e o do nivel e nao mexe.
//
// Acima do claro maximo da matiz a cor mantem-se na sua versao mais clara:
// uma forma branca nao tem cor nenhuma, e o nome dito deixaria de ser o que
// se ve. Esses niveis ficam um abaixo - o que e honesto, porque a cor le-se.
function corDoNivel(cor, cinza, niveis) {
  const luma = 0.299 * cor[0] + 0.587 * cor[1] + 0.114 * cor[2];
  if (luma <= 0) return [cinza, cinza, cinza];

  // O valor de luminancia que assenta exactamente no nivel pedido.
  const passo = 255 / Math.max(1, (niveis || 2) - 1);
  const alvo = Math.round(cinza / passo) * passo;

  const topo = Math.max(cor[0], cor[1], cor[2]);
  // O claro maximo desta matiz sem cortar nenhum canal.
  const lumaMax = (255 * luma) / topo;

  // Ate la, a cor escala: as proporcoes ficam iguais e a matiz nao se move.
  if (alvo <= lumaMax) {
    const escala = alvo / luma;
    return [cor[0] * escala, cor[1] * escala, cor[2] * escala];
  }

  // Acima disso, a cor mais clara que a matiz pode ser sem cortar canais.
  return cor.map((c) => (c * lumaMax) / luma);
}

/**
 * Paints the shape on the context, in pixels.
 *
 * The colour is the colour of the class, at the brightness the exercise asks
 * for - which is what makes the stage agree with the legend and with the
 * spoken name. `corFixa` paints it flat instead: the mask is built with it,
 * because there the colour of a class is one and one only, whatever the
 * brightness of that shape is.
 */
export function pintaForma(ctx, forma, largura, altura, niveis, corFixa) {
  const x = forma.cx * largura;
  const y = forma.cy * altura;

  const corClasse = CORES[CLASSE[forma.tipo]];
  const cor = corFixa
    ? corFixa
    : corClasse
      ? corDoNivel(corClasse, forma.cinza, niveis)
      : [forma.cinza, forma.cinza, forma.cinza];
  const cr = Math.round(cor[0]);
  const cg = Math.round(cor[1]);
  const cb = Math.round(cor[2]);
  ctx.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';

  if (forma.tipo === "circulo") {
    ctx.beginPath();
    ctx.arc(x, y, forma.r * largura, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (forma.tipo === "quadrado") {
    const lado = forma.lado * largura;
    ctx.fillRect(x - lado / 2, y - lado / 2, lado, lado);
    return;
  }

  if (forma.tipo === "losango") {
    const metade = (forma.diagonal * largura) / 2;
    ctx.beginPath();
    ctx.moveTo(x, y - metade);
    ctx.lineTo(x + metade, y);
    ctx.lineTo(x, y + metade);
    ctx.lineTo(x - metade, y);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (forma.tipo === "barra") {
    const rad = ((forma.angulo || 0) * Math.PI) / 180;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rad);
    const w = forma.largura * largura;
    const h = forma.altura * largura;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    return;
  }

  if (forma.tipo === "triangulo") {
    const raio = (forma.lado * largura) / 2;
    const rot = ((forma.angulo || 0) * Math.PI) / 180;
    ctx.beginPath();
    [-90, 30, 150].forEach((graus, i) => {
      const ang = rot + (graus * Math.PI) / 180;
      const px = x + raio * Math.cos(ang);
      const py = y + raio * Math.sin(ang);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }
}
