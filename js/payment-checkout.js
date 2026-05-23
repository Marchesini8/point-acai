(function () {
  const moneyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const optionGroups = [
    {
      id: "coberturas",
      title: "Coberturas:",
      detail: "Escolha até 2 opções",
      max: 2,
      options: [
        "Cobertura Amora",
        "Cobertura Caramelo",
        "Cobertura Chocolate",
        "Cobertura Leite condensado",
        "Cobertura Maracujá",
        "Cobertura Mel",
        "Cobertura Menta",
        "Cobertura Morango",
      ],
    },
    {
      id: "frutas",
      title: "Frutas:",
      detail: "Escolha até 2 opções",
      max: 2,
      options: ["Abacaxi", "Banana", "Kiwi", "Manga", "Morango", "Uva"],
    },
    {
      id: "complementos",
      title: "Complementos:",
      detail: "Escolha até 4 opções",
      max: 4,
      options: [
        "Amendoin",
        "Aveia",
        "Castanha de caju",
        "Chocoball",
        "Confete",
        "Creme de banana",
        "Creme de mousse de maracujá",
        "Creme de morango",
        "Farinha de cereais",
        "Gotas de chocolate",
        "Granola",
        "Leite em pó",
        "Ovomaltine",
        "Paçoca",
        "Sucrilhos",
      ],
    },
    {
      id: "turbine",
      title: "Turbine seu açaí:",
      detail: "Escolha até 1 opção",
      max: 1,
      options: [
        "Bis (3 un)",
        "Chantilly",
        "Nutella",
        "01 bola de sorvete de creme",
        "Creme de Ninho",
        "Creme de Oreo",
        "KitKat",
      ],
      priceLabel: "Gratis no 1o pedido",
    },
  ];

  let selectedProduct = null;
  let selectedOrder = null;
  let checkoutTracked = false;
  let checkoutStatusTimer = null;
  const purchaseTrackedOrders = new Set();

  function getPixelParams(order) {
    const product = order?.product || selectedProduct || {};
    const value = order?.total || product.price || 0;

    return {
      content_name: product.title || "Point do Açaí",
      content_type: "product",
      currency: "BRL",
      value,
    };
  }

  function trackPixel(eventName, params = {}) {
    if (typeof window.fbq === "function") {
      window.fbq("track", eventName, params);
    }
  }

  function trackCustomPixel(eventName, params = {}) {
    if (typeof window.fbq === "function") {
      window.fbq("trackCustom", eventName, params);
    }
  }

  function parsePrice(text) {
    const matches = String(text || "").match(/\d+(?:\.\d{3})*,\d{2}/g);
    const value = matches ? matches[matches.length - 1] : "0,00";
    return Number(value.replace(/\./g, "").replace(",", ".")) || 0;
  }

  function getProductFromCard(link) {
    const title = link.querySelector("h3")?.textContent?.trim() || "Combo de Acai";
    const priceNode = link.querySelector(".preco b") || link.querySelector(".preco");
    const price = parsePrice(priceNode?.textContent);
    const imagePath = link.querySelector("img")?.getAttribute("src") || "";
    const image = imagePath ? new URL(imagePath, document.baseURI).href : "";
    const detail = link.querySelector(".texto > span:not([style])")?.textContent?.trim() || "9 Complementos Gratis";

    return {
      title,
      price,
      quantity: 1,
      image,
      detail,
      href: link.getAttribute("href") || "",
    };
  }

  function injectStyles() {
    if (document.querySelector("#acai-checkout-styles")) return;

    const style = document.createElement("style");
    style.id = "acai-checkout-styles";
    style.textContent = `
      @keyframes acaiModalIn {
        from {
          opacity: 0;
          transform: translateY(18px);
        }

        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes acaiScaleIn {
        from {
          opacity: 0;
          transform: translate(-50%, -48%) scale(0.96);
        }

        to {
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
      }

      @keyframes acaiOptionPop {
        0% {
          transform: scale(1);
        }

        50% {
          transform: scale(1.05);
        }

        100% {
          transform: scale(1);
        }
      }

      .acai-flow {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 9999;
      }

      .acai-flow.is-open {
        display: block;
      }

      .acai-flow.is-open .containerFinalizar {
        animation: acaiModalIn 0.28s ease both;
      }

      .acai-flow-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(18, 13, 24, 0.62);
      }

      .acai-flow-panel {
        position: absolute;
        inset: 0;
        overflow: auto;
        background: #fff;
      }

      .acai-flow-panel::before {
        content: "";
        position: sticky;
        top: 0;
        z-index: 3;
        display: block;
        height: 52px;
        background: #5b0e5c;
      }

      .acai-flow .containerFinalizar {
        width: min(100% - 24px, 760px);
        margin: 0 auto;
        padding-top: 0;
        padding-bottom: 96px;
      }

      .acai-flow-close {
        position: fixed;
        top: max(12px, env(safe-area-inset-top));
        left: max(18px, env(safe-area-inset-left));
        z-index: 5;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 38px;
        margin: 0;
        padding: 9px 14px;
        border-radius: 999px;
        background: #8b4595;
        color: #fff;
        box-shadow: 0 8px 18px rgba(59, 26, 68, 0.22);
        font-size: 12px;
        font-weight: 800;
        border: 0;
        cursor: pointer;
        transition: transform 0.18s ease, filter 0.18s ease;
      }

      .acai-flow-close:hover {
        filter: brightness(1.08);
        transform: translateX(-2px);
      }

      .acai-flow #detalhesProduto {
        margin-top: 0;
      }

      .acai-flow #detalhesProduto .info1,
      .acai-flow #detalhesProduto .info2 .tipo,
      .acai-flow #detalhesProduto .info3 {
        border: 1px solid #eaddeb;
        border-radius: 8px;
        background: #fff;
        box-shadow: 0 8px 22px rgba(59, 26, 68, 0.08);
        animation: acaiModalIn 0.3s ease both;
      }

      .acai-flow #detalhesProduto .info1 {
        display: flex;
        flex-direction: column;
        gap: 12px;
        align-items: center;
        margin-bottom: 12px;
        padding: 0 14px 12px;
        border: 0;
        background: transparent;
        box-shadow: none;
        text-align: center;
      }

      .acai-flow #detalhesProduto .info1 .fotoProduto,
      .acai-flow #detalhesProduto .info1 .fotoProduto figure {
        display: flex;
        justify-content: center;
        width: min(100%, 340px);
        height: auto;
        margin: 0;
      }

      .acai-flow #detalhesProduto .info1 .fotoProduto img {
        width: min(100%, 330px);
        height: auto;
        max-height: 330px;
        border-radius: 0;
        object-fit: contain;
      }

      .acai-flow #detalhesProduto .info1 .descricao {
        display: grid;
        justify-items: center;
        gap: 5px;
        min-width: 0;
        width: min(100%, 420px);
      }

      .acai-flow #detalhesProduto .info1 h3 {
        margin: 0;
        color: #4d4a50;
        font-size: 22px;
        line-height: 1.18;
      }

      .acai-flow #detalhesProduto .info1 .detalhe {
        color: #5d5261;
        font-size: 14px;
      }

      .acai-flow #detalhesProduto .info1 .preco {
        color: #077c22;
        font-size: 25px;
        font-weight: 900;
      }

      .acai-flow #detalhesProduto .info1 .estoque {
        color: #7b707f;
        font-size: 12px;
      }

      .acai-flow #detalhesProduto .info2 {
        display: grid;
        gap: 12px;
      }

      .acai-flow #detalhesProduto .info2 .tipo {
        overflow: hidden;
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }

      .acai-flow #detalhesProduto .info2 .tipo:hover {
        transform: translateY(-1px);
        box-shadow: 0 12px 26px rgba(59, 26, 68, 0.1);
      }

      .acai-flow #detalhesProduto .info2 .tipo .topo {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 14px;
        border-bottom: 1px solid #d6d0d8;
        background: linear-gradient(180deg, #d8d8d8, #cacaca);
      }

      .acai-flow #detalhesProduto .info2 h3 {
        margin: 0 0 4px;
        color: #2c2230;
        font-size: 17px;
        line-height: 1.2;
      }

      .acai-flow #detalhesProduto .info2 .tipo .topo .detalhe {
        color: #2f2932;
        font-size: 13px;
      }

      .acai-flow #detalhesProduto .info2 .tipo .topo .col2 {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 8px;
      }

      .acai-flow #detalhesProduto .info2 .tipo .topo .col2 .escolhidos {
        min-width: 42px;
        padding: 5px 8px;
        border-radius: 6px;
        background: #050505;
        color: #fff;
        font-size: 12px;
        font-weight: 800;
        text-align: center;
      }

      .acai-flow #detalhesProduto .info2 .tipo .topo .col2 i {
        color: #077c22;
      }

      .acai-flow #detalhesProduto .info2 .opcoes {
        border-bottom: 1px solid #f2edf3;
      }

      .acai-flow #detalhesProduto .info2 .opcoes:last-of-type {
        border-bottom: 0;
      }

      .acai-flow #detalhesProduto .info2 .opcoes .desc {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        min-height: 58px;
        padding: 11px 14px;
      }

      .acai-flow #detalhesProduto .info2 .opcoes .nome {
        display: grid;
        gap: 3px;
        min-width: 0;
        color: #56515a;
        font-size: 16px;
        font-weight: 800;
      }

      .acai-flow #detalhesProduto .info2 .opcoes .nome .preco {
        color: #077c22;
        font-size: 12px;
        font-weight: 800;
      }

      .acai-flow .qtdeProdutoOpcao,
      .acai-flow .qtdeProduto {
        display: inline-grid;
        grid-template-columns: 40px 42px 40px;
        align-items: center;
        flex: 0 0 122px;
        width: 122px !important;
        min-width: 122px;
        border: 2px solid #dddddd;
        border-radius: 999px;
        overflow: hidden;
        background: #fff;
        box-shadow: inset 0 0 0 1px #f3f3f3;
        transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
      }

      .acai-flow .qtdeProdutoOpcao.selecionado {
        border-color: #5b0e5c;
        box-shadow: 0 0 0 2px rgba(91, 14, 92, 0.12);
        animation: acaiOptionPop 0.18s ease;
      }

      .acai-flow .qtdeProdutoOpcao button,
      .acai-flow .qtdeProduto button {
        display: grid;
        width: 40px !important;
        height: 34px !important;
        place-items: center;
        border: 0;
        background: #fff;
        color: #77727b;
        cursor: pointer;
        font-size: 15px;
        font-weight: 900;
        transition: background 0.16s ease, color 0.16s ease, transform 0.16s ease;
      }

      .acai-flow .qtdeProdutoOpcao button:hover,
      .acai-flow .qtdeProduto button:hover {
        background: #5b0e5c;
        color: #fff;
      }

      .acai-flow .qtdeProdutoOpcao button:active,
      .acai-flow .qtdeProduto button:active {
        transform: scale(0.9);
      }

      .acai-flow .qtdeProdutoOpcao input,
      .acai-flow .qtdeProduto input {
        width: 42px !important;
        height: 34px !important;
        border: 0;
        background: #fff;
        color: #77727b;
        font-weight: 800;
        text-align: center;
      }

      .acai-flow #detalhesProduto .info2 > label {
        margin: 8px 2px 0;
        color: #33243a;
        font-size: 14px;
        font-weight: 800;
      }

      .acai-flow #detalhesProduto .info2 > input.observacao {
        width: 100%;
        min-height: 46px;
        border: 1px solid #eaddeb;
        border-radius: 8px;
        background: #fff;
        color: #33243a;
        padding: 12px;
      }

      .acai-flow #detalhesProduto .info2 > em {
        color: #7a6d7e;
        font-size: 12px;
        text-align: right;
      }

      .acai-flow #detalhesProduto .info3 {
        position: sticky;
        bottom: 0;
        z-index: 2;
        display: grid;
        grid-template-columns: auto minmax(88px, 1fr) minmax(160px, auto);
        gap: 12px;
        align-items: center;
        margin-top: 14px;
        padding: 12px;
        border-color: #fff;
        border-radius: 0;
        background: #fff;
        box-shadow: 0 -10px 26px rgba(59, 26, 68, 0.12);
      }

      .acai-flow #detalhesProduto .info3 #precoProduto {
        color: #077c22;
        font-size: 20px;
        font-weight: 900;
        text-align: center;
      }

      .acai-flow #detalhesProduto .info3 .adicionarProduto {
        width: 100%;
        min-height: 44px;
        margin: 0;
        border-radius: 8px;
        background: #5b0e5c;
        color: #fff;
        font-weight: 900;
        transition: transform 0.18s ease, filter 0.18s ease;
      }

      .acai-flow #detalhesProduto .info3 .adicionarProduto:hover {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      .acai-flow .tipo-limite {
        color: #9b1c1c;
        display: none;
        font-size: 12px;
        font-weight: 700;
        padding: 8px 12px 0;
      }

      .acai-flow .tipo-limite.is-visible {
        display: block;
      }

      .pix-checkout-modal {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 10000;
      }

      .pix-checkout-modal.is-open {
        display: block;
      }

      .pix-checkout-modal.is-open .pix-checkout-panel {
        animation: acaiScaleIn 0.24s ease both;
      }

      .pix-checkout-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(18, 13, 24, 0.62);
      }

      .pix-checkout-panel {
        position: absolute;
        left: 50%;
        top: 50%;
        width: min(92vw, 460px);
        max-height: 92vh;
        overflow: auto;
        transform: translate(-50%, -50%);
        border-radius: 8px;
        background: #fff;
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
        padding: 22px;
      }

      .pix-checkout-close {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 34px;
        height: 34px;
        border: 0;
        border-radius: 50%;
        background: #f0edf2;
        color: #211627;
        font-size: 18px;
        cursor: pointer;
      }

      .pix-checkout-back {
        position: fixed;
        top: max(12px, env(safe-area-inset-top));
        left: max(18px, env(safe-area-inset-left));
        z-index: 5;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 38px;
        padding: 9px 14px;
        border: 0;
        border-radius: 999px;
        background: #8b4595;
        color: #fff;
        box-shadow: 0 8px 18px rgba(59, 26, 68, 0.22);
        cursor: pointer;
        font-size: 12px;
        font-weight: 800;
      }

      .pix-checkout-header span {
        color: #077c22;
        font-size: 13px;
        font-weight: 700;
        text-transform: uppercase;
      }

      .pix-checkout-header h2 {
        margin: 6px 42px 4px 0;
        color: #5b0e5c;
        font-size: 24px;
      }

      .pix-checkout-header p,
      .pix-checkout-order {
        margin: 0 0 16px;
        color: #4d4352;
        line-height: 1.45;
      }

      .pix-checkout-order {
        border: 1px solid #eadfeb;
        border-radius: 8px;
        background: #faf7fb;
        font-size: 13px;
        padding: 12px;
      }

      .pix-checkout-form {
        display: grid;
        gap: 12px;
      }

      .pix-checkout-form label {
        display: grid;
        gap: 6px;
        color: #33213b;
        font-size: 13px;
        font-weight: 700;
      }

      .pix-checkout-form input,
      .pix-checkout-result textarea {
        width: 100%;
        border: 1px solid #d8ccd9;
        border-radius: 8px;
        font: inherit;
        padding: 12px;
      }

      .pix-checkout-submit,
      #pix-checkout-copy {
        width: 100%;
        border: 0;
        border-radius: 8px;
        background: #5b0e5c;
        color: #fff;
        cursor: pointer;
        font-weight: 800;
        padding: 13px 16px;
        transition: transform 0.18s ease, filter 0.18s ease;
      }

      .pix-checkout-submit:hover,
      #pix-checkout-copy:hover {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      .pix-checkout-submit:disabled {
        cursor: wait;
        opacity: 0.75;
      }

      .pix-checkout-feedback {
        min-height: 20px;
        margin-top: 12px;
        color: #9b1c1c;
        font-size: 14px;
      }

      .pix-checkout-result {
        display: none;
        gap: 12px;
        margin-top: 14px;
      }

      .pix-checkout-result.is-open {
        display: grid;
      }

      #pix-checkout-qr {
        display: none;
        width: 190px;
        max-width: 100%;
        margin: 0 auto;
      }

      #pix-checkout-qr.is-visible {
        display: block;
      }

      .pix-checkout-result textarea {
        min-height: 92px;
        resize: vertical;
        font-size: 12px;
      }

      .pix-checkout-modal.checkout-full {
        background: #eef2f8;
      }

      .pix-checkout-modal.checkout-full .pix-checkout-backdrop {
        display: none;
      }

      .pix-checkout-modal.checkout-full .pix-checkout-panel {
        position: absolute;
        inset: 0;
        width: 100%;
        max-height: none;
        min-height: 100%;
        transform: none;
        border-radius: 0;
        background: #eef2f8;
        box-shadow: none;
        padding: 64px 22px 42px;
      }

      .pix-checkout-modal.checkout-full.is-open .pix-checkout-panel {
        animation: acaiModalIn 0.24s ease both;
      }

      .pix-checkout-close {
        z-index: 4;
      }

      .checkout-layout {
        display: grid;
        grid-template-columns: minmax(280px, 1fr) minmax(360px, 450px);
        gap: clamp(24px, 8vw, 110px);
        align-items: start;
        width: min(100%, 1120px);
        margin: 0 auto;
      }

      .checkout-summary-card {
        display: grid;
        gap: 18px;
        align-self: center;
        padding: 28px 0;
      }

      .checkout-product-row {
        display: grid;
        grid-template-columns: 84px minmax(0, 1fr) auto;
        gap: 12px;
        align-items: center;
      }

      .checkout-product-row img {
        width: 80px;
        height: 80px;
        border: 1px solid #d6deea;
        border-radius: 12px;
        object-fit: cover;
        background: #fff;
      }

      .checkout-product-title {
        color: #050814;
        font-weight: 800;
      }

      .checkout-product-detail {
        color: #526d91;
        font-size: 14px;
      }

      .checkout-mini-qty {
        display: inline-grid;
        grid-template-columns: 28px 28px 28px;
        align-items: center;
        text-align: center;
        color: #050814;
        font-weight: 800;
      }

      .checkout-mini-qty span:first-child {
        color: #f30b18;
      }

      .checkout-mini-qty span:last-child {
        color: #069852;
      }

      .checkout-line {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        border-top: 1px solid #d7dfeb;
        padding-top: 18px;
        color: #385579;
        font-size: 14px;
      }

      .checkout-total {
        color: #050814;
        font-size: 16px;
      }

      .checkout-total strong {
        font-size: 18px;
      }

      .checkout-forms {
        display: grid;
        gap: 16px;
      }

      .checkout-card {
        border-radius: 14px;
        background: #fff;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
        padding: 24px;
      }

      .checkout-card h3,
      .checkout-payment-card h3 {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 0 0 18px;
        color: #071124;
        font-size: 22px;
      }

      .checkout-step-icon {
        display: inline-grid;
        width: 32px;
        height: 32px;
        place-items: center;
        border-radius: 50%;
        background: #f30b18;
        color: #fff;
        font-size: 15px;
        font-weight: 900;
      }

      .pix-checkout-form {
        display: grid;
        gap: 16px;
      }

      .checkout-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px 16px;
      }

      .checkout-field {
        display: grid;
        gap: 7px;
        color: #050814;
        font-size: 14px;
        font-weight: 700;
      }

      .checkout-field.checkout-wide {
        grid-column: 1 / -1;
      }

      .pix-checkout-form input,
      .pix-checkout-form select,
      .pix-checkout-result textarea {
        width: 100%;
        min-height: 48px;
        border: 1px solid #cfdae8;
        border-radius: 12px;
        background: #fff;
        color: #071124;
        font: inherit;
        padding: 12px;
      }

      .checkout-checkbox {
        display: flex;
        grid-column: 1 / -1;
        align-items: center;
        gap: 8px;
        color: #050814;
        font-size: 14px;
      }

      .checkout-checkbox input {
        width: 17px;
        min-height: 17px;
        accent-color: #f30b18;
      }

      .checkout-payment-card {
        border-radius: 14px;
        background: #fff;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
        padding: 24px;
      }

      .checkout-payment-option {
        display: grid;
        grid-template-columns: 56px minmax(0, 1fr) 28px;
        gap: 16px;
        align-items: center;
        border-bottom: 1px solid #d7dfeb;
        padding: 0 0 18px;
      }

      .checkout-payment-option img {
        width: 56px;
        height: 56px;
        border: 1px solid #d7dfeb;
        border-radius: 50%;
        object-fit: contain;
        padding: 12px;
      }

      .checkout-payment-option strong {
        display: block;
        color: #050814;
        font-size: 15px;
      }

      .checkout-payment-option span {
        color: #526d91;
        font-size: 14px;
      }

      .checkout-check {
        display: grid;
        width: 24px;
        height: 24px;
        place-items: center;
        border-radius: 50%;
        background: #f30b18;
        color: #fff;
        font-weight: 900;
      }

      .pix-checkout-submit {
        margin-top: 18px;
        min-height: 52px;
        border-radius: 12px;
        background: #f30b18;
        font-size: 15px;
      }

      .pix-checkout-result {
        border-top: 1px solid #d7dfeb;
        padding-top: 18px;
      }

      #pix-checkout-qr {
        width: 220px;
        border: 1px solid #d7dfeb;
        border-radius: 12px;
        padding: 10px;
        background: #fff;
      }

      @media (max-width: 620px) {
        .acai-flow .containerFinalizar {
          width: 100%;
        }

        .acai-flow #detalhesProduto .info1 {
          padding: 0 18px 14px;
        }

        .acai-flow #detalhesProduto .info1 .fotoProduto,
        .acai-flow #detalhesProduto .info1 .fotoProduto figure {
          width: min(100%, 320px);
        }

        .acai-flow #detalhesProduto .info1 .fotoProduto img {
          width: min(100%, 318px);
          max-height: 318px;
        }

        .acai-flow #detalhesProduto .info1 h3 {
          font-size: 18px;
        }

        .acai-flow #detalhesProduto .info3 {
          grid-template-columns: auto 1fr;
        }

        .acai-flow #detalhesProduto .info2 .opcoes .desc {
          align-items: center !important;
        }

        .acai-flow .qtdeProdutoOpcao {
          flex-basis: 112px;
          width: 112px !important;
          min-width: 112px;
          grid-template-columns: 36px 40px 36px;
        }

        .acai-flow .qtdeProdutoOpcao button {
          width: 36px !important;
        }

        .acai-flow .qtdeProdutoOpcao input {
          width: 40px !important;
        }

        .acai-flow #detalhesProduto .info3 .adicionarProduto {
          grid-column: 1 / -1;
        }

        .pix-checkout-panel {
          padding: 18px;
        }

        .pix-checkout-modal.checkout-full .pix-checkout-panel {
          padding: 18px 12px 28px;
        }

        .checkout-layout {
          grid-template-columns: 1fr;
          gap: 16px;
        }

        .checkout-summary-card {
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
          padding: 14px;
        }

        .checkout-product-row {
          grid-template-columns: 70px minmax(0, 1fr) auto;
        }

        .checkout-product-row img {
          width: 68px;
          height: 68px;
        }

        .checkout-card,
        .checkout-payment-card {
          padding: 18px;
        }

        .checkout-card h3,
        .checkout-payment-card h3 {
          font-size: 20px;
        }

        .checkout-grid {
          grid-template-columns: 1fr;
        }

        .checkout-field.checkout-wide,
        .checkout-checkbox {
          grid-column: auto;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function renderOption(option, group) {
    const optionId = `${group.id}-${option}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    return `
      <div class="opcoes">
        <div class="desc" style="width: 100%; flex-direction: row; align-items: center;">
          <span class="nome">
            <b>${option}</b>
            <span class="detalheOpcao" style="padding-right:10px"></span>
            <span class="preco">${group.priceLabel || ""}<span style="display:none;">0.00</span></span>
          </span>
          <div class="qtdeProdutoOpcao" data-option="${option}">
            <button class="removerQtdeOpcao" type="button" onclick="window.acaiOptionButton(event, this, -1)" aria-label="Remover ${option}">
              <span aria-hidden="true">−</span>
            </button>
            <input id="${optionId}" class="qtdeOpcao" type="text" value="0" min="0" size="3" disabled>
            <button class="adicionarQtdeOpcao" type="button" onclick="window.acaiOptionButton(event, this, 1)" aria-label="Adicionar ${option}">
              <span aria-hidden="true">+</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderGroup(group) {
    return `
      <div id="${group.id}" class="tipo" data-maximo="${group.max}">
        <div class="topo">
          <div>
            <h3>${group.title}</h3>
            <span class="detalhe">${group.detail}</span>
          </div>
          <div class="col2">
            <span class="escolhidos"><span>0</span>/${group.max}</span>
            <i class="fa-solid fa-circle-check" style="display: inline"></i>
          </div>
        </div>
        ${group.options.map((option) => renderOption(option, group)).join("")}
        <div class="tipo-limite">Voce ja escolheu o limite deste grupo.</div>
      </div>
    `;
  }

  function ensureProductFlow() {
    if (document.querySelector("#acai-product-flow")) return;

    const flow = document.createElement("div");
    flow.id = "acai-product-flow";
    flow.className = "acai-flow";
    flow.setAttribute("aria-hidden", "true");
    flow.innerHTML = `
      <div class="acai-flow-backdrop" data-close-acai-flow></div>
      <section class="acai-flow-panel" role="dialog" aria-modal="true" aria-labelledby="acai-product-title">
        <div class="container containerFinalizar">
          <button class="voltar acai-flow-close" type="button" data-close-acai-flow>
            <i class="fa-solid fa-chevron-left"></i> VOLTAR
          </button>
          <div id="detalhesProduto">
            <div class="info1">
              <div class="somarAoPreco" style="display:none">s</div>
              <div class="fotoProduto">
                <figure>
                  <img id="acai-product-image" src="" width="300" height="300" alt="">
                </figure>
              </div>
              <div class="descricao">
                <h3 id="acai-product-title"></h3>
                <span class="detalhe" id="acai-product-detail"></span>
                <span class="preco" id="acai-product-price"></span>
                <span class="estoque"><i class="fa-solid fa-circle-down"></i> combos disponiveis hoje</span>
              </div>
            </div>
            <div class="info2">
              ${optionGroups.map(renderGroup).join("")}
              <label>Adicionar algum detalhe?</label>
              <input class="observacao" type="text" name="observacao" placeholder="Escreva o detalhe aqui ..." maxlength="140">
              <em><span>0</span>/140</em>
            </div>
            <div class="info3">
              <div class="qtdeProduto">
                <button class="removerQtde" type="button" onclick="window.acaiQuantityButton(event, -1)" aria-label="Remover"><span aria-hidden="true">−</span></button>
                <input class="qtde" type="text" value="1" min="1" max="20" size="3" disabled>
                <button class="adicionarQtde" type="button" onclick="window.acaiQuantityButton(event, 1)" aria-label="Adicionar"><span aria-hidden="true">+</span></button>
              </div>
              <div id="precoProduto">R$ 0,00</div>
              <span class="precoProduto" style="display:none">0</span>
              <button class="btn adicionarProduto" type="button" id="acai-finalizar-complementos" onclick="window.acaiFinalizeButton(event)">FINALIZAR PEDIDO</button>
            </div>
          </div>
        </div>
      </section>
    `;

    document.body.appendChild(flow);
  }

  function resetProductFlow() {
    document.querySelectorAll("#acai-product-flow .qtdeOpcao").forEach((input) => {
      input.value = "0";
    });
    document.querySelectorAll("#acai-product-flow .qtdeProdutoOpcao").forEach((control) => {
      control.classList.remove("selecionado");
    });
    document.querySelectorAll("#acai-product-flow .tipo").forEach(updateGroupCount);
    const quantity = document.querySelector("#acai-product-flow .qtde");
    const observation = document.querySelector("#acai-product-flow .observacao");
    const counter = document.querySelector("#acai-product-flow .info2 em span");
    if (quantity) quantity.value = "1";
    if (observation) observation.value = "";
    if (counter) counter.textContent = "0";
  }

  function openProductFlow(product) {
    selectedProduct = product;
    injectStyles();
    ensureProductFlow();
    resetProductFlow();

    document.querySelector("#acai-product-image").src = product.image;
    document.querySelector("#acai-product-image").alt = product.title;
    document.querySelector("#acai-product-title").textContent = product.title;
    document.querySelector("#acai-product-detail").textContent = product.detail;
    document.querySelector("#acai-product-price").innerHTML = `${moneyFormatter.format(product.price)}<span style="display:none;">${product.price.toFixed(2)}</span>`;

    updateTotal();

    const flow = document.querySelector("#acai-product-flow");
    flow.classList.add("is-open");
    flow.setAttribute("aria-hidden", "false");
    const panel = flow.querySelector(".acai-flow-panel");
    if (panel) panel.scrollTop = 0;
    document.body.style.overflow = "hidden";
    trackPixel("ViewContent", getPixelParams({ product, total: product.price }));
  }

  function closeProductFlow() {
    const flow = document.querySelector("#acai-product-flow");
    if (!flow) return;

    flow.classList.remove("is-open");
    flow.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function updateGroupCount(group) {
    const total = Array.from(group.querySelectorAll(".qtdeOpcao")).reduce((sum, input) => {
      return sum + Number(input.value || 0);
    }, 0);
    const count = group.querySelector(".escolhidos span");
    const limit = group.querySelector(".tipo-limite");
    if (count) count.textContent = String(total);
    if (limit) limit.classList.remove("is-visible");
    return total;
  }

  function updateTotal() {
    if (!selectedProduct) return;
    const quantity = Number(document.querySelector("#acai-product-flow .qtde")?.value || 1);
    const total = selectedProduct.price * quantity;
    document.querySelector("#acai-product-flow #precoProduto").textContent = moneyFormatter.format(total);
    document.querySelector("#acai-product-flow .precoProduto").textContent = String(selectedProduct.price);
  }

  function changeOption(button, direction) {
    const group = button.closest(".tipo");
    const control = button.closest(".qtdeProdutoOpcao");
    const input = control?.querySelector(".qtdeOpcao");
    if (!group || !control || !input) return;

    const max = Number(group.dataset.maximo || 0);
    const currentGroupTotal = updateGroupCount(group);
    const current = Number(input.value || 0);
    const next = Math.max(0, current + direction);
    const limit = group.querySelector(".tipo-limite");

    if (direction > 0 && currentGroupTotal >= max) {
      if (limit) limit.classList.add("is-visible");
      return;
    }

    input.value = String(next);
    control.classList.toggle("selecionado", next > 0);
    updateGroupCount(group);
  }

  function changeQuantity(direction) {
    const input = document.querySelector("#acai-product-flow .qtde");
    if (!input) return;

    const min = Number(input.getAttribute("min") || 1);
    const max = Number(input.getAttribute("max") || 20);
    const next = Math.min(max, Math.max(min, Number(input.value || 1) + direction));
    input.value = String(next);
    updateTotal();
  }

  window.acaiOptionButton = function (event, button, direction) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }

    changeOption(button, direction);
    return false;
  };

  window.acaiQuantityButton = function (event, direction) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }

    changeQuantity(direction);
    return false;
  };

  window.acaiFinalizeButton = function (event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }

    askDeliveryTime(collectOrder());
    return false;
  };

  function collectOrder() {
    const groups = {};
    document.querySelectorAll("#acai-product-flow .tipo").forEach((group) => {
      const title = group.querySelector("h3")?.textContent?.replace(":", "").trim() || "Complementos";
      const selected = [];

      group.querySelectorAll(".qtdeProdutoOpcao").forEach((control) => {
        const qty = Number(control.querySelector(".qtdeOpcao")?.value || 0);
        if (qty > 0) {
          selected.push({
            name: control.dataset.option,
            quantity: qty,
          });
        }
      });

      if (selected.length) {
        groups[title] = selected;
      }
    });

    const quantity = Number(document.querySelector("#acai-product-flow .qtde")?.value || 1);
    const observation = document.querySelector("#acai-product-flow .observacao")?.value.trim() || "";

    return {
      product: selectedProduct,
      quantity,
      groups,
      observation,
      total: selectedProduct.price * quantity,
    };
  }

  function formatOrderDetails(order) {
    const lines = Object.entries(order.groups).map(([groupName, options]) => {
      const items = options.map((item) => `${item.quantity}x ${item.name}`).join(", ");
      return `<strong>${groupName}:</strong> ${items}`;
    });

    if (order.observation) {
      lines.push(`<strong>Obs.:</strong> ${order.observation}`);
    }

    return lines.length ? lines.join("<br>") : "Sem complementos selecionados.";
  }

  function onlyDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function formatCpf(value) {
    const digits = onlyDigits(value).slice(0, 11);
    return digits
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }

  function formatPhone(value) {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 2) return digits ? `(${digits}` : "";
    if (digits.length <= 6) return digits.replace(/^(\d{2})(\d+)/, "($1) $2");
    if (digits.length <= 10) return digits.replace(/^(\d{2})(\d{4})(\d+)/, "($1) $2-$3");
    return digits.replace(/^(\d{2})(\d{5})(\d+)/, "($1) $2-$3");
  }

  function formatCep(value) {
    return onlyDigits(value).slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");
  }

  async function fillAddressFromCep(value) {
    const cep = onlyDigits(value);
    if (cep.length !== 8) return;

    const form = document.querySelector("#pix-checkout-form");
    if (!form) return;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const address = await response.json();
      if (address.erro) return;

      const street = form.querySelector('[name="address"]');
      const city = form.querySelector('[name="city"]');
      const state = form.querySelector('[name="state"]');
      const neighborhood = form.querySelector('[name="neighborhood"]');

      if (street && address.logradouro) street.value = address.logradouro;
      if (neighborhood && address.bairro) neighborhood.value = address.bairro;
      if (city && address.localidade) city.value = address.localidade;
      if (state && address.uf) state.value = address.uf;
    } catch (error) {
      console.warn("Nao foi possivel consultar o CEP.", error);
    }
  }

  function ensureCheckoutModal() {
    if (document.querySelector("#pix-checkout-modal")) return;

    const modal = document.createElement("div");
    modal.id = "pix-checkout-modal";
    modal.className = "pix-checkout-modal checkout-full";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="pix-checkout-backdrop" data-close-pix-checkout></div>
      <section class="pix-checkout-panel" role="dialog" aria-modal="true" aria-labelledby="pix-checkout-title">
        <button class="pix-checkout-back" type="button" data-back-pix-checkout>
          <i class="fa-solid fa-chevron-left"></i> VOLTAR
        </button>
        <button class="pix-checkout-close" type="button" data-close-pix-checkout aria-label="Fechar">x</button>
        <form id="pix-checkout-form" class="pix-checkout-form">
          <div class="checkout-layout">
            <aside class="checkout-summary-card" aria-label="Resumo do pedido">
              <div class="checkout-product-row">
                <img id="checkout-product-image" src="" alt="">
                <div>
                  <div id="pix-checkout-summary" class="checkout-product-title"></div>
                  <div class="checkout-product-detail">9 Complementos Grátis</div>
                </div>
                <div class="checkout-mini-qty" aria-label="Quantidade">
                  <span>−</span>
                  <strong id="checkout-product-quantity">1</strong>
                  <span>+</span>
                </div>
              </div>
              <div id="pix-checkout-order" class="pix-checkout-order"></div>
              <div class="checkout-line">
                <span>Frete:</span>
                <strong>Grátis</strong>
              </div>
              <div class="checkout-line checkout-total">
                <span>Total</span>
                <strong id="checkout-product-total">R$ 0,00</strong>
              </div>
            </aside>

            <div class="checkout-forms">
              <section class="checkout-card">
                <h3 id="pix-checkout-title"><span class="checkout-step-icon">1</span> Identificação</h3>
                <div class="checkout-grid">
                  <label class="checkout-field checkout-wide">
                    Nome completo
                    <input name="name" autocomplete="name" placeholder="Nome e sobrenome" required>
                  </label>
                  <label class="checkout-field">
                    Telefone
                    <input name="phone" inputmode="tel" autocomplete="tel" placeholder="(85) 9 9999-9999" maxlength="15" required>
                  </label>
                  <label class="checkout-field">
                    CPF
                    <input name="document" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" maxlength="14" required>
                  </label>
                  <label class="checkout-field checkout-wide">
                    E-mail
                    <input name="email" type="email" autocomplete="email" placeholder="voce@email.com" required>
                  </label>
                </div>
              </section>

              <section class="checkout-card">
                <h3><span class="checkout-step-icon">2</span> Endereço</h3>
                <div class="checkout-grid">
                  <label class="checkout-field">
                    CEP
                    <input name="zip_code" inputmode="numeric" autocomplete="postal-code" placeholder="00000-000" maxlength="9" required>
                  </label>
                  <label class="checkout-field">
                    Nº da residência
                    <input name="number" autocomplete="address-line2" placeholder="Número" required>
                  </label>
                  <label class="checkout-checkbox">
                    <input name="no_number" type="checkbox">
                    Meu endereço não possui número
                  </label>
                  <label class="checkout-field">
                    Rua
                    <input name="address" autocomplete="address-line1" placeholder="Rua" required>
                  </label>
                  <label class="checkout-field">
                    Cidade
                    <input name="city" autocomplete="address-level2" placeholder="Cidade" required>
                  </label>
                  <label class="checkout-field">
                    Estado
                    <select name="state" autocomplete="address-level1" required>
                      <option value="">Estado</option>
                      <option value="AC">AC</option><option value="AL">AL</option><option value="AP">AP</option>
                      <option value="AM">AM</option><option value="BA">BA</option><option value="CE">CE</option>
                      <option value="DF">DF</option><option value="ES">ES</option><option value="GO">GO</option>
                      <option value="MA">MA</option><option value="MT">MT</option><option value="MS">MS</option>
                      <option value="MG">MG</option><option value="PA">PA</option><option value="PB">PB</option>
                      <option value="PR">PR</option><option value="PE">PE</option><option value="PI">PI</option>
                      <option value="RJ">RJ</option><option value="RN">RN</option><option value="RS">RS</option>
                      <option value="RO">RO</option><option value="RR">RR</option><option value="SC">SC</option>
                      <option value="SP">SP</option><option value="SE">SE</option><option value="TO">TO</option>
                    </select>
                  </label>
                  <label class="checkout-field">
                    Complemento
                    <input name="complement" autocomplete="address-line3" placeholder="Complemento (opcional)">
                  </label>
                  <label class="checkout-field checkout-wide">
                    Bairro
                    <input name="neighborhood" placeholder="Bairro" required>
                  </label>
                </div>
              </section>

              <section class="checkout-payment-card">
                <h3>Escolha um método de pagamento...</h3>
                <div class="checkout-payment-option">
                  <img src="images/pix.png" alt="Pix">
                  <div>
                    <strong>Pagamento via Pix</strong>
                    <span>Aprovação imediata.</span>
                  </div>
                  <span class="checkout-check">✓</span>
                </div>
                <button class="pix-checkout-submit" type="button" onclick="window.acaiPayButton(event)">Pagar pedido</button>
                <div id="pix-checkout-feedback" class="pix-checkout-feedback" role="status"></div>
                <div id="pix-checkout-result" class="pix-checkout-result" aria-hidden="true">
                  <img id="pix-checkout-qr" alt="QR Code Pix">
                  <textarea id="pix-checkout-code" readonly></textarea>
                  <button id="pix-checkout-copy" type="button">Copiar código Pix</button>
                </div>
              </section>
            </div>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(modal);
  }

  function openCheckout(order) {
    selectedOrder = order;
    ensureCheckoutModal();

    const modal = document.querySelector("#pix-checkout-modal");
    const summary = document.querySelector("#pix-checkout-summary");
    const orderBox = document.querySelector("#pix-checkout-order");
    const checkoutImage = document.querySelector("#checkout-product-image");
    const checkoutQuantity = document.querySelector("#checkout-product-quantity");
    const checkoutTotal = document.querySelector("#checkout-product-total");
    const result = document.querySelector("#pix-checkout-result");
    const feedback = document.querySelector("#pix-checkout-feedback");
    const code = document.querySelector("#pix-checkout-code");
    const qr = document.querySelector("#pix-checkout-qr");

    summary.textContent = order.product.title;
    checkoutImage.src = order.product.image;
    checkoutImage.alt = order.product.title;
    checkoutQuantity.textContent = String(order.quantity);
    checkoutTotal.textContent = moneyFormatter.format(order.total);
    orderBox.innerHTML = formatOrderDetails(order);
    feedback.textContent = "";
    code.value = "";
    qr.removeAttribute("src");
    qr.classList.remove("is-visible");
    result.classList.remove("is-open");
    result.setAttribute("aria-hidden", "true");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (!checkoutTracked) {
      trackPixel("InitiateCheckout", getPixelParams(order));
      checkoutTracked = true;
    }

    const city = document.querySelector("#localCidade")?.textContent?.trim();
    const state = document.querySelector("#localEstado")?.textContent?.trim();
    const cityInput = document.querySelector("#pix-checkout-form [name='city']");
    const stateSelect = document.querySelector("#pix-checkout-form [name='state']");
    if (cityInput && city && city !== "Local Desconhecido") cityInput.value = city;
    if (stateSelect && state && state !== "Local Desconhecido") stateSelect.value = state;
  }

  function closeCheckout() {
    const modal = document.querySelector("#pix-checkout-modal");
    if (!modal) return;

    window.clearInterval(checkoutStatusTimer);
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector("#acai-product-flow.is-open")) {
      document.body.style.overflow = "";
    }
  }

  function backToProductFlow() {
    closeCheckout();
    const flow = document.querySelector("#acai-product-flow");
    if (!flow) return;

    flow.classList.add("is-open");
    flow.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  async function submitCheckoutForm(form) {
    if (!form || !selectedOrder) return;

    if (typeof form.reportValidity === "function" && !form.reportValidity()) {
      return;
    }

    const submitButton = form.querySelector(".pix-checkout-submit");
    const feedback = document.querySelector("#pix-checkout-feedback");
    const result = document.querySelector("#pix-checkout-result");
    const code = document.querySelector("#pix-checkout-code");
    const qr = document.querySelector("#pix-checkout-qr");
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    submitButton.disabled = true;
    submitButton.textContent = "Gerando Pix...";
    feedback.textContent = "";
    result.classList.remove("is-open");
    result.setAttribute("aria-hidden", "true");

    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [
            {
              title: selectedOrder.product.title,
              price: selectedOrder.product.price,
              quantity: selectedOrder.quantity,
              image: selectedOrder.product.image,
              complements: selectedOrder.groups,
              observation: selectedOrder.observation,
            },
          ],
          customer: {
            name: payload.name,
            email: payload.email,
            document: onlyDigits(payload.document),
            phone: onlyDigits(payload.phone),
          },
          delivery: {
            address: payload.address,
            number: payload.no_number ? "S/N" : payload.number,
            complement: payload.complement,
            neighborhood: payload.neighborhood,
            city: payload.city,
            state: payload.state,
            zip_code: onlyDigits(payload.zip_code),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Nao foi possivel gerar o Pix.");
      }

      code.value = data.pix_code || "";
      if (data.pix_base64) {
        qr.src = data.pix_base64.startsWith("data:")
          ? data.pix_base64
          : `data:image/png;base64,${data.pix_base64}`;
        qr.classList.add("is-visible");
      } else if (data.pix_code) {
        qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data.pix_code)}`;
        qr.classList.add("is-visible");
      }

      result.classList.add("is-open");
      result.setAttribute("aria-hidden", "false");
      trackPixel("AddPaymentInfo", getPixelParams(selectedOrder));
      feedback.style.color = "#077c22";
      feedback.textContent = data.transaction_hash
        ? "Pix gerado. Pague pelo QR Code ou copie o código. Vamos confirmar automaticamente."
        : "Pix gerado. Pague pelo QR Code ou copie o código.";

      if (data.transaction_hash) {
        startPaymentStatusPolling(data.transaction_hash);
      }
    } catch (error) {
      feedback.style.color = "#9b1c1c";
      feedback.textContent = error.message;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Pagar pedido";
    }
  }

  async function submitCheckout(event) {
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    await submitCheckoutForm(event.currentTarget);
  }

  window.acaiPayButton = async function (event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }

    const form = document.querySelector("#pix-checkout-form");
    await submitCheckoutForm(form);
    return false;
  };

  async function copyPixCode() {
    const code = document.querySelector("#pix-checkout-code")?.value || "";
    const button = document.querySelector("#pix-checkout-copy");
    if (!code || !button) return;

    try {
      await navigator.clipboard.writeText(code);
    } catch (error) {
      const field = document.querySelector("#pix-checkout-code");
      field.select();
      document.execCommand("copy");
    }

    button.textContent = "Código copiado";
    window.setTimeout(() => {
      button.textContent = "Copiar código Pix";
    }, 1600);
  }

  async function checkPaymentStatus(transactionHash) {
    if (!transactionHash) return;

    const feedback = document.querySelector("#pix-checkout-feedback");
    const response = await fetch(`/api/payments/status/${encodeURIComponent(transactionHash)}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Não foi possível consultar o pagamento.");
    }

    if (data.isPaid || data.status === "paid" || data.status === "approved") {
      window.clearInterval(checkoutStatusTimer);
      if (!purchaseTrackedOrders.has(transactionHash)) {
        trackPixel("Purchase", getPixelParams(selectedOrder));
        purchaseTrackedOrders.add(transactionHash);
      }
      if (feedback) {
        feedback.style.color = "#077c22";
        feedback.textContent = "Pagamento confirmado. Pedido recebido!";
      }
      return;
    }

    if (feedback) {
      feedback.style.color = "#526d91";
      feedback.textContent = "Aguardando confirmação do Pix.";
    }
  }

  function startPaymentStatusPolling(transactionHash) {
    window.clearInterval(checkoutStatusTimer);
    checkPaymentStatus(transactionHash).catch(() => {});
    checkoutStatusTimer = window.setInterval(() => {
      checkPaymentStatus(transactionHash).catch((error) => {
        const feedback = document.querySelector("#pix-checkout-feedback");
        if (feedback) {
          feedback.style.color = "#9b1c1c";
          feedback.textContent = error.message;
        }
      });
    }, 5000);
  }

  function askDeliveryTime(order) {
    closeProductFlow();
    openCheckout(order);
  }

  document.addEventListener("click", (event) => {
    const productLink = event.target.closest("main#lista .produtos a.disponivel");
    if (!productLink) return;

    const product = getProductFromCard(productLink);
    if (!product.price) return;

    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    openProductFlow(product);
  }, true);

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-acai-flow]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeProductFlow();
      return;
    }

    const addOption = event.target.closest("#acai-product-flow .adicionarQtdeOpcao");
    if (addOption) {
      event.preventDefault();
      event.stopImmediatePropagation();
      changeOption(addOption, 1);
      return;
    }

    const removeOption = event.target.closest("#acai-product-flow .removerQtdeOpcao");
    if (removeOption) {
      event.preventDefault();
      event.stopImmediatePropagation();
      changeOption(removeOption, -1);
      return;
    }

    if (event.target.closest("#acai-product-flow .adicionarQtde")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      changeQuantity(1);
      return;
    }

    if (event.target.closest("#acai-product-flow .removerQtde")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      changeQuantity(-1);
      return;
    }

    if (event.target.closest("#acai-finalizar-complementos")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      askDeliveryTime(collectOrder());
      return;
    }

    if (event.target.closest("[data-close-pix-checkout]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCheckout();
      return;
    }

    if (event.target.closest("[data-back-pix-checkout]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      backToProductFlow();
      return;
    }

    if (event.target.closest(".pix-checkout-submit")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.acaiPayButton(event);
      return;
    }

    if (event.target.matches("#pix-checkout-copy")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      copyPixCode();
    }
  }, true);

  document.addEventListener("keyup", (event) => {
    if (!event.target.matches("#acai-product-flow .observacao")) return;

    const counter = document.querySelector("#acai-product-flow .info2 em span");
    if (counter) counter.textContent = String(event.target.value.length);
  });

  document.addEventListener("input", (event) => {
    if (!event.target.matches("#pix-checkout-form input")) return;

    if (event.target.name === "document") {
      event.target.value = formatCpf(event.target.value);
      return;
    }

    if (event.target.name === "phone") {
      event.target.value = formatPhone(event.target.value);
      return;
    }

    if (event.target.name === "zip_code") {
      event.target.value = formatCep(event.target.value);
      fillAddressFromCep(event.target.value);
    }
  });

  document.addEventListener("change", (event) => {
    if (!event.target.matches("#pix-checkout-form [name='no_number']")) return;

    const numberInput = document.querySelector("#pix-checkout-form [name='number']");
    if (!numberInput) return;

    numberInput.disabled = event.target.checked;
    numberInput.required = !event.target.checked;
    numberInput.value = event.target.checked ? "" : numberInput.value;
    numberInput.placeholder = event.target.checked ? "Sem número" : "Número";
  });

  document.addEventListener("submit", (event) => {
    if (event.target.matches("#pix-checkout-form")) {
      submitCheckout(event);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeCheckout();
    closeProductFlow();
  });

  window.addEventListener("DOMContentLoaded", () => {
    if (!window.location.pathname.startsWith("/produtos/")) return;

    const link = document.querySelector(`main#lista .produtos a[href="${window.location.pathname}"]`);
    if (link) {
      openProductFlow(getProductFromCard(link));
    }
  });
})();
