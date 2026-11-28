import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Barcode,
  Download,
  History,
  Minus,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import {
  addAdminStockMovement,
  deleteAdminProduct,
  upsertAdminProduct,
} from '../../lib/api';
import { PRODUCT_UNITS } from '../../lib/constants';
import { exportToCSV, formatCurrencyIT, formatDateIT, showError } from '../../lib/formatters';
import { Product, StockMovementType } from '../../types';

export function AdminInventoryPage() {
  const { products, categories, stockMovements, loading, reloadAdminData } = useAdminData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add/Edit Product Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sku, setSku] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [unit, setUnit] = useState('pz');
  const [minQuantity, setMinQuantity] = useState('2');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [supplier, setSupplier] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Product Detail + Stock Movement Modal
  const [detailId, setDetailProductId] = useState<string | null>(null);
  // Derived from the loaded list, so the stock shown always matches the saved one
  const detailProduct = products.find((p) => p.id === detailId) || null;
  const setDetailProduct = (prod: Product | null) => setDetailProductId(prod?.id ?? null);
  const [movType, setMovType] = useState<StockMovementType>('in');
  const [movQty, setMovQty] = useState('1');
  const [movNote, setMovNote] = useState('');
  const [movSaving, setMovSaving] = useState(false);

  // Optional Camera Barcode Scanner
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (searchParams.get('low') === '1') setOnlyLowStock(true);
    if (searchParams.get('new') === '1') {
      openNewProduct();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  const openNewProduct = () => {
    setEditingProduct(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setSku('');
    setQuantity('0');
    setUnit('pz');
    setMinQuantity('2');
    setPurchasePrice('');
    setSellingPrice('');
    setSupplier('');
    setNotes('');
    setFormOpen(true);
  };

  const openEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setName(prod.name);
    setCategoryId(prod.category_id || categories[0]?.id || '');
    setSku(prod.sku || '');
    setQuantity(String(prod.quantity));
    setUnit(prod.unit || 'pz');
    setMinQuantity(String(prod.min_quantity));
    setPurchasePrice(prod.purchase_price !== null ? String(prod.purchase_price) : '');
    setSellingPrice(prod.selling_price !== null ? String(prod.selling_price) : '');
    setSupplier(prod.supplier || '');
    setNotes(prod.notes || '');
    setFormOpen(true);
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false;
      if (onlyLowStock && Number(p.quantity) > Number(p.min_quantity)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.supplier || '').toLowerCase().includes(q)
      );
    });
  }, [products, query, categoryFilter, onlyLowStock]);

  const handleQuickAdjust = async (prod: Product, type: 'in' | 'out') => {
    setBusyId(prod.id);
    try {
      await addAdminStockMovement(
        prod.id,
        type,
        1,
        type === 'in' ? 'Carico rapido +1' : 'Scarico rapido -1'
      );
      await reloadAdminData();
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await upsertAdminProduct({
        id: editingProduct?.id,
        name,
        // Categories may still be loading when the form opens from a "new product" link
        category_id: categoryId || categories[0]?.id || null,
        sku: sku || null,
        quantity: Number(quantity || 0),
        unit,
        min_quantity: Number(minQuantity || 0),
        purchase_price: purchasePrice.trim() ? Number(purchasePrice.replace(',', '.')) : null,
        selling_price: sellingPrice.trim() ? Number(sellingPrice.replace(',', '.')) : null,
        supplier: supplier || null,
        notes,
        active: editingProduct?.active ?? true,
        image_url: editingProduct?.image_url ?? null,
      });
      await reloadAdminData();
      setFormOpen(false);
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailProduct) return;
    setMovSaving(true);
    try {
      await addAdminStockMovement(detailProduct.id, movType, Number(movQty || 1), movNote);
      await reloadAdminData();
      setMovNote('');
      setMovQty('1');
    } catch (err) {
      showError(err);
    } finally {
      setMovSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Prodotto',
      'Categoria',
      'SKU / Codice',
      'Quantità',
      'Unità',
      'Soglia minima',
      'Prezzo acquisto',
      'Prezzo vendita',
      'Fornitore',
    ];
    const rows = filteredProducts.map((p) => [
      p.name,
      p.category_name || '',
      p.sku || '',
      p.quantity,
      p.unit,
      p.min_quantity,
      p.purchase_price !== null ? p.purchase_price : '',
      p.selling_price !== null ? p.selling_price : '',
      p.supplier || '',
    ]);
    exportToCSV(`inventario-animal-world-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  // Camera barcode scanner helper
  useEffect(() => {
    if (!scannerOpen) return;
    let stream: MediaStream | null = null;
    let active = true;

    const startScanner = async () => {
      setScannerError('');
      if (!('BarcodeDetector' in window)) {
        setScannerError(
          'Scansione fotocamera non supportata da questo browser. Inserisci il codice nella barra di ricerca.'
        );
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!active) {
          // Dialog closed while waiting for permission: release the camera
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          // @ts-expect-error BarcodeDetector is experimental in standard TS DOM lib
          const detector = new window.BarcodeDetector();
          const tick = async () => {
            if (!active || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                setQuery(codes[0].rawValue);
                setScannerOpen(false);
                return;
              }
            } catch {
              // ignore frame read error
            }
            if (active) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      } catch {
        setScannerError('Impossibile accedere alla fotocamera del dispositivo.');
      }
    };

    startScanner();
    return () => {
      active = false;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [scannerOpen]);

  const productMovements = useMemo(() => {
    if (!detailProduct) return [];
    return stockMovements.filter((m) => m.product_id === detailProduct.id);
  }, [stockMovements, detailProduct]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Inventario</h1>
          <p className="text-sm text-slate-600">
            Gestisci prodotti in vendita e consumabili del salone con storico movimenti.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={openNewProduct}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            <PackagePlus className="w-4 h-4" />
            Aggiungi prodotto
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca prodotto, SKU o fornitore..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <Barcode className="w-4 h-4" />
            Scansiona codice
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              Tutte le categorie
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                  categoryFilter === c.id
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-rose-600"
            />
            Solo sotto scorta
          </label>
        </div>
      </div>

      {/* Product Rows */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            {query || categoryFilter !== 'all' || onlyLowStock
              ? 'Nessun prodotto trovato con i filtri attuali.'
              : 'Nessun prodotto in inventario ancora. Aggiungi il primo!'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={openNewProduct}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold"
            >
              <PackagePlus className="w-4 h-4" />
              Aggiungi prodotto
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((prod) => {
            const isLow = Number(prod.quantity) <= Number(prod.min_quantity);
            return (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailProduct(prod)}
                      className="font-display text-base font-bold text-slate-900 hover:text-teal-800 text-left"
                    >
                      {prod.name}
                    </button>
                    {isLow && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 border border-rose-200 text-rose-800 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Sotto scorta
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {prod.category_name || 'Altro'}
                    {prod.sku ? ` · SKU: ${prod.sku}` : ''}
                    {prod.selling_price !== null
                      ? ` · Vendita: ${formatCurrencyIT(prod.selling_price)}`
                      : ''}
                    {` · Soglia min: ${prod.min_quantity} ${prod.unit}`}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === prod.id}
                      onClick={() => handleQuickAdjust(prod, 'out')}
                      aria-label={`Riduci giacenza ${prod.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-base font-bold text-slate-900 min-w-[64px] text-center tabular-nums">
                      {prod.quantity} {prod.unit}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === prod.id}
                      onClick={() => handleQuickAdjust(prod, 'in')}
                      aria-label={`Aumenta giacenza ${prod.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailProduct(prod)}
                    aria-label="Movimenti e dettagli"
                    className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <History className="w-4 h-4" />
                    Dettagli
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {editingProduct ? 'Modifica prodotto' : 'Nuovo prodotto'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome prodotto *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Es. Shampoo delicato all'aloe"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  SKU / Codice a barre
                </label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              {!editingProduct && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantità iniziale
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unità</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm bg-white"
                >
                  {PRODUCT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Soglia minima (avviso sotto scorta)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prezzo d’acquisto (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prezzo di vendita (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fornitore</label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Note</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm"
            >
              {saving ? 'Salvataggio...' : 'Salva prodotto'}
            </button>
          </form>
        </div>
      )}

      {/* Product Detail & Stock Movements History Modal */}
      {detailProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {detailProduct.name}
                </h2>
                <p className="text-sm text-slate-600 tabular-nums">
                  Giacenza attuale: <strong>{detailProduct.quantity}</strong> {detailProduct.unit} ·
                  Minima: {detailProduct.min_quantity} {detailProduct.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const p = detailProduct;
                  setDetailProduct(null);
                  openEditProduct(p);
                }}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Modifica dati prodotto
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteAdminProduct(detailProduct.id);
                    await reloadAdminData();
                    setDetailProduct(null);
                  } catch (err) {
                    showError(err);
                  }
                }}
                className="min-h-[42px] px-4 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Elimina
              </button>
            </div>

            {/* New Stock Movement Form */}
            <form
              onSubmit={handleAddMovement}
              className="rounded-xl border border-slate-200 bg-[#FAFBFB] p-4 space-y-3"
            >
              <div className="text-xs font-bold text-slate-700">Registra movimento di magazzino</div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={movType}
                  onChange={(e) => setMovType(e.target.value as StockMovementType)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="in">Carico (+)</option>
                  <option value="out">Scarico (−)</option>
                  <option value="adjustment">Rettifica (nuova giacenza)</option>
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={movQty}
                  onChange={(e) => setMovQty(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums"
                />
              </div>
              <input
                type="text"
                value={movNote}
                onChange={(e) => setMovNote(e.target.value)}
                placeholder="Nota movimento (es. Ordine fornitore, Vendita al banco...)"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
              <button
                type="submit"
                disabled={movSaving}
                className="w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
              >
                {movSaving ? 'Registrazione...' : 'Registra movimento'}
              </button>
            </form>

            {/* Movements History */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Storico movimenti</div>
              {productMovements.length === 0 ? (
                <p className="text-xs text-slate-500">Nessun movimento registrato.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-52 overflow-y-auto">
                  {productMovements.map((m) => (
                    <div
                      key={m.id}
                      className="px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {m.type === 'in'
                            ? 'Carico'
                            : m.type === 'out'
                              ? 'Scarico'
                              : 'Rettifica'}
                        </span>
                        {m.note ? ` · ${m.note}` : ''}
                        <div className="text-slate-500 tabular-nums">{formatDateIT(m.created_at)}</div>
                      </div>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {m.type === 'in' ? '+' : m.type === 'out' ? '-' : '='}
                        {m.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Optional Camera Barcode Modal */}
      {scannerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setScannerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900">Scansiona codice a barre</h3>
              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {scannerError ? (
              <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                {scannerError}
              </p>
            ) : (
              <video ref={videoRef} className="w-full rounded-xl bg-black aspect-video object-cover" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
