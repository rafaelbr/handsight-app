// A camera simulada.
//
// Nao ha camera em todo o aparelho: um computador sem webcam, um telefone a
// battery, um servidor. E nao da para ensaiar o caminho da camera sem uma.
//
// Por isso existe esta camera de mentira: um canvas que desenha uma cena
// animada e se transforma num MediaStream, exactamente como uma camera de
// verdade. Daqui para a frente o caminho e o mesmo - o video entra no palco,
// o segundo toque captura o quadro e a imagem segue o processo normal
// (quantizacao, segmentacao, quadrantes, voz).
//
// O que se ve e um DESENHO, nao a sala. Por isso a etiqueta do palco diz SIM
// e nao LIVE, e a mensagem de estado diz isso com todas as letras: quem nao ve
// o ecrã sabe pelo som que o que esta a entrar e uma simulacao.
//
// A cena e feita de formas simples com cores bem separadas (ceu, montanha,
// chao, estrada, arvore, pessoa) porque e assim que se ve se a segmentacao
// esta a classificar bem a foto que veio da camera.

/**
 * Cria a simulacao.
 *
 * Devolve o stream (para meter no <video>) e o metodo de paragem, porque o
 * desenho continuo tem de ser cancelado quando a camera fecha - um canvas
 * que continua a desenhar depois de a camera estar desligada e energia
 * gasta sem ninguem a ver.
 */
export function createSimulatedStream({ width = 1280, height = 720, realista = true } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  let quadro = 0;
  let timer = 0;
  let vivo = true;

  // ---- O movimento da camara ----
  //
  // A camara anda nas DUAS direccoes, RODA e APROXIMA-SE. E o caso que o
  // rastro da mascara mede: o deslocamento em X, o deslocamento em Y, o giro
  // da imagem e a escala.
  //
  // Os quatro vaivens tem periodos diferentes, para que a cena nunca repita a
  // mesma combinacao: num instante e uma panagem, no seguinte uma
  // inclinacao, e depois as duas coisas com um giro e um zoom ao mesmo tempo.
  //
  // O giro e de poucos graus (6), como o balanceio de uma camara na mao. Um
  // giro grande nao era um giro: era outra imagem.
  //
  // O zoom e pequeno (8%): e o que a imagem cresce quando se anda um passo
  // para a frente. Tambem e o caso que a mascara tem de seguir — sem ele, o
  // ensaio nunca via a escala a mudar.
  //
  // O movimento e por QUADRO, e o passo por quadro e o que o rastro tem de
  // seguir: a busca local da mascara sobe a 11 px por quadro. Uma camera
  // simulada que andasse 30 px por quadro (o que acontece quando o
  // movimento e por TEMPO e o separador vai a um quadro por segundo) seria
  // uma camera impossivel de seguir — e o ensaio mediria o limite do
  // rastro, nao o comportamento da app.
  //
  // Em X a amplitude e de 260 px do canvas (130 px da frame: a app
  // processa a 640 x 360, metade). Em Y e de 360 px do canvas (180 px da
  // frame): e o que faz a regra da sonda disparar, porque a sonda sai da
  // mascara aos 150 px de deslocamento vertical.
  const PAN_X = 260;
  const PAN_Y = 360;
  const RODA_GRAUS = 6;
  const ZOOM = 0.08;
  // O passo maximo por quadro, em px do canvas.
  const PASSO_X = 4;
  const PASSO_Y = 5;
  const PASSO_RODA = 0.12;
  // O periodo de cada vaivem, em quadros: a amplitude dividida pelo passo.
  const PERIODO_X = Math.round((PAN_X * Math.PI * 2) / PASSO_X);
  const PERIODO_Y = Math.round((PAN_Y * Math.PI * 2) / PASSO_Y);
  const PERIODO_RODA = Math.round((RODA_GRAUS * Math.PI * 2) / PASSO_RODA);
  const PERIODO_ZOOM = 420;

  function movimento() {
    return {
      x: Math.sin((quadro / PERIODO_X) * Math.PI * 2) * PAN_X,
      // A fase em zero: a camara comeca centrada, e o deslocamento cresce a
      // partir do zero — o que faz a regra da sonda disparar por ter andado,
      // e nao por comecar ja deslocada.
      y: Math.sin((quadro / PERIODO_Y) * Math.PI * 2) * PAN_Y,
      roda:
        (Math.sin((quadro / PERIODO_RODA) * Math.PI * 2 + 0.4) * RODA_GRAUS * Math.PI) / 180,
      // A escala em torno do centro do quadro: 1 no arranque, a crescer e a
      // encolher devagar. O rastro mede-a à volta de 1, como o giro.
      zoom: 1 + Math.sin((quadro / PERIODO_ZOOM) * Math.PI * 2) * ZOOM,
    };
  }

  // ---- A luz e o ruido ----
  //
  // Uma camara de verdade nao da sempre a mesma luz. A auto-exposicao muda o
  // ganho quando a cena muda (ou quando a luz muda), e cada quadro tem um
  // pouco de ruido do sensor, que nao tem nada a ver com o do quadro
  // anterior.
  //
  // Isto importa para o rastro: uma diferenca de LUZ nao e uma diferenca de
  // CENA. Se o rastro comparar os brilhos como se fossem a cena, o
  // auto-exposicao da camara parece um corte — e a app pede uma mascara
  // nova sem que a cena tenha mudado nada.
  const GANHO_MAX = 0.06;
  let semente = 987654321;

  function aleatorio() {
    semente = (semente * 1103515245 + 12345) & 0x7fffffff;
    return semente / 0x7fffffff;
  }

  // O auto-exposicao: devagar, como o de uma camara que procura a luz. Os
  // periodos sao em QUADROS (90 e 30), e nao em segundos: a camara real
  // ajusta a luz em um ou dois segundos, e a 30 fps isso sao 30 a 60
  // quadros.
  function exposicao() {
    if (!realista) return 1;
    const lenta = Math.sin((quadro / 90) * Math.PI * 2) * 0.7;
    const rapida = Math.sin((quadro / 30) * Math.PI * 2 + 1.1) * 0.3;
    return 1 + GANHO_MAX * (lenta + rapida);
  }

  // O ruido do sensor: um padrao de pontos cinzentos que muda a cada quadro.
  let ruido = null;

  function ruidoSensor() {
    if (ruido) return ruido;
    const lado = 256;
    const c = document.createElement("canvas");
    c.width = lado;
    c.height = lado;
    const cc = c.getContext("2d");
    const img = cc.createImageData(lado, lado);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.round(128 + (aleatorio() - 0.5) * 90);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    cc.putImageData(img, 0, 0);
    ruido = c;
    return ruido;
  }

  // O ruido por cima da cena. O padrao salta de sitio a cada quadro: o
  // ruido de um quadro nao tem nada a ver com o do seguinte (e nao pode
  // parecer um movimento, que o rastro seguiria).
  function aplicaRuido() {
    const tile = ruidoSensor();
    const lado = tile.width;
    const ox = -Math.floor(aleatorio() * lado);
    const oy = -Math.floor(aleatorio() * lado);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.22;
    for (let y = oy; y < height; y += lado) {
      for (let x = ox; x < width; x += lado) {
        ctx.drawImage(tile, x, y);
      }
    }
    ctx.restore();
  }

  // ---- O mundo ----
  //
  // O mundo e MAIOR do que o quadro: a camara anda e roda, e as bordas nunca
  // podem ficar vazias. Por isso o ceu e o chao sao desenhados com uma
  // margem generosa, e as coisas da cena (as montanhas, a arvore, a estrada,
  // a pessoa) sao colocadas no mundo de uma vez, sem repeticao - para que
  // nao haja emenda a meio da imagem.
  const MARGEM = 900;

  function desenha() {
    const w = width;
    const h = height;
    const m = movimento();
    const ganho = exposicao();

    ctx.save();
    // O ganho da auto-exposicao, antes de tudo: e o que a camara faz ao
    // desenho que recebe da lente.
    if (ganho !== 1) ctx.filter = "brightness(" + ganho.toFixed(4) + ")";
    // A camara e o que se mexe. A cena e desenhada no sitio e e a cena que
    // sai do lugar: a transformacao e a da camara, e a rotacao e em torno
    // do centro do quadro - que e onde o rastro da mascara a mede.
    ctx.translate(w / 2 + m.x, h / 2 + m.y);
    ctx.rotate(m.roda);
    ctx.scale(m.zoom, m.zoom);
    ctx.translate(-w / 2, -h / 2);

    desenhaCeuEChao(w, h);
    desenhaMontanhas(w, h);
    desenhaEstrada(w, h);
    desenhaArvores(w, h);
    desenhaSolENuvens(w, h);
    desenhaPessoa(w, h);

    ctx.restore();

    // O ruido do sensor, por cima da cena mas por baixo da marca.
    if (realista) aplicaRuido();

    // A marca: e uma simulacao, e o quadro conta. Quem olha sabe logo; quem
    // nao olha ouve a mensagem de estado. Fica fora do movimento, para nao
    // andar com a cena.
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, h - 46, 340, 46);
    ctx.fillStyle = "#ffd166";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillText("SIM · quadro " + quadro, 16, h - 15);
  }

  // O ceu e o chao: duas superficies vastas, com a linha do horizonte ao
  // meio. A inclinacao da camara move o horizonte, como move na vida.
  function desenhaCeuEChao(w, h) {
    const horizonte = h * 0.62;

    const ceu = ctx.createLinearGradient(0, -MARGEM, 0, horizonte);
    ceu.addColorStop(0, "#2f6fb0");
    ceu.addColorStop(1, "#9fc7e8");
    ctx.fillStyle = ceu;
    ctx.fillRect(-MARGEM, -MARGEM, w + 2 * MARGEM, horizonte + MARGEM);

    const chao = ctx.createLinearGradient(0, horizonte, 0, h + MARGEM);
    chao.addColorStop(0, "#6a9b45");
    chao.addColorStop(1, "#3f6b2a");
    ctx.fillStyle = chao;
    ctx.fillRect(-MARGEM, horizonte, w + 2 * MARGEM, h - horizonte + MARGEM);
  }

  // As montanhas: uma serra continua, com picos de alturas diferentes ao
  // longo do mundo. Nao se repetem - uma emenda no meio da imagem seria
  // pior do que a falta de uma montanha.
  function desenhaMontanhas(w, h) {
    const horizonte = h * 0.62;
    const picos = [
      [-0.45, 0.34, 0.2],
      [-0.1, 0.26, 0.26],
      [0.28, 0.36, 0.22],
      [0.62, 0.24, 0.28],
      [0.98, 0.33, 0.24],
      [1.34, 0.28, 0.26],
    ];
    for (const [px, altura, largura] of picos) {
      const x = px * w;
      ctx.fillStyle = "#7d8b99";
      ctx.beginPath();
      ctx.moveTo(x - largura * w * 0.5, horizonte);
      ctx.lineTo(x, h * altura);
      ctx.lineTo(x + largura * w * 0.5, horizonte);
      ctx.closePath();
      ctx.fill();
    }
    // Uma segunda serra, mais escura e mais perto.
    const picos2 = [
      [-0.3, 0.42, 0.24],
      [0.18, 0.38, 0.28],
      [0.72, 0.44, 0.26],
      [1.2, 0.4, 0.24],
    ];
    for (const [px, altura, largura] of picos2) {
      const x = px * w;
      ctx.fillStyle = "#66727e";
      ctx.beginPath();
      ctx.moveTo(x - largura * w * 0.5, horizonte);
      ctx.lineTo(x, h * altura);
      ctx.lineTo(x + largura * w * 0.5, horizonte);
      ctx.closePath();
      ctx.fill();
    }
  }

  // A estrada: uma faixa vertical, com as marcas. Repete-se no mundo como
  // as estradas se repetem, e nunca se ve a emenda porque e a mesma faixa
  // a continuar.
  function desenhaEstrada(w, h) {
    const horizonte = h * 0.62;
    for (const centro of [0.5, 1.5]) {
      const x = centro * w;
      ctx.fillStyle = "#595959";
      ctx.beginPath();
      ctx.moveTo(x - w * 0.1, h + MARGEM);
      ctx.lineTo(x + w * 0.1, h + MARGEM);
      ctx.lineTo(x + w * 0.05, horizonte);
      ctx.lineTo(x - w * 0.05, horizonte);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e8e2cf";
      ctx.lineWidth = 6;
      ctx.setLineDash([42, 38]);
      ctx.beginPath();
      ctx.moveTo(x, h + MARGEM);
      ctx.lineTo(x, horizonte);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // As arvores: duas, em pontos diferentes do mundo.
  function desenhaArvores(w, h) {
    for (const px of [0.14, 1.14]) {
      const x = px * w;
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(x - 13, h * 0.44, 26, h * 0.24);
      ctx.fillStyle = "#35682f";
      ctx.beginPath();
      ctx.arc(x, h * 0.4, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 45, h * 0.47, 44, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // O sol e as nuvens: no ceu, uma vez so.
  function desenhaSolENuvens(w, h) {
    const solX = w * 0.86;
    const solY = h * 0.16;
    ctx.fillStyle = "#f5d76e";
    ctx.beginPath();
    ctx.arc(solX, solY, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (let i = 0; i < 3; i += 1) {
      const x = (0.24 + i * 0.42) * w;
      const y = 58 + i * 52;
      ctx.beginPath();
      ctx.ellipse(x, y, 92, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A pessoa: uma unica pessoa, a meio do mundo. E a coisa que da para
  // seguir com o olhos - e por isso que o rastro da mascara se mede nela.
  function desenhaPessoa(w, h) {
    const px = w * 0.78;
    const py = h * 0.8;
    ctx.fillStyle = "#2f3540";
    ctx.beginPath();
    ctx.arc(px, py - 74, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b5483f";
    ctx.fillRect(px - 20, py - 54, 40, 62);
    ctx.fillStyle = "#2f3540";
    ctx.fillRect(px - 16, py + 8, 12, 44);
    ctx.fillRect(px + 4, py + 8, 12, 44);
  }

  desenha();

  const stream = canvas.captureStream(30);

  const loop = () => {
    if (!vivo) return;
    quadro += 1;
    desenha();
    timer = requestAnimationFrame(loop);
  };
  timer = requestAnimationFrame(loop);

  return {
    stream,
    stop() {
      vivo = false;
      if (timer) cancelAnimationFrame(timer);
      timer = 0;
      for (const pista of stream.getTracks()) pista.stop();
    },
  };
}
