import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  ChefHat,
  PackageCheck,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  Upload
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient, computeRecipeCostPreview } from '../../services/apiClient';
import type {
  DietType,
  GrnRecord,
  InventoryItem,
  MenuItem,
  PurchaseOrder,
  RecipeWithCosting,
  StockMovement,
  Supplier
} from '../../types/domain';
import { AppShellLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DietIndicator,
  InputField,
  KpiStatCard,
  Modal,
  SelectField,
  SkeletonBlock
} from '../../components/ui/Primitives';

// ============================================================================
// 1. MENU & STANDARDIZED RECIPES / FOOD COSTING (/app/recipes — Module 03)
// ============================================================================
export const RecipesAndMenuPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const canEdit = hasRole(['OWNER', 'KITCHEN_MANAGER']);

  const [tab, setTab] = useState<'menu' | 'recipes'>('menu');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [recipes, setRecipes] = useState<RecipeWithCosting[]>([]);
  const [invItems, setInvItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Menu Item Modal
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemCat, setItemCat] = useState('Main Course');
  const [itemDiet, setItemDiet] = useState<DietType>('VEG');
  const [itemPrice, setItemPrice] = useState('249');
  const [itemTax, setItemTax] = useState('5');
  const [itemPrep, setItemPrep] = useState('15');
  const [itemDesc, setItemDesc] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemFeatured, setItemFeatured] = useState(false);

  // Recipe Modal
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [recItemId, setRecItemId] = useState('');
  const [recYieldQty, setRecYieldQty] = useState('1');
  const [recYieldUnit, setRecYieldUnit] = useState('portion');
  const [recLossPct, setRecLossPct] = useState('5');
  const [recSopText, setRecSopText] = useState('');
  const [recLines, setRecLines] = useState<
    Array<{ inv_item_id: string; qty_required: string; unit: string }>
  >([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [menuList, recList, invRes] = await Promise.all([
        apiClient.listMenuWithCosting(),
        apiClient.listRecipes(),
        apiClient.listInventory()
      ]);
      setMenuItems(menuList);
      setRecipes(recList);
      setInvItems(invRes.items);
    } catch (err) {
      showToast('error', 'Load Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openMenuModal = (it?: MenuItem) => {
    if (it) {
      setEditingItemId(it.item_id);
      setItemName(it.name);
      setItemSku(it.sku);
      setItemCat(it.category);
      setItemDiet(it.diet_type);
      setItemPrice(String(it.selling_price));
      setItemTax(String(it.tax_rate_pct));
      setItemPrep(String(it.prep_time_mins));
      setItemDesc(it.description);
      setItemImageUrl(it.image_url);
      setItemFeatured(it.is_featured);
    } else {
      setEditingItemId('');
      setItemName('');
      setItemSku('');
      setItemCat('Main Course');
      setItemDiet('VEG');
      setItemPrice('249');
      setItemTax('5');
      setItemPrep('15');
      setItemDesc('');
      setItemImageUrl('');
      setItemFeatured(false);
    }
    setMenuModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const up = await apiClient.uploadDriveFile({
          folderKey: 'MENU_IMAGES',
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          base64Data: String(reader.result || ''),
          isPublicReadable: true
        });
        setItemImageUrl(up.imageUrl);
        showToast('success', 'Photo Uploaded to Drive');
      } catch (err) {
        showToast('error', 'Upload Failed', (err as Error).message);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.saveMenuItem({
        item_id: editingItemId || undefined,
        sku: itemSku,
        name: itemName,
        category: itemCat,
        diet_type: itemDiet,
        selling_price: Number(itemPrice),
        tax_rate_pct: Number(itemTax),
        prep_time_mins: Number(itemPrep),
        description: itemDesc,
        image_url: itemImageUrl,
        is_featured: itemFeatured,
        is_available: true
      });
      showToast('success', 'Menu Item Saved');
      setMenuModalOpen(false);
      await load();
    } catch (err) {
      showToast('error', 'Save Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const openRecipeModal = (item?: MenuItem, existingRec?: RecipeWithCosting) => {
    const targetItemId = existingRec?.item_id || item?.item_id || menuItems[0]?.item_id || '';
    setRecItemId(targetItemId);
    if (existingRec) {
      setRecYieldQty(String(existingRec.yield_qty));
      setRecYieldUnit(existingRec.yield_unit);
      setRecLossPct(String(existingRec.loss_pct));
      setRecSopText((existingRec.sop_steps || []).join('\n'));
      setRecLines(
        existingRec.ingredients.map((ln) => ({
          inv_item_id: ln.inv_item_id,
          qty_required: String(ln.qty_required),
          unit: ln.unit
        }))
      );
    } else {
      setRecYieldQty('1');
      setRecYieldUnit('portion');
      setRecLossPct('5');
      setRecSopText('');
      setRecLines(
        invItems.length > 0
          ? [
              {
                inv_item_id: invItems[0].inv_item_id,
                qty_required: '100',
                unit: invItems[0].base_unit
              }
            ]
          : []
      );
    }
    setRecipeModalOpen(true);
  };

  const recipeCostPreview = useMemo(() => {
    const invMap = new Map(invItems.map((i) => [i.inv_item_id, i]));
    const targetMenu = menuItems.find((m) => m.item_id === recItemId);
    try {
      const resolved = recLines
        .map((ln) => {
          const inv = invMap.get(ln.inv_item_id);
          if (!inv) return null;
          return {
            qty_required: Number(ln.qty_required || 0),
            unit: ln.unit || inv.base_unit,
            base_unit: inv.base_unit,
            avg_unit_cost: inv.avg_unit_cost
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      return computeRecipeCostPreview(
        resolved,
        Number(recYieldQty || 1),
        Number(recLossPct || 0),
        targetMenu?.selling_price || 0
      );
    } catch {
      return null;
    }
  }, [recLines, invItems, menuItems, recItemId, recYieldQty, recLossPct]);

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.saveRecipe({
        item_id: recItemId,
        yield_qty: Number(recYieldQty || 1),
        yield_unit: recYieldUnit,
        loss_pct: Number(recLossPct || 0),
        sop_steps: recSopText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        ingredients: recLines.map((ln) => ({
          inv_item_id: ln.inv_item_id,
          qty_required: Number(ln.qty_required),
          unit: ln.unit
        }))
      });
      showToast('success', 'Recipe & Food Cost Updated');
      setRecipeModalOpen(false);
      await load();
    } catch (err) {
      showToast('error', 'Recipe Save Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="Menu, Standardized Recipes & Food Cost"
      subtitle="Digital BOMs, yield loss adjustments & dish profitability"
      actions={
        canEdit ? (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => openRecipeModal()}>
              + Recipe BOM
            </Button>
            <Button size="sm" onClick={() => openMenuModal()} icon={<Plus className="w-4 h-4" />}>
              New Dish
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              tab === 'menu'
                ? 'bg-brand-500 text-white border-brand-500'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Menu Catalog ({menuItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('recipes')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              tab === 'recipes'
                ? 'bg-brand-500 text-white border-brand-500'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Standardized Recipes ({recipes.length})
          </button>
        </div>

        {loading ? (
          <SkeletonBlock className="h-72" />
        ) : tab === 'menu' ? (
          <DataTable
            rows={menuItems}
            searchText={(m) => `${m.name} ${m.sku} ${m.category}`}
            searchPlaceholder="Search dish name, SKU, or category..."
            columns={[
              {
                key: 'name',
                header: 'Dish',
                sortValue: (m) => m.name,
                render: (m) => (
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{m.name}</span>
                      <DietIndicator dietType={m.diet_type} showLabel={false} />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {m.sku} • {m.category}
                    </p>
                  </div>
                )
              },
              {
                key: 'price',
                header: 'Price',
                align: 'right',
                sortValue: (m) => m.selling_price,
                render: (m) => formatInr(m.selling_price)
              },
              {
                key: 'cost',
                header: 'Recipe Cost',
                align: 'right',
                sortValue: (m) => m.calculated_cost || 0,
                render: (m) =>
                  m.has_recipe ? formatInr(m.calculated_cost) : <Badge tone="amber">No BOM</Badge>
              },
              {
                key: 'fc',
                header: 'Food Cost %',
                align: 'right',
                sortValue: (m) => m.food_cost_pct || 0,
                render: (m) => (
                  <Badge tone={m.is_high_food_cost ? 'red' : 'green'}>
                    {m.food_cost_pct || 0}%
                  </Badge>
                )
              },
              {
                key: 'avail',
                header: 'Status',
                render: (m) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiClient.toggleMenuAvailability(m.item_id, !m.is_available);
                      showToast('info', `${m.name} ${!m.is_available ? 'Enabled' : "86'd"}`);
                      void load();
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      m.is_available
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {m.is_available ? 'Available' : 'Out of Stock'}
                  </button>
                )
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (m) =>
                  canEdit ? (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openMenuModal(m)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openRecipeModal(m)}>
                        BOM
                      </Button>
                    </div>
                  ) : null
              }
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recipes.map((rec) => (
              <Card key={rec.recipe_id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{rec.item_name}</h3>
                    <p className="text-xs text-slate-500">
                      Yield: {rec.yield_qty} {rec.yield_unit} • Trim/Cook Loss: {rec.loss_pct}%
                    </p>
                  </div>
                  <Badge tone={rec.is_high_food_cost ? 'red' : 'green'}>
                    FC: {rec.food_cost_pct}%
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-slate-400">Sell Price</p>
                    <p className="font-bold tabular-nums">{formatInr(rec.selling_price)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Portion Cost</p>
                    <p className="font-bold tabular-nums">{formatInr(rec.calculated_cost)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Margin</p>
                    <p className="font-bold text-kitchen-700 tabular-nums">
                      {formatInr(rec.contribution_margin)}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-1">
                  {rec.ingredients.map((ln, idx) => (
                    <div key={idx} className="flex justify-between text-slate-600">
                      <span>
                        {ln.inv_name} ({ln.qty_required} {ln.unit})
                      </span>
                      <span className="tabular-nums">{formatInr(ln.line_cost)}</span>
                    </div>
                  ))}
                </div>

                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openRecipeModal(undefined, rec)}
                  >
                    Edit Recipe &amp; SOP
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Menu Item Modal */}
      <Modal
        open={menuModalOpen}
        onClose={() => setMenuModalOpen(false)}
        title={editingItemId ? 'Edit Menu Item' : 'Create Menu Item'}
      >
        <form onSubmit={handleSaveMenuItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Dish Name"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
            <InputField
              label="SKU (unique)"
              placeholder="Auto-generated if empty"
              value={itemSku}
              onChange={(e) => setItemSku(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <InputField
              label="Category"
              required
              value={itemCat}
              onChange={(e) => setItemCat(e.target.value)}
            />
            <SelectField
              label="Diet Type"
              value={itemDiet}
              onChange={(e) => setItemDiet(e.target.value as DietType)}
              options={[
                { value: 'VEG', label: 'Veg' },
                { value: 'NONVEG', label: 'Non-Veg' },
                { value: 'VEGAN', label: 'Vegan' },
                { value: 'JAIN', label: 'Jain' }
              ]}
            />
            <InputField
              label="Prep Time (mins)"
              type="number"
              min={1}
              value={itemPrep}
              onChange={(e) => setItemPrep(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Selling Price (INR)"
              type="number"
              step="0.01"
              required
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
            />
            <InputField
              label="GST Rate (%)"
              type="number"
              step="0.1"
              value={itemTax}
              onChange={(e) => setItemTax(e.target.value)}
            />
          </div>
          <InputField
            label="Description"
            value={itemDesc}
            onChange={(e) => setItemDesc(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Dish Photo (Upload to Google Drive or paste URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={itemImageUrl}
                onChange={(e) => setItemImageUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
              <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={itemFeatured}
              onChange={(e) => setItemFeatured(e.target.checked)}
              className="accent-brand-500"
            />
            Feature on Homepage
          </label>
          <Button type="submit" loading={busy} className="w-full">
            Save Menu Item
          </Button>
        </form>
      </Modal>

      {/* Recipe Builder Modal */}
      <Modal
        open={recipeModalOpen}
        onClose={() => setRecipeModalOpen(false)}
        title="Standardized Digital Recipe (BOM)"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveRecipe} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <SelectField
                label="Menu Dish"
                value={recItemId}
                onChange={(e) => setRecItemId(e.target.value)}
                options={menuItems.map((m) => ({
                  value: m.item_id,
                  label: `${m.name} (${formatInr(m.selling_price)})`
                }))}
              />
            </div>
            <InputField
              label="Batch Yield Qty"
              type="number"
              step="0.1"
              min={0.1}
              value={recYieldQty}
              onChange={(e) => setRecYieldQty(e.target.value)}
            />
            <InputField
              label="Prep Loss %"
              type="number"
              min={0}
              max={85}
              value={recLossPct}
              onChange={(e) => setRecLossPct(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase text-slate-500">
                Ingredients &amp; Packaging Lines
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setRecLines((prev) => [
                    ...prev,
                    {
                      inv_item_id: invItems[0]?.inv_item_id || '',
                      qty_required: '50',
                      unit: invItems[0]?.base_unit || 'g'
                    }
                  ])
                }
              >
                + Add Line
              </Button>
            </div>

            {recLines.map((ln, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <select
                    value={ln.inv_item_id}
                    onChange={(e) =>
                      setRecLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, inv_item_id: e.target.value } : row
                        )
                      )
                    }
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs"
                  >
                    {invItems.map((inv) => (
                      <option key={inv.inv_item_id} value={inv.inv_item_id}>
                        {inv.name} ({formatInr(inv.avg_unit_cost)}/{inv.base_unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={ln.qty_required}
                    onChange={(e) =>
                      setRecLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, qty_required: e.target.value } : row
                        )
                      )
                    }
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="col-span-2">
                  <select
                    value={ln.unit}
                    onChange={(e) =>
                      setRecLines((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                      )
                    }
                    className="w-full h-10 px-2 rounded-xl border border-slate-200 text-xs"
                  >
                    {['g', 'kg', 'ml', 'l', 'pcs'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => setRecLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                    aria-label="Remove line"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {recipeCostPreview && (
            <div className="p-3 rounded-xl bg-cream-100 border border-amber-200/70 flex flex-wrap justify-between gap-2 text-xs">
              <span>
                Per-Portion Cost: <strong>{formatInr(recipeCostPreview.perPortionCost)}</strong>
              </span>
              <span>
                Food Cost %:{' '}
                <strong
                  className={
                    recipeCostPreview.foodCostPct > 35 ? 'text-rose-600' : 'text-kitchen-700'
                  }
                >
                  {recipeCostPreview.foodCostPct}%
                </strong>
              </span>
              <span>
                Contribution Margin: <strong>{formatInr(recipeCostPreview.contributionMargin)}</strong>
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Kitchen Prep SOP Steps (one per line)
            </label>
            <textarea
              rows={3}
              value={recSopText}
              onChange={(e) => setRecSopText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <Button type="submit" loading={busy} className="w-full" icon={<ChefHat className="w-4 h-4" />}>
            Save Standardized Recipe
          </Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 2. INVENTORY, FIFO BATCHES, WASTAGE & RECONCILIATION (/app/inventory — Module 04)
// ============================================================================
export const InventoryManagementPage: React.FC = () => {
  const { showToast } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [expiringCount, setExpiringCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stock' | 'movements'>('stock');

  // SKU Modal
  const [skuModalOpen, setSkuModalOpen] = useState(false);
  const [skuId, setSkuId] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuCat, setSkuCat] = useState<'RAW' | 'PACKAGING' | 'CLEANING'>('RAW');
  const [skuUnit, setSkuUnit] = useState<'g' | 'kg' | 'ml' | 'l' | 'pcs'>('g');
  const [skuOpening, setSkuOpening] = useState('0');
  const [skuReorder, setSkuReorder] = useState('500');
  const [skuPar, setSkuPar] = useState('2000');
  const [skuCost, setSkuCost] = useState('0.5');
  const [skuSupId, setSkuSupId] = useState('');

  // Wastage / Reconcile Modal
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjMode, setAdjMode] = useState<'WASTAGE' | 'RECONCILE'>('WASTAGE');
  const [adjInvId, setAdjInvId] = useState('');
  const [adjQty, setAdjQty] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inv, movs, sups] = await Promise.all([
        apiClient.listInventory(),
        apiClient.listStockMovements(150),
        apiClient.listSuppliers()
      ]);
      setItems(inv.items);
      setExpiringCount(inv.expiringSoonBatches.length);
      setLowStockCount(inv.lowStockCount);
      setMovements(movs);
      setSuppliers(sups);
      if (inv.items.length > 0 && !adjInvId) setAdjInvId(inv.items[0].inv_item_id);
    } catch (err) {
      showToast('error', 'Inventory Load Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [adjInvId, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSku = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.saveInventoryItem({
        inv_item_id: skuId || undefined,
        name: skuName,
        category: skuCat,
        base_unit: skuUnit,
        current_stock: Number(skuOpening),
        reorder_level: Number(skuReorder),
        par_level: Number(skuPar),
        avg_unit_cost: Number(skuCost),
        preferred_supplier_id: skuSupId
      });
      showToast('success', 'Inventory SKU Saved');
      setSkuModalOpen(false);
      await load();
    } catch (err) {
      showToast('error', 'Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.logWastageOrReconcile({
        mode: adjMode,
        inv_item_id: adjInvId,
        qty_or_physical: Number(adjQty),
        reason: adjReason
      });
      showToast('success', 'Stock Updated', `New stock: ${res.new_stock}`);
      setAdjOpen(false);
      setAdjQty('');
      setAdjReason('');
      await load();
    } catch (err) {
      showToast('error', 'Adjustment Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const totalStockValue = items.reduce((a, b) => a + b.stock_value, 0);

  return (
    <AppShellLayout
      title="Inventory, Batches & Wastage"
      subtitle="Real-time FIFO stock, expiry tracking & physical reconciliation"
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const res = await apiClient.scanLowStockPRs();
              showToast(
                'info',
                'Low-Stock Scan Complete',
                `Drafted ${res.draftedPos} PR(s) for ${res.lowStockItems} low SKUs.`
              );
            }}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Scan Reorders
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAdjOpen(true)}
            icon={<Scale className="w-4 h-4" />}
          >
            Waste / Reconcile
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setSkuId('');
              setSkuName('');
              setSkuModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            Add SKU
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiStatCard
            label="Total Stock Valuation"
            value={formatInr(totalStockValue)}
            icon={<Boxes className="w-5 h-5" />}
            tone="brand"
          />
          <KpiStatCard
            label="Low Stock Alerts"
            value={lowStockCount}
            icon={<AlertTriangle className="w-5 h-5" />}
            tone={lowStockCount > 0 ? 'amber' : 'green'}
          />
          <KpiStatCard
            label="Batches Expiring (<=3d)"
            value={expiringCount}
            icon={<AlertTriangle className="w-5 h-5" />}
            tone={expiringCount > 0 ? 'red' : 'green'}
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('stock')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              tab === 'stock'
                ? 'bg-brand-500 text-white border-brand-500'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            SKU Stock ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('movements')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              tab === 'movements'
                ? 'bg-brand-500 text-white border-brand-500'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Stock &amp; Wastage Ledger ({movements.length})
          </button>
        </div>

        {loading ? (
          <SkeletonBlock className="h-72" />
        ) : tab === 'stock' ? (
          <DataTable
            rows={items}
            searchText={(i) => `${i.name} ${i.category} ${i.storage_zone}`}
            searchPlaceholder="Search raw materials or packaging..."
            columns={[
              {
                key: 'name',
                header: 'SKU',
                sortValue: (i) => i.name,
                render: (i) => (
                  <div>
                    <p className="font-bold text-slate-900">{i.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {i.category} • {i.storage_zone}
                    </p>
                  </div>
                )
              },
              {
                key: 'stock',
                header: 'Current Stock',
                align: 'right',
                sortValue: (i) => i.current_stock,
                render: (i) => (
                  <span className={i.is_low_stock ? 'text-rose-600 font-bold' : 'font-semibold'}>
                    {i.current_stock} {i.base_unit}
                  </span>
                )
              },
              {
                key: 'reorder',
                header: 'Reorder / Par',
                align: 'right',
                render: (i) => `${i.reorder_level} / ${i.par_level} ${i.base_unit}`
              },
              {
                key: 'cost',
                header: 'Avg Cost',
                align: 'right',
                render: (i) => `${formatInr(i.avg_unit_cost)} / ${i.base_unit}`
              },
              {
                key: 'batches',
                header: 'Active Batches',
                render: (i) => (
                  <Badge tone={i.is_low_stock ? 'amber' : 'green'}>
                    {i.active_batches.length} FIFO batch(es)
                  </Badge>
                )
              },
              {
                key: 'edit',
                header: 'Edit',
                render: (i) => (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSkuId(i.inv_item_id);
                      setSkuName(i.name);
                      setSkuCat(i.category);
                      setSkuUnit(i.base_unit);
                      setSkuReorder(String(i.reorder_level));
                      setSkuPar(String(i.par_level));
                      setSkuCost(String(i.avg_unit_cost));
                      setSkuSupId(i.preferred_supplier_id);
                      setSkuModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                )
              }
            ]}
          />
        ) : (
          <DataTable
            rows={movements}
            searchText={(m) => `${m.item_name} ${m.move_type} ${m.reason}`}
            columns={[
              {
                key: 'date',
                header: 'Timestamp',
                render: (m) => <span className="text-xs">{formatDateTime(m.created_at)}</span>
              },
              {
                key: 'item',
                header: 'SKU',
                render: (m) => <span className="font-semibold">{m.item_name}</span>
              },
              {
                key: 'type',
                header: 'Type',
                render: (m) => (
                  <Badge
                    tone={
                      m.move_type === 'GRN_IN'
                        ? 'green'
                        : m.move_type === 'WASTAGE'
                        ? 'red'
                        : 'blue'
                    }
                  >
                    {m.move_type}
                  </Badge>
                )
              },
              {
                key: 'delta',
                header: 'Qty Delta',
                align: 'right',
                render: (m) => (
                  <span className={m.qty_delta < 0 ? 'text-rose-600' : 'text-kitchen-700'}>
                    {m.qty_delta > 0 ? `+${m.qty_delta}` : m.qty_delta} {m.base_unit}
                  </span>
                )
              },
              {
                key: 'reason',
                header: 'Reason / Ref',
                render: (m) => <span className="text-xs text-slate-500">{m.reason}</span>
              }
            ]}
          />
        )}
      </div>

      {/* Add/Edit SKU Modal */}
      <Modal
        open={skuModalOpen}
        onClose={() => setSkuModalOpen(false)}
        title={skuId ? 'Edit Inventory SKU' : 'Add Inventory SKU'}
      >
        <form onSubmit={handleSaveSku} className="space-y-4">
          <InputField
            label="Ingredient / Packaging Name"
            required
            value={skuName}
            onChange={(e) => setSkuName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Category"
              value={skuCat}
              onChange={(e) => setSkuCat(e.target.value as 'RAW' | 'PACKAGING' | 'CLEANING')}
              options={[
                { value: 'RAW', label: 'Raw Material' },
                { value: 'PACKAGING', label: 'Packaging' },
                { value: 'CLEANING', label: 'Cleaning / Ops' }
              ]}
            />
            <SelectField
              label="Base Unit"
              value={skuUnit}
              onChange={(e) => setSkuUnit(e.target.value as 'g' | 'kg' | 'ml' | 'l' | 'pcs')}
              options={[
                { value: 'g', label: 'Grams (g)' },
                { value: 'kg', label: 'Kilograms (kg)' },
                { value: 'ml', label: 'Milliliters (ml)' },
                { value: 'l', label: 'Liters (l)' },
                { value: 'pcs', label: 'Pieces (pcs)' }
              ]}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {!skuId && (
              <InputField
                label="Opening Qty"
                type="number"
                step="0.01"
                value={skuOpening}
                onChange={(e) => setSkuOpening(e.target.value)}
              />
            )}
            <InputField
              label="Reorder Level"
              type="number"
              value={skuReorder}
              onChange={(e) => setSkuReorder(e.target.value)}
            />
            <InputField
              label="Par Level"
              type="number"
              value={skuPar}
              onChange={(e) => setSkuPar(e.target.value)}
            />
            <InputField
              label="Cost / Base Unit"
              type="number"
              step="0.001"
              value={skuCost}
              onChange={(e) => setSkuCost(e.target.value)}
            />
          </div>
          <SelectField
            label="Preferred Supplier"
            value={skuSupId}
            onChange={(e) => setSkuSupId(e.target.value)}
            options={[
              { value: '', label: 'None assigned' },
              ...suppliers.map((s) => ({ value: s.supplier_id, label: s.name }))
            ]}
          />
          <Button type="submit" loading={busy} className="w-full">
            Save Inventory SKU
          </Button>
        </form>
      </Modal>

      {/* Wastage & Reconciliation Modal */}
      <Modal
        open={adjOpen}
        onClose={() => setAdjOpen(false)}
        title="Log Wastage or Reconcile Physical Stock"
      >
        <form onSubmit={handleAdjustment} className="space-y-4">
          <SelectField
            label="Mode"
            value={adjMode}
            onChange={(e) => setAdjMode(e.target.value as 'WASTAGE' | 'RECONCILE')}
            options={[
              { value: 'WASTAGE', label: 'Record Wastage / Spoilage' },
              { value: 'RECONCILE', label: 'Physical Count Reconciliation' }
            ]}
          />
          <SelectField
            label="Inventory SKU"
            value={adjInvId}
            onChange={(e) => setAdjInvId(e.target.value)}
            options={items.map((i) => ({
              value: i.inv_item_id,
              label: `${i.name} (System: ${i.current_stock} ${i.base_unit})`
            }))}
          />
          <InputField
            label={adjMode === 'WASTAGE' ? 'Wasted Quantity (in base unit)' : 'Actual Physical Count'}
            type="number"
            step="0.01"
            required
            value={adjQty}
            onChange={(e) => setAdjQty(e.target.value)}
          />
          <InputField
            label="Reason / Notes"
            required={adjMode === 'WASTAGE'}
            placeholder="e.g. Expired dairy / Weekly physical audit"
            value={adjReason}
            onChange={(e) => setAdjReason(e.target.value)}
          />
          <Button type="submit" loading={busy} className="w-full">
            Record Stock Entry
          </Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 3. PROCUREMENT, SUPPLIERS, POs & GRN (/app/procurement — Module 05)
// ============================================================================
export const ProcurementSuppliersPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const isOwner = hasRole(['OWNER']);
  const canPay = hasRole(['OWNER', 'ACCOUNTANT']);

  const [tab, setTab] = useState<'pos' | 'grns' | 'suppliers'>('pos');
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [grns, setGrns] = useState<GrnRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [invItems, setInvItems] = useState<InventoryItem[]>([]);
  const [priceMatrix, setPriceMatrix] = useState<
    Array<{
      inv_item_id: string;
      item_name: string;
      base_unit: string;
      supplier_name: string;
      last_unit_cost: number;
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  // Supplier Modal
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supGstin, setSupGstin] = useState('');

  // PO Modal
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poSupId, setPoSupId] = useState('');
  const [poInvId, setPoInvId] = useState('');
  const [poQty, setPoQty] = useState('10');
  const [poUnit, setPoUnit] = useState('kg');
  const [poPrice, setPoPrice] = useState('120');

  // GRN Modal
  const [grnModalOpen, setGrnModalOpen] = useState(false);
  const [grnPoId, setGrnPoId] = useState('');
  const [grnSupId, setGrnSupId] = useState('');
  const [grnInvNum, setGrnInvNum] = useState('');
  const [grnInvId, setGrnInvId] = useState('');
  const [grnQty, setGrnQty] = useState('10');
  const [grnUnit, setGrnUnit] = useState('kg');
  const [grnCost, setGrnCost] = useState('120');
  const [grnExpiry, setGrnExpiry] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [poList, grnList, supList, invRes, prices] = await Promise.all([
        apiClient.listPurchaseOrders(),
        apiClient.listGrnRecords(),
        apiClient.listSuppliers(),
        apiClient.listInventory(),
        apiClient.getSupplierPriceComparison()
      ]);
      setPos(poList);
      setGrns(grnList);
      setSuppliers(supList);
      setInvItems(invRes.items);
      setPriceMatrix(prices);
      if (supList.length > 0 && !poSupId) {
        setPoSupId(supList[0].supplier_id);
        setGrnSupId(supList[0].supplier_id);
      }
      if (invRes.items.length > 0 && !poInvId) {
        setPoInvId(invRes.items[0].inv_item_id);
        setGrnInvId(invRes.items[0].inv_item_id);
      }
    } catch (err) {
      showToast('error', 'Procurement Load Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [poInvId, poSupId, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.saveSupplier({
        name: supName,
        contact_person: supContact,
        phone: supPhone,
        email: supEmail,
        gstin: supGstin
      });
      showToast('success', 'Supplier Saved');
      setSupModalOpen(false);
      setSupName('');
      await load();
    } catch (err) {
      showToast('error', 'Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invItems.find((i) => i.inv_item_id === poInvId);
    setBusy(true);
    try {
      await apiClient.createPurchaseOrder({
        supplier_id: poSupId,
        submitForApproval: true,
        items: [
          {
            inv_item_id: poInvId,
            name: inv?.name || poInvId,
            qty: Number(poQty),
            unit: poUnit,
            unit_price: Number(poPrice),
            tax_pct: 5
          }
        ]
      });
      showToast('success', 'Purchase Order Submitted');
      setPoModalOpen(false);
      await load();
    } catch (err) {
      showToast('error', 'PO Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordGrn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.recordGrn({
        po_id: grnPoId || undefined,
        supplier_id: grnSupId,
        invoice_number: grnInvNum,
        items_received: [
          {
            inv_item_id: grnInvId,
            qty_received: Number(grnQty),
            unit: grnUnit,
            unit_cost: Number(grnCost),
            tax_pct: 5,
            expiry_date: grnExpiry
          }
        ]
      });
      showToast(
        'success',
        'GRN Recorded',
        `${res.recostedRecipes} recipe(s) automatically re-costed.`
      );
      setGrnModalOpen(false);
      setGrnInvNum('');
      await load();
    } catch (err) {
      showToast('error', 'GRN Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="Procurement, POs & Suppliers"
      subtitle="Purchase requisitions, approvals, GRNs & vendor payables"
      actions={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setSupModalOpen(true)}>
            + Supplier
          </Button>
          <Button size="sm" variant="outline" onClick={() => setGrnModalOpen(true)}>
            + Record GRN
          </Button>
          <Button size="sm" onClick={() => setPoModalOpen(true)} icon={<PackageCheck className="w-4 h-4" />}>
            New PO
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'pos' as const, label: `Purchase Orders (${pos.length})` },
            { id: 'grns' as const, label: `GRN & Invoices (${grns.length})` },
            { id: 'suppliers' as const, label: `Suppliers & Prices (${suppliers.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border shrink-0 ${
                tab === t.id
                  ? 'bg-brand-500 text-white border-brand-500'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonBlock className="h-72" />
        ) : tab === 'pos' ? (
          <DataTable
            rows={pos}
            searchText={(p) => `${p.po_number} ${p.supplier_name} ${p.status}`}
            columns={[
              {
                key: 'po',
                header: 'PO #',
                render: (p) => (
                  <div>
                    <p className="font-bold text-slate-900">{p.po_number}</p>
                    <p className="text-[11px] text-slate-400">{p.expected_date}</p>
                  </div>
                )
              },
              { key: 'sup', header: 'Supplier', render: (p) => p.supplier_name },
              {
                key: 'total',
                header: 'Total',
                align: 'right',
                render: (p) => formatInr(p.total_amount)
              },
              {
                key: 'status',
                header: 'Status',
                render: (p) => (
                  <Badge
                    tone={
                      p.status === 'APPROVED' || p.status === 'RECEIVED'
                        ? 'green'
                        : p.status === 'CANCELLED'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {p.status}
                  </Badge>
                )
              },
              {
                key: 'act',
                header: 'Actions',
                render: (p) =>
                  isOwner && (p.status === 'PENDING_APPROVAL' || p.status === 'PR_DRAFT') ? (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="kitchen"
                        onClick={async () => {
                          await apiClient.approvePurchaseOrder(p.po_id, true);
                          showToast('success', 'PO Approved');
                          void load();
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await apiClient.approvePurchaseOrder(p.po_id, false);
                          showToast('info', 'PO Rejected');
                          void load();
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : null
              }
            ]}
          />
        ) : tab === 'grns' ? (
          <DataTable
            rows={grns}
            searchText={(g) => `${g.invoice_number} ${g.supplier_name}`}
            columns={[
              {
                key: 'inv',
                header: 'Invoice #',
                render: (g) => (
                  <div>
                    <p className="font-bold">{g.invoice_number}</p>
                    <p className="text-[11px] text-slate-400">{g.invoice_date}</p>
                  </div>
                )
              },
              { key: 'sup', header: 'Supplier', render: (g) => g.supplier_name },
              {
                key: 'amt',
                header: 'Amount',
                align: 'right',
                render: (g) => formatInr(g.total_amount)
              },
              {
                key: 'pay',
                header: 'Payment',
                render: (g) => (
                  <Badge tone={g.payment_status === 'PAID' ? 'green' : 'amber'}>
                    {g.payment_status}
                  </Badge>
                )
              },
              {
                key: 'act',
                header: 'Settle',
                render: (g) =>
                  canPay && g.payment_status !== 'PAID' ? (
                    <Button
                      size="sm"
                      variant="kitchen"
                      onClick={async () => {
                        await apiClient.recordSupplierPayment({
                          grn_id: g.grn_id,
                          amount_paid: g.total_amount,
                          payment_mode: 'BANK'
                        });
                        showToast('success', 'Supplier Invoice Marked Paid');
                        void load();
                      }}
                    >
                      Mark Paid
                    </Button>
                  ) : null
              }
            ]}
          />
        ) : (
          <div className="space-y-6">
            <DataTable
              rows={suppliers}
              searchText={(s) => `${s.name} ${s.category} ${s.gstin}`}
              columns={[
                { key: 'name', header: 'Supplier', render: (s) => <strong>{s.name}</strong> },
                { key: 'cat', header: 'Category', render: (s) => s.category },
                { key: 'gst', header: 'GSTIN', render: (s) => s.gstin || '—' },
                {
                  key: 'bal',
                  header: 'Outstanding',
                  align: 'right',
                  render: (s) => formatInr(s.outstanding_balance)
                }
              ]}
            />
            {priceMatrix.length > 0 && (
              <Card className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Supplier Last-Paid Price Comparison
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {priceMatrix.slice(0, 12).map((pm, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <p className="font-bold text-slate-900">{pm.item_name}</p>
                      <p className="text-slate-500">{pm.supplier_name}</p>
                      <p className="text-brand-600 font-bold mt-1">
                        {formatInr(pm.last_unit_cost)} / {pm.base_unit}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Supplier Modal */}
      <Modal open={supModalOpen} onClose={() => setSupModalOpen(false)} title="Add Supplier">
        <form onSubmit={handleSaveSupplier} className="space-y-3">
          <InputField label="Supplier Name" required value={supName} onChange={(e) => setSupName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Contact Person" value={supContact} onChange={(e) => setSupContact(e.target.value)} />
            <InputField label="Phone" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Email" type="email" value={supEmail} onChange={(e) => setSupEmail(e.target.value)} />
            <InputField label="GSTIN" value={supGstin} onChange={(e) => setSupGstin(e.target.value)} />
          </div>
          <Button type="submit" loading={busy} className="w-full">Save Supplier</Button>
        </form>
      </Modal>

      {/* PO Modal */}
      <Modal open={poModalOpen} onClose={() => setPoModalOpen(false)} title="Create Purchase Order">
        <form onSubmit={handleCreatePo} className="space-y-3">
          <SelectField
            label="Supplier"
            value={poSupId}
            onChange={(e) => setPoSupId(e.target.value)}
            options={suppliers.map((s) => ({ value: s.supplier_id, label: s.name }))}
          />
          <SelectField
            label="Inventory Item"
            value={poInvId}
            onChange={(e) => setPoInvId(e.target.value)}
            options={invItems.map((i) => ({ value: i.inv_item_id, label: i.name }))}
          />
          <div className="grid grid-cols-3 gap-2">
            <InputField label="Qty" type="number" step="0.1" value={poQty} onChange={(e) => setPoQty(e.target.value)} />
            <SelectField
              label="Unit"
              value={poUnit}
              onChange={(e) => setPoUnit(e.target.value)}
              options={['kg', 'g', 'l', 'ml', 'pcs'].map((u) => ({ value: u, label: u }))}
            />
            <InputField label="Unit Price" type="number" step="0.01" value={poPrice} onChange={(e) => setPoPrice(e.target.value)} />
          </div>
          <Button type="submit" loading={busy} className="w-full">Submit PO for Approval</Button>
        </form>
      </Modal>

      {/* GRN Modal */}
      <Modal open={grnModalOpen} onClose={() => setGrnModalOpen(false)} title="Record Goods Received Note (GRN)">
        <form onSubmit={handleRecordGrn} className="space-y-3">
          <SelectField
            label="Linked Approved PO (optional)"
            value={grnPoId}
            onChange={(e) => setGrnPoId(e.target.value)}
            options={[
              { value: '', label: 'Direct Local Purchase' },
              ...pos
                .filter((p) => p.status === 'APPROVED' || p.status === 'PARTIAL_GRN')
                .map((p) => ({ value: p.po_id, label: `${p.po_number} (${p.supplier_name})` }))
            ]}
          />
          <SelectField
            label="Supplier"
            value={grnSupId}
            onChange={(e) => setGrnSupId(e.target.value)}
            options={suppliers.map((s) => ({ value: s.supplier_id, label: s.name }))}
          />
          <InputField label="Invoice Number" required value={grnInvNum} onChange={(e) => setGrnInvNum(e.target.value)} />
          <SelectField
            label="Received SKU"
            value={grnInvId}
            onChange={(e) => setGrnInvId(e.target.value)}
            options={invItems.map((i) => ({ value: i.inv_item_id, label: i.name }))}
          />
          <div className="grid grid-cols-3 gap-2">
            <InputField label="Qty Recv" type="number" step="0.1" value={grnQty} onChange={(e) => setGrnQty(e.target.value)} />
            <SelectField
              label="Unit"
              value={grnUnit}
              onChange={(e) => setGrnUnit(e.target.value)}
              options={['kg', 'g', 'l', 'ml', 'pcs'].map((u) => ({ value: u, label: u }))}
            />
            <InputField label="Unit Price" type="number" step="0.01" value={grnCost} onChange={(e) => setGrnCost(e.target.value)} />
          </div>
          <InputField label="Batch Expiry Date (optional)" type="date" value={grnExpiry} onChange={(e) => setGrnExpiry(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Post GRN &amp; Recalculate Recipes</Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};
