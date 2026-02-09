import React, { useEffect, useMemo, useState } from "react";

// Prévia (single-file) de um site de Catálogo + Pedidos
// - Catálogo com busca, filtro por categoria e ordenação
// - Carrinho com quantidades
// - Checkout gerando pedido
// - Histórico de pedidos (localStorage)
// 
// Como usar:
// 1) Crie um app (Vite recomendado)
//    npm create vite@latest catalogo-pedidos -- --template react
//    cd catalogo-pedidos
//    npm i
// 2) Substitua o conteúdo de src/App.jsx por este arquivo.
// 3) (Opcional) Coloque seu logo em src/assets/logo.png e troque a importação abaixo.
// 4) Rode: npm run dev

// (Opcional) Logo: descomente e ajuste o caminho
// import logo from "./assets/logo.png";

const LS_ORDERS_KEY = "catalogo_pedidos__orders_v1";

// =============================
// WhatsApp (Word Cell)
// =============================
// IMPORTANTE: coloque aqui o número do WhatsApp Business da loja no formato:
// 55 + DDD + número (somente dígitos). Ex.: 5581999999999
const WHATSAPP_PHONE = "55XXXXXXXXXXX";
const WHATSAPP_GREETING =
  "Olá! Vim pelo site da Word Cell e gostaria de fazer um pedido:";

const buildWhatsAppMessage = (order) => {
  const lines = [];
  lines.push("🛍️ *Novo pedido — Word Cell*");
  lines.push("");
  if (order?.customer?.name) lines.push(`👤 Cliente: ${order.customer.name}`);
  if (order?.customer?.phone) lines.push(`📞 Telefone: ${order.customer.phone}`);
  if (order?.customer?.email) lines.push(`📧 Email: ${order.customer.email}`);
  lines.push("");
  lines.push("📦 Itens:");
  order.items.forEach((it) => {
    const sub = it.qty * it.price;
    lines.push(`• ${it.qty}x ${it.name} (${it.sku}) — ${currencyBRL(sub)}`);
  });
  lines.push("");
  lines.push(`💰 Total: *${currencyBRL(order.total)}*`);
  lines.push("");
  if (order?.shipping?.method) {
    lines.push(`🚚 Entrega: ${order.shipping.method}`);
    if (order.shipping.method !== "Retirada") {
      const addr = [order.shipping.address, order.shipping.city, order.shipping.state]
        .filter(Boolean)
        .join(" — ");
      if (addr) lines.push(`📍 Endereço: ${addr}`);
    }
  }
  if (order?.notes) {
    lines.push("");
    lines.push(`📝 Obs.: ${order.notes}`);
  }
  return [WHATSAPP_GREETING, "", ...lines].join("");
};

const openWhatsApp = (message) => {
  const text = encodeURIComponent(message);
  const phone = String(WHATSAPP_PHONE || "").replace(/[^0-9]/g, "");
  // Se não tiver telefone configurado, abre WhatsApp Web sem destinatário (usuário escolhe)
  const url = phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
};


const currencyBRL = (value) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);

const uid = () =>
  (typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `id_${Math.random().toString(16).slice(2)}_${Date.now()}`);

const sampleProducts = [
  {
    id: "p1",
    name: "Película 3D Premium",
    category: "Acessórios",
    price: 39.9,
    sku: "PEL-3D-001",
    stock: 25,
    description: "Proteção reforçada, toque suave e alta transparência.",
    tags: ["película", "tela", "proteção"],
  },
  {
    id: "p2",
    name: "Capa Anti-impacto",
    category: "Acessórios",
    price: 49.9,
    sku: "CAP-AI-014",
    stock: 18,
    description: "Absorve impactos e protege as bordas do aparelho.",
    tags: ["capa", "proteção"],
  },
  {
    id: "p3",
    name: "Carregador Turbo 20W",
    category: "Energia",
    price: 89.9,
    sku: "CAR-TB-020",
    stock: 12,
    description: "Carregamento rápido com proteção inteligente.",
    tags: ["carregador", "turbo"],
  },
  {
    id: "p4",
    name: "Cabo USB-C Reforçado",
    category: "Energia",
    price: 29.9,
    sku: "CAB-USBC-002",
    stock: 40,
    description: "Maior durabilidade e ótima condução.",
    tags: ["cabo", "usb-c"],
  },
  {
    id: "p5",
    name: "Fone Bluetooth",
    category: "Áudio",
    price: 129.9,
    sku: "FON-BT-010",
    stock: 9,
    description: "Som equilibrado, bateria duradoura.",
    tags: ["fone", "bluetooth"],
  },
  {
    id: "p6",
    name: "Suporte Veicular Magnético",
    category: "Automotivo",
    price: 59.9,
    sku: "SUP-VEI-003",
    stock: 15,
    description: "Fixação firme e rotação 360°.",
    tags: ["suporte", "carro"],
  },
];

function Pill({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-700 shadow-sm">
      {children}
    </span>
  );
}

function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
  type = "button",
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-zinc-400 focus:ring-offset-2";

  const variants = {
    primary:
      "bg-zinc-900 text-white hover:bg-zinc-800 disabled:bg-zinc-400",
    secondary:
      "bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50 disabled:text-zinc-400",
    danger:
      "bg-red-600 text-white hover:bg-red-500 disabled:bg-red-300",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function Modal({ open, title, children, onClose, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-50"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto p-5">{children}</div>
        {footer ? (
          <div className="border-t border-zinc-100 px-5 py-4">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

function EmptyState({ title, subtitle, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center">
      <div className="mx-auto mb-3 h-10 w-10 rounded-2xl bg-zinc-900/10" />
      <div className="text-sm font-semibold text-zinc-900">{title}</div>
      <div className="mt-1 text-sm text-zinc-600">{subtitle}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

function CartRow({ item, onInc, onDec, onRemove }) {
  const subtotal = item.price * item.qty;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3">
      <div className="flex-1">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900">{item.name}</div>
            <div className="text-xs text-zinc-500">
              SKU: {item.sku} • {currencyBRL(item.price)}
            </div>
          </div>
          <button
            className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            onClick={() => onRemove(item.id)}
          >
            Remover
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
            <button
              className="rounded-lg px-2 py-1 text-sm hover:bg-white"
              onClick={() => onDec(item.id)}
              aria-label="Diminuir"
            >
              −
            </button>
            <div className="min-w-8 text-center text-sm font-medium text-zinc-900">
              {item.qty}
            </div>
            <button
              className="rounded-lg px-2 py-1 text-sm hover:bg-white"
              onClick={() => onInc(item.id)}
              aria-label="Aumentar"
            >
              +
            </button>
          </div>
          <div className="text-sm font-semibold text-zinc-900">
            {currencyBRL(subtotal)}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderCard({ order, onOpen }) {
  return (
    <button
      onClick={() => onOpen(order)}
      className="w-full rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-zinc-900">
            Pedido #{order.number}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {new Date(order.createdAt).toLocaleString("pt-BR")} • {order.customer.name}
          </div>
        </div>
        <div className="text-sm font-semibold text-zinc-900">
          {currencyBRL(order.total)}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {order.items.slice(0, 4).map((it) => (
          <Pill key={it.id}>
            {it.qty}× {it.name}
          </Pill>
        ))}
        {order.items.length > 4 ? <Pill>+{order.items.length - 4} itens</Pill> : null}
      </div>
    </button>
  );
}

export default function App() {
  const [tab, setTab] = useState("catalog"); // catalog | orders
  const [products] = useState(sampleProducts);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("relevancia");

  const [cart, setCart] = useState([]); // [{id,name,sku,price,qty}]
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [orders, setOrders] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_ORDERS_KEY);
      if (raw) setOrders(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ["Todas", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const hay = [
          p.name,
          p.category,
          p.sku,
          p.description,
          ...(p.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    if (category !== "Todas") {
      list = list.filter((p) => p.category === category);
    }

    if (sort === "preco_asc") list.sort((a, b) => a.price - b.price);
    if (sort === "preco_desc") list.sort((a, b) => b.price - a.price);
    if (sort === "nome") list.sort((a, b) => a.name.localeCompare(b.name));

    return list;
  }, [products, query, category, sort]);

  const cartCount = useMemo(
    () => cart.reduce((acc, it) => acc + it.qty, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((acc, it) => acc + it.qty * it.price, 0),
    [cart]
  );

  const addToCart = (product) => {
    setCart((prev) => {
      const found = prev.find((x) => x.id === product.id);
      if (found) {
        return prev.map((x) =>
          x.id === product.id ? { ...x, qty: x.qty + 1 } : x
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: product.price,
          qty: 1,
        },
      ];
    });
  };

  const incQty = (id) =>
    setCart((prev) => prev.map((x) => (x.id === id ? { ...x, qty: x.qty + 1 } : x)));

  const decQty = (id) =>
    setCart((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, qty: Math.max(1, x.qty - 1) } : x))
        .filter(Boolean)
    );

  const removeItem = (id) => setCart((prev) => prev.filter((x) => x.id !== id));

  const clearCart = () => setCart([]);

  const openOrder = (order) => {
    setSelectedOrder(order);
    setOrderOpen(true);
  };

  const createOrder = (payload) => {
    const number = String(orders.length + 1).padStart(4, "0");
    const createdAt = new Date().toISOString();
    const total = cartTotal;

    const order = {
      id: uid(),
      number,
      createdAt,
      customer: payload.customer,
      shipping: payload.shipping,
      notes: payload.notes,
      items: cart,
      total,
      status: "Recebido",
      payment: payload.payment,
    };

    setOrders((prev) => [order, ...prev]);
    setCheckoutOpen(false);
    clearCart();
    setTab("orders");
    openOrder(order);

    // Envia também para o WhatsApp Business (abre nova aba/janela)
    try {
      openWhatsApp(buildWhatsAppMessage(order));
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <Header
        tab={tab}
        setTab={setTab}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCheckout={() => setCheckoutOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === "catalog" ? (
          <Catalog
            products={filtered}
            categories={categories}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            sort={sort}
            setSort={setSort}
            onAdd={addToCart}
          />
        ) : (
          <Orders orders={orders} onOpen={openOrder} />
        )}
      </main>

      <WhatsAppFloating />

      <footer className="border-t border-zinc-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-zinc-600 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            <span>Prévia do catálogo — personalize como quiser.</span>
          </div>
          <div className="text-xs">
            Dica: conecte isso a um backend (Firebase/Supabase/Node) para pedidos reais.
          </div>
        </div>
      </footer>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        cartTotal={cartTotal}
        onRemove={removeItem}
        onInc={incQty}
        onDec={decQty}
        onClear={clearCart}
        onCreateOrder={createOrder}
      />

      <OrderModal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        order={selectedOrder}
      />
    </div>
  );
}

function Header({ tab, setTab, cartCount, cartTotal, onCheckout }) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 overflow-hidden rounded-2xl bg-zinc-900/10">
            {/* Se quiser, substitua por <img src={logo} .../> */}
            <div className="flex h-full w-full items-center justify-center text-[10px] font-extrabold tracking-wide text-zinc-700">
              WORD
              <span className="ml-1 rounded bg-zinc-900 px-1.5 py-0.5 text-white">CELL</span>
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold">Word Cell</div>
            <div className="text-xs text-zinc-500">Prévia de loja de celular</div>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <button
            onClick={() => setTab("catalog")}
            className={`rounded-xl px-3 py-2 text-sm transition ${
              tab === "catalog"
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Catálogo
          </button>
          <button
            onClick={() => setTab("orders")}
            className={`rounded-xl px-3 py-2 text-sm transition ${
              tab === "orders"
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Pedidos
          </button>

          <div className="ml-2 hidden items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-2 md:flex">
            <div className="text-xs text-zinc-500">Carrinho</div>
            <Pill>{cartCount} itens</Pill>
            <div className="text-sm font-semibold">{currencyBRL(cartTotal)}</div>
            <Button
              onClick={onCheckout}
              disabled={cartCount === 0}
              className="ml-2"
            >
              Finalizar
            </Button>
          </div>

          <div className="md:hidden">
            <Button onClick={onCheckout} disabled={cartCount === 0}>
              Carrinho ({cartCount})
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}

function Catalog({
  products,
  categories,
  query,
  setQuery,
  category,
  setCategory,
  sort,
  setSort,
  onAdd,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm md:flex-row md:items-end md:justify-between">
        <div className="flex-1">
          <div className="text-sm font-semibold">Catálogo</div>
          <div className="mt-1 text-sm text-zinc-600">
            Busque produtos e monte o pedido no carrinho.
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <label className="block">
              <div className="mb-1 text-xs font-medium text-zinc-600">Buscar</div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex.: capa, carregador, SKU..."
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 text-xs font-medium text-zinc-600">Categoria</div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <div className="mb-1 text-xs font-medium text-zinc-600">Ordenar</div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
              >
                <option value="relevancia">Relevância</option>
                <option value="preco_asc">Preço (menor)</option>
                <option value="preco_desc">Preço (maior)</option>
                <option value="nome">Nome</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Pill>{products.length} itens</Pill>
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="Nenhum produto encontrado"
          subtitle="Tente mudar a busca ou a categoria."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-zinc-900">{p.name}</div>
                  <div className="mt-1 text-xs text-zinc-500">
                    {p.category} • SKU: {p.sku}
                  </div>
                </div>
                <div className="text-sm font-semibold">{currencyBRL(p.price)}</div>
              </div>

              <p className="mt-3 text-sm text-zinc-600">{p.description}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                {(p.tags || []).map((t) => (
                  <Pill key={t}>{t}</Pill>
                ))}
                <Pill>Estoque: {p.stock}</Pill>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <Button
                  onClick={() => onAdd(p)}
                  disabled={p.stock <= 0}
                >
                  Adicionar
                </Button>
                {p.stock <= 0 ? (
                  <span className="text-xs font-medium text-red-600">
                    Sem estoque
                  </span>
                ) : (
                  <span className="text-xs text-zinc-500">Pronto p/ pedido</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm">
        <div className="text-sm font-semibold text-zinc-900">Próximos passos</div>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            Trocar <b>sampleProducts</b> por seus produtos (ou consumir uma API).
          </li>
          <li>
            Enviar pedidos para um backend (ex.: Node/Express, Supabase, Firebase).
          </li>
          <li>
            Criar login para vendedor/cliente e aprovações (status do pedido).
          </li>
        </ul>
      </div>
    </div>
  );
}

function Orders({ orders, onOpen }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="text-sm font-semibold">Pedidos</div>
        <div className="mt-1 text-sm text-zinc-600">
          Histórico salvo no seu navegador (localStorage).
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="Nenhum pedido ainda"
          subtitle="Monte um carrinho no Catálogo e finalize para criar o primeiro pedido."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

function CheckoutModal({
  open,
  onClose,
  cart,
  cartTotal,
  onRemove,
  onInc,
  onDec,
  onClear,
  onCreateOrder,
}) {
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [shipping, setShipping] = useState({
    method: "Retirada",
    address: "",
    city: "",
    state: "",
  });

  const [payment, setPayment] = useState({
    method: "Pix",
    paid: false,
  });

  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    // estado inicial quando abre
    setCustomer({ name: "", phone: "", email: "" });
    setShipping({ method: "Retirada", address: "", city: "", state: "" });
    setPayment({ method: "Pix", paid: false });
    setNotes("");
  }, [open]);

  const canSubmit =
    cart.length > 0 &&
    customer.name.trim().length >= 2 &&
    (shipping.method === "Retirada" || shipping.address.trim().length >= 6);

  const footer = (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={onClear} disabled={cart.length === 0}>
          Limpar carrinho
        </Button>
        <div className="text-sm">
          Total: <span className="font-semibold">{currencyBRL(cartTotal)}</span>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Voltar
        </Button>
        <Button
          onClick={() =>
            onCreateOrder({
              customer,
              shipping,
              payment,
              notes,
            })
          }
          disabled={!canSubmit}
        >
          Criar pedido
        </Button>
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      title="Finalizar pedido"
      onClose={onClose}
      footer={footer}
    >
      {cart.length === 0 ? (
        <EmptyState
          title="Seu carrinho está vazio"
          subtitle="Volte ao Catálogo e adicione itens."
        />
      ) : (
        <div className="space-y-6">
          <section>
            <div className="text-sm font-semibold">Itens</div>
            <div className="mt-3 space-y-3">
              {cart.map((it) => (
                <CartRow
                  key={it.id}
                  item={it}
                  onInc={onInc}
                  onDec={onDec}
                  onRemove={onRemove}
                />
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-sm font-semibold">Cliente</div>
              <div className="mt-3 grid grid-cols-1 gap-3">
                <label className="block">
                  <div className="mb-1 text-xs font-medium text-zinc-600">Nome</div>
                  <input
                    value={customer.name}
                    onChange={(e) =>
                      setCustomer((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                    placeholder="Ex.: Maria Souza"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 text-xs font-medium text-zinc-600">Telefone</div>
                  <input
                    value={customer.phone}
                    onChange={(e) =>
                      setCustomer((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                    placeholder="(xx) xxxxx-xxxx"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 text-xs font-medium text-zinc-600">Email</div>
                  <input
                    value={customer.email}
                    onChange={(e) =>
                      setCustomer((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                    placeholder="email@exemplo.com"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-sm font-semibold">Entrega</div>
              <div className="mt-3 grid grid-cols-1 gap-3">
                <label className="block">
                  <div className="mb-1 text-xs font-medium text-zinc-600">Método</div>
                  <select
                    value={shipping.method}
                    onChange={(e) =>
                      setShipping((p) => ({ ...p, method: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                  >
                    <option>Retirada</option>
                    <option>Motoboy</option>
                    <option>Correios</option>
                  </select>
                </label>

                {shipping.method === "Retirada" ? (
                  <div className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600">
                    Endereço não é necessário para <b>Retirada</b>.
                  </div>
                ) : (
                  <>
                    <label className="block">
                      <div className="mb-1 text-xs font-medium text-zinc-600">Endereço</div>
                      <input
                        value={shipping.address}
                        onChange={(e) =>
                          setShipping((p) => ({ ...p, address: e.target.value }))
                        }
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                        placeholder="Rua, número, bairro..."
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <div className="mb-1 text-xs font-medium text-zinc-600">Cidade</div>
                        <input
                          value={shipping.city}
                          onChange={(e) =>
                            setShipping((p) => ({ ...p, city: e.target.value }))
                          }
                          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                          placeholder="Cidade"
                        />
                      </label>
                      <label className="block">
                        <div className="mb-1 text-xs font-medium text-zinc-600">UF</div>
                        <input
                          value={shipping.state}
                          onChange={(e) =>
                            setShipping((p) => ({ ...p, state: e.target.value }))
                          }
                          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm uppercase outline-none focus:ring-2 focus:ring-zinc-400"
                          placeholder="SP"
                          maxLength={2}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-sm font-semibold">Pagamento</div>
              <div className="mt-3 grid grid-cols-1 gap-3">
                <label className="block">
                  <div className="mb-1 text-xs font-medium text-zinc-600">Método</div>
                  <select
                    value={payment.method}
                    onChange={(e) =>
                      setPayment((p) => ({ ...p, method: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                  >
                    <option>Pix</option>
                    <option>Cartão</option>
                    <option>Dinheiro</option>
                    <option>Boleto</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={payment.paid}
                    onChange={(e) =>
                      setPayment((p) => ({ ...p, paid: e.target.checked }))
                    }
                  />
                  Marcar como pago
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-sm font-semibold">Observações</div>
              <div className="mt-3">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-28 w-full resize-none rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
                  placeholder="Ex.: entregar após 18h, embrulhar para presente..."
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </Modal>
  );
}

function WhatsAppFloating() {
  const message = encodeURIComponent(
    "Olá! Vim pelo site da Word Cell e queria tirar uma dúvida / fazer um pedido."
  );
  const phone = String(WHATSAPP_PHONE || "").replace(/[^0-9]/g, "");
  const href = phone
    ? `https://wa.me/${phone}?text=${message}`
    : `https://wa.me/?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-500"
      aria-label="Falar no WhatsApp"
    >
      <span className="text-base">🟢</span>
      WhatsApp
    </a>
  );
}

function OrderModal({ open, onClose, order }) {
  if (!order) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Pedido #${order.number}`}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900">Dados do pedido</div>
              <div className="mt-1 text-sm text-zinc-600">
                Criado em {new Date(order.createdAt).toLocaleString("pt-BR")}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Pill>Status: {order.status}</Pill>
              <Pill>
                Pagamento: {order.payment.method}
                {order.payment.paid ? " (pago)" : ""}
              </Pill>
              <Pill>Total: {currencyBRL(order.total)}</Pill>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-sm font-semibold">Cliente</div>
            <div className="mt-2 text-sm text-zinc-700">
              <div>
                <span className="text-zinc-500">Nome:</span> {order.customer.name}
              </div>
              {order.customer.phone ? (
                <div>
                  <span className="text-zinc-500">Telefone:</span> {order.customer.phone}
                </div>
              ) : null}
              {order.customer.email ? (
                <div>
                  <span className="text-zinc-500">Email:</span> {order.customer.email}
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-sm font-semibold">Entrega</div>
            <div className="mt-2 text-sm text-zinc-700">
              <div>
                <span className="text-zinc-500">Método:</span> {order.shipping.method}
              </div>
              {order.shipping.method !== "Retirada" ? (
                <>
                  <div>
                    <span className="text-zinc-500">Endereço:</span> {order.shipping.address}
                  </div>
                  <div>
                    <span className="text-zinc-500">Cidade/UF:</span> {order.shipping.city} / {order.shipping.state}
                  </div>
                </>
              ) : (
                <div className="text-zinc-600">Retirada na loja.</div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold">Itens</div>
          <div className="mt-3 space-y-2">
            {order.items.map((it) => (
              <div
                key={it.id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2"
              >
                <div className="text-sm">
                  <div className="font-medium">{it.name}</div>
                  <div className="text-xs text-zinc-500">SKU: {it.sku}</div>
                </div>
                <div className="text-sm text-zinc-700">
                  {it.qty} × {currencyBRL(it.price)}
                </div>
              </div>
            ))}
          </div>

          {order.notes ? (
            <div className="mt-4 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700">
              <div className="text-xs font-semibold text-zinc-600">Observações</div>
              <div className="mt-1">{order.notes}</div>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
