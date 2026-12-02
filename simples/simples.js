(function () {
  'use strict';

  // ---------- CONFIGURAÇÃO (edite só aqui) ----------
  // WhatsApp do vendedor, com 55 + DDD. Ex.: '5519999999999'. Vazio = o celular do cliente escolhe o contato.
  var FONE_VENDEDOR = '5511961853975';
  var LOCAL_EVENTO = 'Academia Forte Ativo';
  var PRECOS_DATA = '05/11/2026';
  var ML_POR_KG = 35;                // referência geral de consumo diário
  var LIMITE_GRAVIDADE_L_DIA = 24;   // ~2 L/hora, 12 h de uso
  var MAX_PESSOAS = 8;

  // Refis: preço, meses de duração (rede e poço) e limite de litros.
  var REFIS = [
    { id: 'laranja', nome: 'Vela laranja', sub: 'filtro de bancada', preco: 477, meses: 6, mesesPoco: 8, litros: 1500, tipo: 'gravidade', base: true },
    { id: 'azul', nome: 'Vela azul', sub: 'filtro de bancada, mais magnésio', preco: 577, meses: 6, mesesPoco: 8, litros: 1500, tipo: 'gravidade' },
    { id: 'duolite', nome: 'Refil do Duo Lite', sub: 'sob a pia', preco: 887, meses: 12, mesesPoco: 12, litros: 5000, tipo: 'pia' }
  ];

  // ---------- Utilidades ----------
  var $ = function (id) { return document.getElementById(id); };
  var C = window.Calc;
  var fmt0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  var fmt2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var num1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  var r0 = function (v) { return fmt0.format(Math.round(v)); };
  var r2 = function (v) { return fmt2.format(v); };
  function limitar(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var S = { pessoas: 2, pesos: [70, 70, 70, 70, 70, 70, 70, 70], fonte: null, ml: 500, litrosDia: 0, compra: null };

  // ---------- Navegação ----------
  var PROG = { p1: 25, p2: 50, p3: 75, p4: 100 };
  function ir(id) {
    ['p1', 'p2', 'p3', 'p4'].forEach(function (p) { $(p).hidden = p !== id; });
    $('barraProgresso').style.width = PROG[id] + '%';
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-vai]');
    if (b) ir(b.dataset.vai);
    var st = ev.target.closest('[data-alvo]');
    if (st) {
      var el = $(st.dataset.alvo);
      var v = Math.round((C.numero(el.value) + Number(st.dataset.passo)) * 10) / 10;
      el.value = Math.max(Number(el.min) || 0, v);
    }
  });

  // ---------- Passo 1: pessoas e pesos ----------
  function desenharNumeros() {
    var h = '';
    for (var n = 1; n <= MAX_PESSOAS; n++) h += '<button type="button" data-n="' + n + '" aria-pressed="' + (n === S.pessoas) + '">' + n + '</button>';
    $('numPessoas').innerHTML = h;
  }
  $('numPessoas').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-n]'); if (!b) return;
    S.pessoas = Number(b.dataset.n);
    desenharNumeros(); desenharPessoas(); atualizarConsumo();
  });

  function desenharPessoas() {
    var h = '';
    for (var i = 0; i < S.pessoas; i++) {
      h += '<div class="pessoa"><b>' + (i === 0 ? 'Você' : 'Pessoa ' + (i + 1)) + '</b>' +
        '<div class="stepper"><button type="button" data-peso-i="' + i + '" data-d="-5" aria-label="Diminuir 5 kg">−</button>' +
        '<input type="number" inputmode="numeric" min="3" max="250" data-i="' + i + '" value="' + S.pesos[i] + '" aria-label="Peso em kg">' +
        '<span class="kg">kg</span>' +
        '<button type="button" data-peso-i="' + i + '" data-d="5" aria-label="Aumentar 5 kg">+</button></div>' +
        '<div class="rapido"><button type="button" data-peso-i="' + i + '" data-set="25">Criança 25 kg</button>' +
        '<button type="button" data-peso-i="' + i + '" data-set="70">Adulto 70 kg</button></div></div>';
    }
    $('listaPessoas').innerHTML = h;
  }
  $('listaPessoas').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-peso-i]'); if (!b) return;
    var i = Number(b.dataset.pesoI);
    var v = b.dataset.set ? Number(b.dataset.set) : S.pesos[i] + Number(b.dataset.d);
    S.pesos[i] = limitar(v, 3, 250);
    b.closest('.pessoa').querySelector('input').value = S.pesos[i];
    atualizarConsumo();
  });
  $('listaPessoas').addEventListener('input', function (ev) {
    var el = ev.target; if (el.dataset.i === undefined) return;
    S.pesos[Number(el.dataset.i)] = limitar(C.numero(el.value) || 0, 0, 250);
    atualizarConsumo();
  });

  function atualizarConsumo() {
    var kg = 0;
    for (var i = 0; i < S.pessoas; i++) kg += S.pesos[i] || 0;
    S.litrosDia = kg * ML_POR_KG / 1000;
    $('dicaConsumo').innerHTML = 'A casa toda precisa de cerca de <b>' + num1.format(S.litrosDia) + ' litros por dia</b>' +
      '<br>(' + num1.format(S.litrosDia * 30.4) + ' litros por mês)';
  }

  // Nome obrigatório para avançar
  $('continuar1').addEventListener('click', function () {
    if (!$('nome').value.trim()) {
      $('erroNome').hidden = false;
      $('nome').classList.add('invalido');
      $('nome').focus();
      return;
    }
    ir('p2');
  });
  $('nome').addEventListener('input', function () {
    if (this.value.trim()) { $('erroNome').hidden = true; this.classList.remove('invalido'); }
  });

  // ---------- Passo 2: fonte ----------
  $('opcoesFonte').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-fonte]'); if (!b) return;
    S.fonte = b.dataset.fonte;
    if (S.fonte === 'galao') {
      $('blocoGalao').hidden = false; $('blocoGarrafa').hidden = true; $('blocoSemCompra').hidden = true;
      $('tituloP3').textContent = 'Quanto vocês gastam com galão?';
      $('galoes').value = Math.max(1, Math.round(S.litrosDia * 30.4 / 20));
      $('notaGalao').textContent = 'Já deixei uma estimativa pelo consumo da casa. Corrija para o que vocês realmente compram.';
      ir('p3');
    } else if (S.fonte === 'garrafa') {
      $('blocoGalao').hidden = true; $('blocoGarrafa').hidden = false; $('blocoSemCompra').hidden = true;
      $('tituloP3').textContent = 'Quanto vocês gastam com garrafinha?';
      preencherGarrafa();
      ir('p3');
    } else {
      mostrarResultado();
    }
  });
  function preencherGarrafa() {
    $('garrafas').value = Math.max(1, Math.round(S.litrosDia / (S.ml / 1000)));
    $('precoGarrafa').value = S.ml === 500 ? 3 : 5;
    $('notaGarrafa').textContent = 'Estimativa pelo consumo da casa. Corrija para o que vocês realmente compram e confira o preço do seu mercado.';
  }
  $('tamGarrafa').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ml]'); if (!b) return;
    S.ml = Number(b.dataset.ml);
    $('tamGarrafa').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    preencherGarrafa();
  });

  // ---------- Passo 3 → resultado ----------
  $('verResultado').addEventListener('click', function () {
    if (S.fonte === 'galao') {
      var g = C.numero($('galoes').value), p = C.numero($('precoGalao').value);
      if (!g || !p) { $('notaGalao').textContent = 'Preencha quantos galões e o preço de cada um.'; return; }
      S.compra = { litrosDia: g * 20 / C.DIAS_POR_MES, litrosUn: 20, precoUn: p, qtdTxt: num1.format(g) + (g === 1 ? ' galão' : ' galões') + ' de 20 L por mês, a ' + r2(p) + ' cada' };
    } else {
      var n = C.numero($('garrafas').value), pg = C.numero($('precoGarrafa').value);
      if (!n || !pg) { $('notaGarrafa').textContent = 'Preencha quantas garrafinhas e o preço de cada uma.'; return; }
      S.compra = { litrosDia: n * S.ml / 1000, litrosUn: S.ml / 1000, precoUn: pg, qtdTxt: num1.format(n) + (n === 1 ? ' garrafinha' : ' garrafinhas') + ' de ' + (S.ml >= 1000 ? num1.format(S.ml / 1000) + ' L' : S.ml + ' ml') + ' por dia, a ' + r2(pg) + ' cada' };
    }
    mostrarResultado();
  });

  // Custo do refil por mês, usando o mesmo motor do app principal (respeita meses e limite de litros)
  function refilMes(a, litrosDia) {
    return C.calcular({
      compraAgua: false, quantidade: litrosDia, precoRefil: a.preco,
      mesesRefil: S.fonte === 'poco' ? a.mesesPoco : a.meses, limiteLitros: a.litros,
      precoFiltro: 0, tipoFiltro: a.tipo, fonte: S.fonte === 'poco' ? 'poco' : 'rede'
    });
  }

  var ultimoResumo = '';
  function linha(t, sub, v) { return '<li><span>' + t + (sub ? '<small>' + sub + '</small>' : '') + '</span><span>' + v + '</span></li>'; }

  function mostrarResultado() {
    var compra = (S.fonte === 'galao' || S.fonte === 'garrafa') ? S.compra : null;
    var litrosDia = compra ? compra.litrosDia : S.litrosDia;
    var litrosMes = litrosDia * C.DIAS_POR_MES;
    var un = S.fonte === 'garrafa' ? 'garrafinha' : 'galão';
    var fonteTxt = { galao: 'galão', garrafa: 'garrafinha', poco: 'poço ou mina', rede: 'água da torneira' }[S.fonte];

    var rs = REFIS.map(function (a) { return { a: a, r: refilMes(a, litrosDia) }; });
    var base = rs[0].r.refilMes;
    var gasto = compra ? (litrosMes / compra.litrosUn) * compra.precoUn : 0;
    var h = '';

    if (compra) {
      var razao = gasto / base;
      $('tituloP4').textContent = 'Hoje: ' + r0(gasto) + ' por mês';
      if (razao >= 1) {
        // Cliente potencial: alerta forte de economia e qualidade
        h += '<div class="veredito alerta"><span class="icone" aria-hidden="true">💧</span><b>Você pode economizar e ter uma água muito melhor</b>' +
          'Hoje vocês gastam <strong>' + r0(gasto) + '</strong> por mês com água. Com o nosso filtro, dá para <strong>economizar</strong> e ainda beber uma água muito melhor, sem carregar ' + un + '.</div>';
      } else if (razao >= 0.5) {
        // Gasto na metade do refil ou mais: ponto de atenção com hábito e cuidado (sem promessa de tratamento)
        h += '<div class="veredito atencao"><span class="icone" aria-hidden="true">⭐</span><b>Você é um potencial cliente!</b>' +
          'O que vocês gastam hoje com água (' + r0(gasto) + ' por mês) está muito perto do custo mensal de ter o nosso filtro. ' +
          'Ele pode gerar <strong>economia</strong> e ainda ajudar a casa a <strong>beber mais água</strong>, um dos hábitos mais simples de cuidado com a saúde.' +
          '<ul><li>A nossa água é mais leve, é melhor para beber, hidrata até 6x mais, rica em minerais, principalmente no magnésio.</li>' +
          '<li>Retirada de cloro (informação do fabricante): vamos medir antes e depois.</li>' +
          '<li>Sem carregar ' + un + ' e sem ficar sem água.</li></ul>' +
          '<small>Se você tem algum problema de saúde, converse com seu médico.</small></div>';
      } else {
        h += '<div class="veredito"><b>Quer provar a diferença?</b>' +
          'O gasto de vocês com água hoje é baixo (' + r0(gasto) + ' por mês), então o filtro entra mais pelo gosto e pela praticidade: não carregar ' + un + ' e não ficar sem água. O teste da sua água é grátis e leva 5 minutos.</div>';
      }
      // O que a casa compra cobre a referência de consumo (peso de cada pessoa)?
      var cobre = compra.litrosDia / S.litrosDia;
      if (cobre < 0.8) {
        var galRef = S.litrosDia * C.DIAS_POR_MES / compra.litrosUn;
        h += '<div class="veredito consumo"><span class="icone" aria-hidden="true">🚰</span><b>A sua casa pode estar bebendo pouca água. Vamos melhorar?</b>' +
          'Pelo peso de cada um, a referência para ' + S.pessoas + (S.pessoas === 1 ? ' pessoa' : ' pessoas') + ' é de cerca de <strong>' + num1.format(S.litrosDia) + ' L por dia</strong>. ' +
          'A água que vocês compram dá <strong>' + num1.format(compra.litrosDia) + ' L por dia</strong>, só ' + Math.round(cobre * 100) + '% disso. ' +
          'Para chegar na referência, seriam cerca de <strong>' + num1.format(galRef) + (compra.litrosUn === 20 ? ' galões' : ' garrafinhas de ' + (compra.litrosUn >= 1 ? num1.format(compra.litrosUn) + ' L' : Math.round(compra.litrosUn * 1000) + ' ml')) + ' por mês</strong>.' +
          '<div class="provoca"><b>Desafio: prove às cegas.</b> A nossa água é mais leve, é melhor para beber, hidrata até 6x mais, rica em minerais, principalmente no magnésio. Topa comparar com a que você bebe hoje?</div>' +
          '<small>Pode ser que vocês bebam também de outra fonte, como a torneira. Referência geral de 35 ml por kg, sem valor de recomendação médica.</small></div>';
      }
    } else {
      if (S.fonte === 'rede') {
        $('tituloP4').textContent = 'Atenção com a água da torneira';
        h += '<div class="veredito rede"><span class="icone" aria-hidden="true">🚨</span><b>Agende o teste da sua água</b>' +
          'A água da rede chega tratada, mas o que o tratamento deixa no copo merece atenção:' +
          '<ul><li><strong>Excesso de cloro:</strong> usado para desinfetar, mas continua na água que você bebe, no gosto e no cheiro. O teste mede o cloro da sua torneira, antes e depois do filtro.</li>' +
          '<li><strong>Trihalometanos:</strong> subprodutos que se formam quando o cloro encontra matéria orgânica na água. A norma brasileira (Portaria GM/MS 888/2021) limita esse valor.</li>' +
          '<li><strong>Hormônios e outros resíduos:</strong> estudos já detectaram traços em águas de abastecimento, e o tratamento convencional não foi feito para removê-los por completo.</li>' +
          '<li><strong>Caixa d\'água e encanamento:</strong> a água pode piorar no caminho até a sua torneira.</li></ul>' +
          'Tudo isso a gente conversa na apresentação.' +
          '<button type="button" class="btn-zap" data-zap>Tenho interesse em conhecer melhor</button>' +
          '<small>Teste básico de cloro e pH, grátis e em 5 minutos. Não substitui análise de laboratório. Se tem alguma dúvida de saúde, converse com seu médico.</small></div>';
      } else {
        $('tituloP4').textContent = 'Sua água, em litros';
        h += '<div class="veredito poco"><b>Água de poço e mina: ninguém controla o que chega nela</b>' +
          'Aqui na região, vários fatores podem mudar a qualidade da água de uma chácara para outra:' +
          '<ul><li><strong>Fossas e falta de rede de esgoto:</strong> nas chácaras o esgoto costuma ir para fossa, e uma fossa perto do poço pode afetar a água.</li>' +
          '<li><strong>Lavouras e produtos aplicados no entorno:</strong> com a chuva, resíduos podem escorrer e infiltrar no solo até o lençol.</li>' +
          '<li><strong>O solo da região:</strong> terrenos com ferro e outros minerais podem deixar gosto metálico, cor e manchas na água.</li>' +
          '<li><strong>Chuva forte e poço raso ou sem boa vedação:</strong> a enxurrada pode levar sujeira para dentro do poço ou da mina.</li>' +
          '<li><strong>Caixa d\'água e encanamento:</strong> a água pode piorar depois que sai do poço.</li></ul>' +
          '<strong>O que o filtro Acqualive faz:</strong> o fabricante informa que ele retém ferrugem, metais pesados e as 16 bactérias patogênicas testadas.' +
          '<br><br>Cada poço é diferente, e só medindo para saber como está o seu. É isso que o teste grátis começa a mostrar.' +
          '<button type="button" class="btn-zap" data-zap>Tenho interesse em conhecer melhor</button>' +
          '<small>Teste básico de cloro e pH, grátis e em 5 minutos. Não substitui análise de laboratório, que é a que mostra bactérias e metais. Se tem alguma dúvida de saúde, converse com seu médico.</small></div>';
      }
    }

    h += '<div class="bloco"><h3>Em litros</h3><ul>' +
      linha(compra ? 'O que vocês compram hoje' : 'Consumo estimado da casa', S.pessoas + (S.pessoas === 1 ? ' pessoa' : ' pessoas'), num1.format(litrosDia) + ' L por dia') +
      linha('Por mês', '', num1.format(litrosMes) + ' L') +
      (S.fonte === 'garrafa' ? linha('Em garrafinhas de ' + (compra.litrosUn >= 1 ? num1.format(compra.litrosUn) + ' L' : Math.round(compra.litrosUn * 1000) + ' ml'), '', num1.format(litrosMes / compra.litrosUn) + ' por mês') : linha('Em galões de 20 L', '', num1.format(litrosMes / 20) + ' por mês')) +
      '</ul></div>';

    var av = [];
    if (litrosDia > LIMITE_GRAVIDADE_L_DIA) av.push('Este consumo é alto para o filtro de bancada (cerca de 24 L por dia). Para esta casa, o Duo Lite ou o DUO atendem melhor.');
    if (S.fonte === 'poco') av.push('Com água de poço, a vela pode ir até 8 meses, mas alcalinidade e minerais podem começar a cair no fim do prazo.');
    $('cartoes').innerHTML = h;
    $('resumoP4').textContent = '';
    $('avisoP4').hidden = !av.length;
    $('avisoP4').innerHTML = av.map(function (t) { return '<p style="margin:0 0 6px">' + t + '</p>'; }).join('');
    $('rodape').textContent = 'Estimativa com os números que você informou. Teste básico de água não substitui análise de laboratório.';
    ultimoResumo = montarResumo(compra, gasto, fonteTxt, razao, cobre);
    ir('p4');
  }

  // Resumo do que a pessoa informou, para ir junto na mensagem do WhatsApp
  function montarResumo(compra, gasto, fonteTxt, razao, cobre) {
    var pesos = [];
    for (var i = 0; i < S.pessoas; i++) pesos.push(S.pesos[i] + ' kg');
    var L = ['*Resumo do que informei:*',
      '• Casa: ' + S.pessoas + (S.pessoas === 1 ? ' pessoa' : ' pessoas') + ' (' + pesos.join(', ') + ')',
      '• Consumo de referência da casa: ' + num1.format(S.litrosDia) + ' L por dia (35 ml por kg)',
      '• Água que bebemos hoje: ' + fonteTxt];
    if (compra) {
      L.push('• Compra: ' + compra.qtdTxt);
      L.push('• Gasto de hoje: ' + r0(gasto) + ' por mês (' + num1.format(compra.litrosDia) + ' L por dia)');
      L.push('• Resultado da calculadora: ' + (razao >= 1 ? 'gasto alto com água; o filtro pode gerar economia para mim'
        : razao >= 0.5 ? 'gasto com água perto do custo mensal de manter um filtro; quero entender se compensa'
        : 'gasto baixo com água; me interessa pelo gosto e pela praticidade'));
      if (cobre < 0.8) L.push('• Atenção: a água que compro cobre só ' + Math.round(cobre * 100) + '% da referência de consumo da casa');
    } else if (S.fonte === 'rede') {
      L.push('• Quero medir o cloro e o pH da água da minha torneira');
    } else {
      L.push('• Quero medir a água do meu poço ou mina');
    }
    return L.join('\n');
  }

  // ---------- WhatsApp e reinício ----------
  $('btnZap').setAttribute('data-zap', '');
  document.addEventListener('click', function (ev) {
    if (!ev.target.closest('[data-zap]')) return;
    var nome = $('nome').value.trim().replace(/\s+/g, ' ');
    var txt = 'Olá! ' + (nome ? 'Sou ' + nome + '. ' : '') + 'Fiz a conta da água no evento da ' + LOCAL_EVENTO + '.\n\n' + ultimoResumo +
      '\n\nTenho interesse em conhecer melhor e agendar o teste grátis da minha água.';
    window.open('https://wa.me/' + FONE_VENDEDOR.replace(/\D/g, '') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  });
  $('refazer').addEventListener('click', function () {
    S.fonte = null; S.compra = null; $('nome').value = ''; $('erroNome').hidden = true; $('nome').classList.remove('invalido'); ir('p1');
  });

  $('subtopo').textContent = 'Evento na ' + LOCAL_EVENTO;
  desenharNumeros(); desenharPessoas(); atualizarConsumo();
  ir('p1');

  // Funciona sem internet depois da primeira visita (mesmo service worker do app principal)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  }
})();
