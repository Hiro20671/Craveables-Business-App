import React, { useEffect, useState } from 'react';
import {
  Plus,
  Copy,
  Edit2,
  Trash2,
  Search,
  Gift,
  Upload,
  X,
  Image as ImageIcon,
  Sparkles,
  Package,
  Maximize2
} from 'lucide-react';
import { api } from '../services/api';
import { Product, Category, ProductVariant } from '../types';

interface BundleItemDraft {
  included_variant: string;
  quantity: string;
  custom_note: string;
}

interface BundleOptionDraft {
  id?: number;
  name: string;
  selling_price: string;
  bundle_items: BundleItemDraft[];
}

interface RegularVariantDraft {
  id?: number;
  name: string;
  selling_price: string;
  batch_yield: number;
}

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allVariants, setAllVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<number | 'ALL' | 'BUNDLES'>('ALL');
  const [search, setSearch] = useState('');
  const [previewPoster, setPreviewPoster] = useState<{ title: string; url: string } | null>(null);

  // Regular Add/Edit Product Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [form, setForm] = useState<{
    name: string;
    category: string;
    description: string;
    status: 'ACTIVE' | 'ARCHIVED';
    variants: RegularVariantDraft[];
    removedVariantIds: number[];
  }>({
    name: '',
    category: '',
    description: '',
    status: 'ACTIVE',
    variants: [{ name: 'Regular', selling_price: '150.00', batch_yield: 2 }],
    removedVariantIds: [],
  });

  // Promo / Bundle Add/Edit Modal
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<Product | null>(null);
  const [bundlePhotoFile, setBundlePhotoFile] = useState<File | null>(null);
  const [bundlePhotoPreview, setBundlePhotoPreview] = useState<string>('');
  const [bundleForm, setBundleForm] = useState<{
    name: string;
    promo_tag: string;
    category: string;
    description: string;
    status: 'ACTIVE' | 'ARCHIVED';
    options: BundleOptionDraft[];
    removedVariantIds: number[];
  }>({
    name: '',
    promo_tag: 'Promo Bundle',
    category: '',
    description: '',
    status: 'ACTIVE',
    options: [
      {
        name: 'Special Bundle Set',
        selling_price: '500.00',
        bundle_items: [{ included_variant: '', quantity: '1', custom_note: '' }],
      },
    ],
    removedVariantIds: [],
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prods, cats, vars] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
        api.getVariants(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setAllVariants(vars);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Only regular (non-bundle) variants can be picked inside a bundle
  const bundleProductIds = new Set(products.filter((p) => p.is_bundle).map((p) => p.id));
  const pickableVariants = allVariants.filter(
    (v) => !bundleProductIds.has(v.product) && v.product !== editingBundle?.id
  );

  const ensurePromosCategory = async (): Promise<number | null> => {
    const existing = categories.find((c) =>
      c.name.toLowerCase().includes('promo') || c.name.toLowerCase().includes('bundle')
    );
    if (existing) return existing.id;
    try {
      const created = await api.createCategory({
        name: 'Promos & Bundles',
        description: 'Holiday promos, whole batch deals, and multi-product family bundles.',
      });
      setCategories((prev) => [...prev, created]);
      return created.id;
    } catch {
      return null;
    }
  };

  const handlePhotoSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (f: File | null) => void,
    setPreview: (s: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  // --- Regular Product Handlers ---
  const openAddProductModal = () => {
    setEditingProduct(null);
    setPhotoFile(null);
    setPhotoPreview('');
    setForm({
      name: '',
      category: categories.length > 0 ? String(categories[0].id) : '',
      description: '',
      status: 'ACTIVE',
      variants: [{ name: 'Regular', selling_price: '150.00', batch_yield: 2 }],
      removedVariantIds: [],
    });
    setIsModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    if (prod.is_bundle) {
      openEditBundleModal(prod);
      return;
    }
    setEditingProduct(prod);
    setPhotoFile(null);
    setPhotoPreview(prod.display_image_url || prod.image_url || '');
    setForm({
      name: prod.name,
      category: prod.category ? String(prod.category) : '',
      description: prod.description || '',
      status: prod.status,
      variants:
        prod.variants.length > 0
          ? prod.variants.map((v) => ({
              id: v.id,
              name: v.name,
              selling_price: String(v.selling_price),
              batch_yield: v.batch_yield || 1,
            }))
          : [{ name: 'Regular', selling_price: '100.00', batch_yield: 1 }],
      removedVariantIds: [],
    });
    setIsModalOpen(true);
  };

  const handleAddVariantRow = () => {
    setForm({
      ...form,
      variants: [...form.variants, { name: '', selling_price: '100.00', batch_yield: 1 }],
    });
  };

  const handleRemoveVariantRow = (index: number) => {
    const target = form.variants[index];
    const updated = form.variants.filter((_, i) => i !== index);
    setForm({
      ...form,
      variants: updated,
      removedVariantIds: target?.id ? [...form.removedVariantIds, target.id] : form.removedVariantIds,
    });
  };

  const handleVariantChange = (index: number, field: string, val: any) => {
    const updated = [...form.variants];
    updated[index] = { ...updated[index], [field]: val };
    setForm({ ...form, variants: updated });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('name', form.name.trim());
      if (form.category) fd.append('category', form.category);
      fd.append('description', form.description);
      fd.append('status', form.status);
      fd.append('is_bundle', 'false');
      if (photoFile) {
        fd.append('image', photoFile);
      }

      const prod = editingProduct
        ? await api.updateProduct(editingProduct.id, fd)
        : await api.createProduct(fd);

      for (const vid of form.removedVariantIds) {
        await api.deleteVariant(vid);
      }

      for (const v of form.variants) {
        if (!v.name.trim()) continue;
        const payload = {
          product: prod.id,
          name: v.name.trim(),
          selling_price: parseFloat(v.selling_price) || 0,
          batch_yield: Number(v.batch_yield) || 1,
          is_active: true,
        };
        if (v.id) {
          await api.updateVariant(v.id, payload);
        } else {
          await api.createVariant({ ...payload, current_finished_stock: 0 });
        }
      }

      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  // --- Promo / Bundle Handlers ---
  const openAddBundleModal = () => {
    const promoCat = categories.find(
      (c) => c.name.toLowerCase().includes('promo') || c.name.toLowerCase().includes('bundle')
    );
    setEditingBundle(null);
    setBundlePhotoFile(null);
    setBundlePhotoPreview('');
    setBundleForm({
      name: '',
      promo_tag: 'Promo Bundle',
      category: promoCat ? String(promoCat.id) : '',
      description: '',
      status: 'ACTIVE',
      options: [
        {
          name: 'Bundle Deal',
          selling_price: '500.00',
          bundle_items: [{ included_variant: '', quantity: '1', custom_note: '' }],
        },
      ],
      removedVariantIds: [],
    });
    setIsBundleModalOpen(true);
  };

  const openEditBundleModal = (prod: Product) => {
    setEditingBundle(prod);
    setBundlePhotoFile(null);
    setBundlePhotoPreview(prod.display_image_url || prod.image_url || '');
    setBundleForm({
      name: prod.name,
      promo_tag: prod.promo_tag || 'Promo Bundle',
      category: prod.category ? String(prod.category) : '',
      description: prod.description || '',
      status: prod.status,
      options:
        prod.variants.length > 0
          ? prod.variants.map((v) => ({
              id: v.id,
              name: v.name,
              selling_price: String(v.selling_price),
              bundle_items:
                v.bundle_items && v.bundle_items.length > 0
                  ? v.bundle_items.map((bi) => ({
                      included_variant: String(bi.included_variant),
                      quantity: String(bi.quantity),
                      custom_note: bi.custom_note || '',
                    }))
                  : [{ included_variant: '', quantity: '1', custom_note: '' }],
            }))
          : [
              {
                name: 'Bundle Deal',
                selling_price: '500.00',
                bundle_items: [{ included_variant: '', quantity: '1', custom_note: '' }],
              },
            ],
      removedVariantIds: [],
    });
    setIsBundleModalOpen(true);
  };

  const addBundleOption = () => {
    setBundleForm((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        {
          name: '',
          selling_price: '399.00',
          bundle_items: [{ included_variant: '', quantity: '1', custom_note: '' }],
        },
      ],
    }));
  };

  const removeBundleOption = (optIdx: number) => {
    setBundleForm((prev) => {
      const target = prev.options[optIdx];
      return {
        ...prev,
        options: prev.options.filter((_, i) => i !== optIdx),
        removedVariantIds: target?.id
          ? [...prev.removedVariantIds, target.id]
          : prev.removedVariantIds,
      };
    });
  };

  const updateBundleOption = (optIdx: number, field: 'name' | 'selling_price', val: string) => {
    setBundleForm((prev) => {
      const next = [...prev.options];
      next[optIdx] = { ...next[optIdx], [field]: val };
      return { ...prev, options: next };
    });
  };

  const addIncludedItem = (optIdx: number) => {
    setBundleForm((prev) => {
      const next = [...prev.options];
      next[optIdx] = {
        ...next[optIdx],
        bundle_items: [
          ...next[optIdx].bundle_items,
          { included_variant: '', quantity: '1', custom_note: '' },
        ],
      };
      return { ...prev, options: next };
    });
  };

  const removeIncludedItem = (optIdx: number, itemIdx: number) => {
    setBundleForm((prev) => {
      const next = [...prev.options];
      next[optIdx] = {
        ...next[optIdx],
        bundle_items: next[optIdx].bundle_items.filter((_, i) => i !== itemIdx),
      };
      return { ...prev, options: next };
    });
  };

  const updateIncludedItem = (
    optIdx: number,
    itemIdx: number,
    field: keyof BundleItemDraft,
    val: string
  ) => {
    setBundleForm((prev) => {
      const next = [...prev.options];
      const items = [...next[optIdx].bundle_items];
      items[itemIdx] = { ...items[itemIdx], [field]: val };
      next[optIdx] = { ...next[optIdx], bundle_items: items };
      return { ...prev, options: next };
    });
  };

  const computeOptionRegularTotal = (opt: BundleOptionDraft) => {
    return opt.bundle_items.reduce((sum, item) => {
      const variant = allVariants.find((v) => String(v.id) === item.included_variant);
      if (!variant) return sum;
      return sum + Number(variant.selling_price || 0) * Math.max(1, parseInt(item.quantity || '1', 10) || 1);
    }, 0);
  };

  const computeOptionCostTotal = (opt: BundleOptionDraft) => {
    return opt.bundle_items.reduce((sum, item) => {
      const variant = allVariants.find((v) => String(v.id) === item.included_variant);
      if (!variant) return sum;
      return sum + Number(variant.cost_per_unit || 0) * Math.max(1, parseInt(item.quantity || '1', 10) || 1);
    }, 0);
  };

  const handleSaveBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundleForm.name.trim()) {
      alert('Please enter a Promo / Bundle name.');
      return;
    }
    const validOptions = bundleForm.options.filter((o) => o.name.trim());
    if (validOptions.length === 0) {
      alert('Please add at least one bundle deal option.');
      return;
    }

    try {
      setSaving(true);
      let catId = bundleForm.category ? Number(bundleForm.category) : null;
      if (!catId) {
        catId = await ensurePromosCategory();
      }

      const fd = new FormData();
      fd.append('name', bundleForm.name.trim());
      fd.append('promo_tag', bundleForm.promo_tag.trim() || 'Promo Bundle');
      if (catId) fd.append('category', String(catId));
      fd.append('description', bundleForm.description);
      fd.append('status', bundleForm.status);
      fd.append('is_bundle', 'true');
      if (bundlePhotoFile) {
        fd.append('image', bundlePhotoFile);
      }

      const prod = editingBundle
        ? await api.updateProduct(editingBundle.id, fd)
        : await api.createProduct(fd);

      for (const vid of bundleForm.removedVariantIds) {
        await api.deleteVariant(vid);
      }

      for (const opt of validOptions) {
        const bundleItemsInput = opt.bundle_items
          .filter((bi) => bi.included_variant)
          .map((bi) => ({
            included_variant: Number(bi.included_variant),
            quantity: Math.max(1, parseInt(bi.quantity || '1', 10) || 1),
            custom_note: bi.custom_note.trim(),
          }));

        const payload = {
          product: prod.id,
          name: opt.name.trim(),
          selling_price: parseFloat(opt.selling_price) || 0,
          batch_yield: 1,
          is_active: true,
          bundle_items_input: bundleItemsInput,
        };

        if (opt.id) {
          await api.updateVariant(opt.id, payload);
        } else {
          await api.createVariant({ ...payload, current_finished_stock: 0 });
        }
      }

      setIsBundleModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Error saving promo bundle');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      await api.duplicateProduct(id);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to duplicate product');
    }
  };

  const handleDelete = async (prod: Product) => {
    if (!confirm(`Delete "${prod.name}" and all its variants from the catalog?`)) return;
    try {
      await api.deleteProduct(prod.id);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product');
    }
  };

  const bundlesCount = products.filter((p) => p.is_bundle).length;

  const filtered = products.filter((p) => {
    const matchesCat =
      selectedCategory === 'ALL'
        ? true
        : selectedCategory === 'BUNDLES'
        ? Boolean(p.is_bundle)
        : p.category === selectedCategory;
    const q = search.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.promo_tag || '').toLowerCase().includes(q) ||
      p.variants.some((v) => v.name.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-bakery-ivory border border-bakery-beige shadow-warm-sm">
        <div>
          <h1 className="font-display font-bold text-2xl text-bakery-chocolate">
            Product Catalog &amp; Promo Bundles
          </h1>
          <p className="text-xs text-bakery-muted mt-0.5">
            Manage regular baked goods, multi-product holiday promos, whole batch bundles, and poster photos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openAddBundleModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#b8292f] to-[#9b1d20] text-white text-xs font-bold hover:brightness-110 shadow-warm-sm transition-transform active:scale-95"
          >
            <Gift className="w-4 h-4" />
            <span>Add Promo / Bundle</span>
          </button>

          <button
            onClick={openAddProductModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-[#2c1108] shadow-warm-sm transition-transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-bakery-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search products, promos, bundles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-bakery-ivory border border-bakery-beige text-xs text-bakery-espresso focus:outline-hidden focus:border-bakery-caramel"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-bakery-chocolate text-white'
                : 'bg-bakery-ivory border border-bakery-beige text-bakery-espresso hover:bg-bakery-cream'
            }`}
          >
            All ({products.length})
          </button>
          <button
            onClick={() => setSelectedCategory('BUNDLES')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
              selectedCategory === 'BUNDLES'
                ? 'bg-[#9b1d20] text-white'
                : 'bg-red-50 border border-red-200 text-[#9b1d20] hover:bg-red-100'
            }`}
          >
            <Gift className="w-3 h-3" />
            <span>Limited Offers ({bundlesCount})</span>
          </button>
          {categories
            .filter(
              (c) =>
                !c.name.toLowerCase().includes('promo') &&
                !c.name.toLowerCase().includes('bundle')
            )
            .map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === c.id
                  ? 'bg-bakery-chocolate text-white'
                  : 'bg-bakery-ivory border border-bakery-beige text-bakery-espresso hover:bg-bakery-cream'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Products & Bundles Grid */}
      {loading ? (
        <div className="p-10 text-center text-xs text-bakery-muted">Loading catalog...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => {
            const posterUrl = product.display_image_url || product.image_url || '';
            return (
              <div
                key={product.id}
                className={`rounded-2xl bg-bakery-ivory border shadow-warm-sm overflow-hidden flex flex-col hover:shadow-warm transition-shadow ${
                  product.is_bundle ? 'border-red-300/80 ring-1 ring-red-100' : 'border-bakery-beige'
                }`}
              >
                {/* Optional Uploaded Poster / Photo */}
                {posterUrl && (
                  <div
                    onClick={() => setPreviewPoster({ title: product.name, url: posterUrl })}
                    className="relative aspect-square bg-white overflow-hidden cursor-pointer border-b border-bakery-beige group"
                  >
                    <img
                      src={posterUrl}
                      alt={product.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent flex items-end justify-between p-3">
                      {product.is_bundle && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#9b1d20] text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-xs">
                          <Gift className="w-3 h-3" />
                          {product.promo_tag || 'Promo Bundle'}
                        </span>
                      )}
                      <span className="ml-auto px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold flex items-center gap-1">
                        <Maximize2 className="w-3 h-3" /> View Poster
                      </span>
                    </div>
                  </div>
                )}

                {/* Card Header */}
                <div className="p-5 bg-gradient-to-br from-bakery-cream via-bakery-ivory to-bakery-cream border-b border-bakery-beige/70 flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          product.is_bundle
                            ? 'bg-red-100 text-[#9b1d20]'
                            : 'bg-bakery-caramel/20 text-bakery-caramel'
                        }`}
                      >
                        {product.is_bundle
                          ? product.promo_tag || 'Promo Bundle'
                          : product.category_name || 'Bakery Item'}
                      </span>
                      {product.status === 'ARCHIVED' && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                          Hidden
                        </span>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-lg text-bakery-chocolate mt-1.5">
                      {product.name}
                    </h3>
                  </div>
                  <img
                    src="/badge.png"
                    alt="Badge"
                    className="w-9 h-9 object-contain rounded-full p-1 bg-white border border-bakery-beige shadow-xs shrink-0"
                  />
                </div>

                {/* Description & Variants / Bundle Deals */}
                <div className="p-5 flex-1 space-y-4">
                  <p className="text-xs text-bakery-muted leading-relaxed">
                    {product.description ||
                      (product.is_bundle
                        ? 'Special multi-product bundle curated by CRAVEABLES.'
                        : 'Artisanal baked treat freshly handcrafted for CRAVEABLES customers.')}
                  </p>

                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-bakery-chocolate uppercase tracking-wider block">
                      {product.is_bundle ? 'Bundle Deals & Included Items' : 'Available Variants & Pricing'}
                    </span>
                    <div className="divide-y divide-bakery-beige/60 rounded-xl border border-bakery-beige bg-white overflow-hidden text-xs">
                      {product.variants.map((v) => {
                        const regularTotal = Number(v.regular_price || v.selling_price);
                        const promoPrice = Number(v.selling_price);
                        const savings = regularTotal > promoPrice ? regularTotal - promoPrice : 0;

                        return (
                          <div key={v.id} className="p-2.5 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-bakery-chocolate">{v.name}</p>
                                {!product.is_bundle && (
                                  <p className="text-[10px] text-bakery-muted">
                                    Yield: {v.batch_yield} / batch
                                  </p>
                                )}
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-display font-bold text-sm text-bakery-caramel block">
                                  ₱{promoPrice.toFixed(2)}
                                </span>
                                {savings > 0 && (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200 inline-block">
                                    Save ₱{savings.toFixed(0)}
                                  </span>
                                )}
                                {v.cost_per_unit > 0 && (
                                  <span className="text-[10px] text-bakery-muted block">
                                    Cost: ₱{Number(v.cost_per_unit).toFixed(2)} ({Number(v.profit_margin).toFixed(0)}% mg)
                                  </span>
                                )}
                              </div>
                            </div>

                            {v.bundle_items && v.bundle_items.length > 0 && (
                              <ul className="pl-2 space-y-0.5 text-[11px] text-bakery-espresso/85 border-l-2 border-bakery-caramel/50">
                                {v.bundle_items.map((bi, idx) => (
                                  <li key={idx} className="flex items-center gap-1.5">
                                    <Package className="w-3 h-3 text-bakery-caramel shrink-0" />
                                    <span>
                                      <strong>{bi.quantity}&times;</strong> {bi.included_display_name}
                                      {bi.custom_note && (
                                        <span className="text-bakery-muted italic"> ({bi.custom_note})</span>
                                      )}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-3 bg-bakery-cream/60 border-t border-bakery-beige flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => openEditProductModal(product)}
                      className="flex items-center gap-1 text-bakery-chocolate hover:text-bakery-caramel font-semibold"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDuplicate(product.id)}
                      className="flex items-center gap-1 text-bakery-muted hover:text-bakery-chocolate font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                  </div>
                  <button
                    onClick={() => handleDelete(product)}
                    className="flex items-center gap-1 text-red-600 hover:text-red-700 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: Add / Edit Promo or Bundle (Multi-Product + Poster Upload) */}
      {isBundleModalOpen && (
        <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-bakery-ivory rounded-3xl border border-bakery-beige shadow-2xl animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#9b1d20] to-[#3B170B] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Gift className="w-5 h-5 text-bakery-cream" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg">
                    {editingBundle ? 'Edit Promo / Bundle' : 'Create Promo / Bundle Package'}
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Combine multiple products or whole-batch deals and upload your promotional poster
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBundleModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBundle} className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {/* Poster Upload */}
              <div className="p-4 rounded-2xl bg-white border-2 border-dashed border-bakery-beige flex flex-col sm:flex-row items-center gap-4">
                {bundlePhotoPreview ? (
                  <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-bakery-beige shrink-0 bg-bakery-cream">
                    <img src={bundlePhotoPreview} alt="Poster Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setBundlePhotoFile(null);
                        setBundlePhotoPreview('');
                      }}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"
                      title="Remove selected photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="w-28 h-28 rounded-xl bg-bakery-cream border border-bakery-beige flex flex-col items-center justify-center text-bakery-muted shrink-0">
                    <ImageIcon className="w-7 h-7 mb-1 text-bakery-caramel" />
                    <span className="text-[10px] font-semibold">No Poster</span>
                  </div>
                )}

                <div className="flex-1 text-center sm:text-left space-y-1.5">
                  <p className="font-bold text-bakery-chocolate text-sm">Upload Promo Poster / Photo</p>
                  <p className="text-[11px] text-bakery-muted">
                    Upload your Christmas Promo or Family Bundle poster (JPG, PNG, or WEBP). Customers will see this on your storefront!
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bakery-cream hover:bg-bakery-beige border border-bakery-beige text-bakery-chocolate font-bold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-bakery-caramel" />
                    <span>{bundlePhotoPreview ? 'Change Poster Photo' : 'Choose Poster Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoSelect(e, setBundlePhotoFile, setBundlePhotoPreview)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Name & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">
                    Promo / Bundle Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Christmas Special Order"
                    value={bundleForm.name}
                    onChange={(e) => setBundleForm({ ...bundleForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">
                    Promo Tag / Badge
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Christmas Deals"
                    value={bundleForm.promo_tag}
                    onChange={(e) => setBundleForm({ ...bundleForm, promo_tag: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">Category</label>
                  <select
                    value={bundleForm.category}
                    onChange={(e) => setBundleForm({ ...bundleForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  >
                    <option value="">Auto: Promos &amp; Bundles</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">Storefront Visibility</label>
                  <select
                    value={bundleForm.status}
                    onChange={(e) =>
                      setBundleForm({ ...bundleForm, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  >
                    <option value="ACTIVE">Published (Visible on Public Storefront)</option>
                    <option value="ARCHIVED">Hidden / Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-bakery-chocolate mb-1">
                  Description / Promo Details
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Treat your loved ones with homemade goodies! Includes 1 Big Banana Cake, 1 Big Box Brownies, and 1 Big Box Cookies."
                  value={bundleForm.description}
                  onChange={(e) => setBundleForm({ ...bundleForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                />
              </div>

              {/* Bundle Deals / Options Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-bakery-chocolate text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#9b1d20]" />
                      <span>Bundle Deals &amp; Included Products</span>
                    </h4>
                    <p className="text-[10px] text-bakery-muted">
                      Add one deal (e.g. ₱500 Trio Set) or multiple deals on one poster (e.g. ₱399 Family Bundles).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addBundleOption}
                    className="px-3 py-1.5 rounded-xl bg-bakery-cream hover:bg-bakery-beige border border-bakery-beige text-bakery-chocolate font-bold flex items-center gap-1 text-[11px]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Deal Option
                  </button>
                </div>

                {bundleForm.options.map((opt, optIdx) => {
                  const regularTotal = computeOptionRegularTotal(opt);
                  const costTotal = computeOptionCostTotal(opt);
                  const promoPrice = parseFloat(opt.selling_price) || 0;
                  const savings = regularTotal > promoPrice ? regularTotal - promoPrice : 0;

                  return (
                    <div
                      key={optIdx}
                      className="p-4 rounded-2xl bg-white border border-bakery-beige shadow-2xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-bakery-beige/70">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-bakery-caramel">
                          Deal Option #{optIdx + 1}
                        </span>
                        {bundleForm.options.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeBundleOption(optIdx)}
                            className="text-red-600 hover:underline text-[11px] font-semibold flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Remove Option
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-bakery-muted mb-1">
                            Deal Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. 1 Batch Banana Cake (3 Big)"
                            value={opt.name}
                            onChange={(e) => updateBundleOption(optIdx, 'name', e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-bakery-beige text-xs font-semibold text-bakery-chocolate"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-bakery-muted mb-1">
                            Promo Price (₱) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            placeholder="500.00"
                            value={opt.selling_price}
                            onChange={(e) => updateBundleOption(optIdx, 'selling_price', e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-bakery-beige text-xs font-bold text-[#9b1d20]"
                          />
                        </div>
                      </div>

                      {/* Included Products Picker */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-bakery-chocolate">
                            Products Included in This Deal
                          </span>
                          <button
                            type="button"
                            onClick={() => addIncludedItem(optIdx)}
                            className="text-[11px] font-bold text-bakery-caramel hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Add Product
                          </button>
                        </div>

                        {opt.bundle_items.map((bi, itemIdx) => (
                          <div
                            key={itemIdx}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-xl bg-bakery-cream/60 border border-bakery-beige/80"
                          >
                            <select
                              value={bi.included_variant}
                              onChange={(e) =>
                                updateIncludedItem(optIdx, itemIdx, 'included_variant', e.target.value)
                              }
                              className="sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-white border border-bakery-beige text-[11px]"
                            >
                              <option value="">-- Select Product Variant --</option>
                              {pickableVariants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.product_name} — {v.name} (₱{Number(v.selling_price).toFixed(0)})
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min="1"
                              placeholder="Qty"
                              value={bi.quantity}
                              onChange={(e) => updateIncludedItem(optIdx, itemIdx, 'quantity', e.target.value)}
                              className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-white border border-bakery-beige text-[11px] font-bold text-center"
                              title="Quantity"
                            />
                            <input
                              type="text"
                              placeholder="Note (e.g. any flavor)"
                              value={bi.custom_note}
                              onChange={(e) =>
                                updateIncludedItem(optIdx, itemIdx, 'custom_note', e.target.value)
                              }
                              className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-white border border-bakery-beige text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() => removeIncludedItem(optIdx, itemIdx)}
                              className="sm:col-span-1 p-1.5 rounded-lg text-red-500 hover:bg-red-50 flex items-center justify-center"
                              title="Remove item"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Live Economics Summary */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-bakery-beige/60 text-[11px]">
                        <div className="flex flex-wrap items-center gap-3 text-bakery-muted">
                          <span>
                            Regular Value:{' '}
                            <strong className="text-bakery-chocolate line-through">
                              ₱{regularTotal.toFixed(2)}
                            </strong>
                          </span>
                          {costTotal > 0 && (
                            <span>
                              Est. Cost:{' '}
                              <strong className="text-bakery-chocolate">₱{costTotal.toFixed(2)}</strong>
                            </span>
                          )}
                        </div>
                        {savings > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                            Customer Saves ₱{savings.toFixed(2)}!
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-bakery-beige">
                <button
                  type="button"
                  onClick={() => setIsBundleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-bakery-beige text-bakery-muted hover:bg-bakery-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#9b1d20] text-white font-bold hover:bg-[#7e1619] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingBundle ? 'Save Changes' : 'Publish Promo / Bundle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Add / Edit Regular Product (Now with Photo Upload & Edit/Delete variants) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-bakery-ivory rounded-2xl border border-bakery-beige p-6 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="font-display font-bold text-lg text-bakery-chocolate mb-1">
              {editingProduct ? 'Edit Product' : 'Add New Product to Menu'}
            </h3>
            <p className="text-xs text-bakery-muted mb-4">
              Create or edit a single product, upload its poster photo, and define variants and prices.
            </p>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {/* Optional Photo Upload */}
              <div className="p-3 rounded-xl bg-white border border-dashed border-bakery-beige flex items-center gap-3">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Product Preview"
                    className="w-16 h-16 rounded-lg object-cover border border-bakery-beige shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-bakery-cream flex items-center justify-center text-bakery-caramel shrink-0">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}
                <div className="flex-1 space-y-1">
                  <span className="font-bold text-bakery-chocolate block">Product Photo / Poster (Optional)</span>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bakery-cream hover:bg-bakery-beige border border-bakery-beige text-[11px] font-bold text-bakery-chocolate cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{photoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoSelect(e, setPhotoFile, setPhotoPreview)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-bakery-chocolate mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Red Velvet Cookies"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-bakery-chocolate mb-1">Visibility</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="ARCHIVED">Hidden / Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-bakery-chocolate mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Appetizing description for packaging and menu..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-bakery-beige focus:outline-hidden focus:border-bakery-caramel"
                />
              </div>

              {/* Variants Builder */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-bakery-chocolate">Product Variants &amp; Sizes</label>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="text-xs font-semibold text-bakery-caramel hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Variant
                  </button>
                </div>

                <div className="space-y-2">
                  {form.variants.map((v, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-white border border-bakery-beige">
                      <input
                        type="text"
                        placeholder="Variant name (e.g. Box of 6)"
                        value={v.name}
                        onChange={(e) => handleVariantChange(i, 'name', e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-bakery-beige text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Price ₱"
                        value={v.selling_price}
                        onChange={(e) => handleVariantChange(i, 'selling_price', e.target.value)}
                        className="w-24 px-2 py-1.5 rounded-lg border border-bakery-beige text-xs font-bold text-bakery-caramel"
                      />
                      {form.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVariantRow(i)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                          title="Remove variant"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-bakery-beige">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-bakery-beige text-bakery-muted hover:bg-bakery-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-[#2c1108] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Poster Fullscreen Lightbox */}
      {previewPoster && (
        <div
          onClick={() => setPreviewPoster(null)}
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-bakery-ivory rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl border border-bakery-beige"
          >
            <div className="p-3 bg-bakery-chocolate text-white flex items-center justify-between">
              <span className="font-display font-bold text-sm">{previewPoster.title}</span>
              <button
                onClick={() => setPreviewPoster(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black/5 p-3 flex items-center justify-center">
              <img
                src={previewPoster.url}
                alt={previewPoster.title}
                className="max-h-[75vh] max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
