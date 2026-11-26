/* =========================================================
   Tá no Prazo — scripts da página
   Carregado com "defer": roda depois que o HTML foi lido.

   Partes:
   1. Animação de entrada dos elementos (.reveal)
   2. Barra de progresso da rolagem
   3. Rolagem suave ao clicar nos links do menu
   4. Menu compacto (celular) acessível
   5. Destaque do link da seção visível
   6. Calculadora de preço final ("Experimente")
   ========================================================= */


// O usuário pediu ao sistema para reduzir animações?
// (Windows: Configurações > Acessibilidade > Efeitos visuais > Efeitos de animação)
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');


/* ---------- 1. Animação de entrada dos elementos ---------- */
// Quando um elemento com a classe .reveal aparece na tela,
// adicionamos .visible (o CSS faz o efeito de "subir e aparecer").
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target); // anima só uma vez
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));


/* ---------- 2. Barra de progresso da página ---------- */
// A largura da barra = quanto da página já foi rolado (em %).
const progress = document.getElementById('progress');

function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
}

window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();


/* ---------- 3. Rolagem suave ao clicar nos links ---------- */
// Em vez de "pular" direto para a seção, a página desliza até ela:
// começa devagar, acelera no meio e freia no final.
const cabecalho = document.querySelector('.nav');
let animacaoRolagem = null; // guarda a animação em andamento (para poder cancelar)

// Curva de suavização "ease-in-out": recebe de 0 a 1 e devolve de 0 a 1
function suavizar(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function rolarAte(alvo) {
  // Posição da seção, descontando a altura da barra fixa do topo
  const destino = Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - cabecalho.offsetHeight);

  // Quem pediu menos movimento vai direto, sem animação
  if (reduzirMovimento.matches) {
    window.scrollTo(0, destino);
    return;
  }

  const inicio = window.scrollY;
  const distancia = destino - inicio;
  // Duração proporcional à distância: entre 0,5 s e 1,1 s
  const duracao = Math.min(1100, Math.max(500, Math.abs(distancia) * 0.35));
  let tempoInicial = null;

  cancelarRolagem();
  // Desliga o "scroll-behavior: smooth" do CSS durante a animação, para não brigar com ela
  document.documentElement.style.scrollBehavior = 'auto';

  function passo(agora) {
    if (tempoInicial === null) tempoInicial = agora;
    const progresso = Math.min((agora - tempoInicial) / duracao, 1); // de 0 a 1
    window.scrollTo(0, inicio + distancia * suavizar(progresso));

    if (progresso < 1) {
      animacaoRolagem = requestAnimationFrame(passo);
    } else {
      cancelarRolagem();
    }
  }

  animacaoRolagem = requestAnimationFrame(passo);
}

function cancelarRolagem() {
  if (animacaoRolagem) cancelAnimationFrame(animacaoRolagem);
  animacaoRolagem = null;
  document.documentElement.style.scrollBehavior = '';
}

// Se a pessoa girar a roda do mouse ou tocar na tela, ela assume o controle
window.addEventListener('wheel', cancelarRolagem, { passive: true });
window.addEventListener('touchstart', cancelarRolagem, { passive: true });

// Vale para todos os links internos (menu, botões do hero, "Pular para o conteúdo")
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (evento) => {
    const alvo = document.querySelector(link.getAttribute('href'));
    if (!alvo) return;

    evento.preventDefault();
    rolarAte(alvo);
    history.pushState(null, '', link.getAttribute('href')); // atualiza o endereço (#secao)
    alvo.focus({ preventScroll: true }); // leva o foco do teclado junto
  });
});


/* ---------- 4. Menu compacto em telas menores ---------- */
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');

function abrirMenu() {
  navLinks.classList.add('open');
  menuBtn.setAttribute('aria-expanded', 'true');
  menuBtn.setAttribute('aria-label', 'Fechar menu');
}

function fecharMenu() {
  navLinks.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-label', 'Abrir menu');
}

// Clicar no ☰ abre ou fecha
menuBtn.addEventListener('click', () => {
  if (navLinks.classList.contains('open')) {
    fecharMenu();
  } else {
    abrirMenu();
  }
});

// Clicar em um link fecha o menu
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', fecharMenu));

// A tecla Esc fecha o menu e devolve o foco para o botão
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && navLinks.classList.contains('open')) {
    fecharMenu();
    menuBtn.focus();
  }
});


/* ---------- 5. Destaque do link da seção visível ---------- */
// Observamos uma "faixa" no meio da tela. A seção que passa por ela
// é a seção atual, e o link correspondente no menu ganha a classe .active.
const linksMenu = navLinks.querySelectorAll('a');

const observadorSecoes = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const id = entry.target.id;
    linksMenu.forEach(link => {
      const ativo = link.getAttribute('href') === '#' + id;
      link.classList.toggle('active', ativo);
      // aria-current avisa o leitor de tela qual é a seção atual
      if (ativo) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' }); // faixa entre 45% e 50% da altura da tela

document.querySelectorAll('main > section[id]').forEach(secao => observadorSecoes.observe(secao));


/* ---------- 6. Calculadora de preço final ("Experimente") ---------- */
const campoPreco = document.getElementById('precoNormal');
const campoDesconto = document.getElementById('desconto');
const saidaFinal = document.getElementById('calcFinal');
const saidaDetalhe = document.getElementById('calcDetalhe');
const saidaErro = document.getElementById('calcErro');

// Formata um número como dinheiro: 11.34 -> "R$ 11,34"
const formatoReal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Converte o texto digitado em número. Aceita "18,90", "18.90" e "1.234,56".
// Devolve null se estiver vazio e NaN se não for um número.
function lerNumero(texto) {
  let limpo = texto.trim().replace(/\s/g, '').replace(/^R\$/i, '').replace('%', '');
  if (limpo === '') return null;
  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.'); // padrão brasileiro
  }
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return NaN;
  return Number(limpo);
}

// Mostra um erro e marca o campo com problema
function mostrarErro(mensagem, campo) {
  saidaErro.textContent = mensagem;
  saidaFinal.textContent = 'R$ —';
  saidaDetalhe.textContent = 'Corrija o valor para ver o cálculo.';
  if (campo) campo.setAttribute('aria-invalid', 'true');
}

function calcular() {
  // Limpa erros anteriores
  saidaErro.textContent = '';
  campoPreco.removeAttribute('aria-invalid');
  campoDesconto.removeAttribute('aria-invalid');

  const preco = lerNumero(campoPreco.value);
  const desconto = lerNumero(campoDesconto.value);

  // Validações simples
  if (preco === null || desconto === null) {
    saidaFinal.textContent = 'R$ —';
    saidaDetalhe.textContent = 'Preencha o preço normal e o desconto.';
    return;
  }
  if (Number.isNaN(preco)) return mostrarErro('O preço normal precisa ser um número, por exemplo 18,90.', campoPreco);
  if (Number.isNaN(desconto)) return mostrarErro('O desconto precisa ser um número, por exemplo 40.', campoDesconto);
  if (preco < 0) return mostrarErro('O preço normal não pode ser negativo.', campoPreco);
  if (desconto < 0 || desconto > 100) return mostrarErro('O desconto precisa estar entre 0 e 100%.', campoDesconto);

  // A conta: preço final = preço normal − (preço normal × desconto ÷ 100)
  // Math.round(... * 100) / 100 arredonda para centavos
  const precoFinal = Math.round(preco * (1 - desconto / 100) * 100) / 100;
  const economia = Math.round((preco - precoFinal) * 100) / 100;

  saidaFinal.textContent = formatoReal.format(precoFinal);

  if (desconto === 100) {
    saidaDetalhe.textContent = 'Desconto de 100%: o produto sai a R$ 0,00, como uma doação.';
  } else {
    saidaDetalhe.textContent = `De ${formatoReal.format(preco)} por ${formatoReal.format(precoFinal)}: economia de ${formatoReal.format(economia)}.`;
  }
}

// Recalcula a cada tecla digitada
campoPreco.addEventListener('input', calcular);
campoDesconto.addEventListener('input', calcular);
// O formulário não é enviado para lugar nenhum (é só demonstração)
document.getElementById('calcForm').addEventListener('submit', (evento) => evento.preventDefault());
calcular();
