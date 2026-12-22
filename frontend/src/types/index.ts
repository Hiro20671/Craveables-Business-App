export type Role = 'ADMIN' | 'STAFF' | 'VIEWER';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  phone_number?: string;
  is_superuser: boolean;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  purchase_orders_count?: number;
  created_at: string;
}

export type StockStatus = 'NORMAL' | 'LOW' | 'OUT_OF_STOCK';

export interface Ingredient {
  id: number;
  name: string;
  supplier: number | null;
  supplier_name: string;
  supplier_name_raw: string;
  purchase_date: string | null;
  purchase_cost: string | number;
  package_size: string | number;
  unit: string;
  cost_per_unit: string | number;
  current_stock: string | number;
  minimum_stock_level: string | number;
  reorder_level: string | number;
  stock_value: string | number;
  stock_status: StockStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface StockTransaction {
  id: number;
  ingredient: number;
  ingredient_name: string;
  unit: string;
  transaction_type: string;
  quantity_change: string | number;
  previous_stock: string | number;
  new_stock: string | number;
  reason: string;
  reference_id: string;
  user_name: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  products_count: number;
}

export interface ProductBundleItem {
  id?: number;
  included_variant: number;
  included_product_name?: string;
  included_variant_name?: string;
  included_display_name?: string;
  included_price?: string | number;
  quantity: number;
  custom_note?: string;
  line_regular_total?: number;
}

export interface ProductVariant {
  id: number;
  product: number;
  product_name: string;
  category_name: string;
  name: string;
  display_name?: string;
  sku: string;
  selling_price: string | number;
  regular_price?: number;
  batch_yield: number;
  current_finished_stock: string | number;
  is_active: boolean;
  cost_per_unit: number;
  profit_margin: number;
  bundle_items?: ProductBundleItem[];
}

export interface Product {
  id: number;
  name: string;
  category: number | null;
  category_name: string;
  description: string;
  image?: string | null;
  image_url: string;
  display_image_url?: string;
  is_bundle?: boolean;
  promo_tag?: string;
  status: 'ACTIVE' | 'ARCHIVED';
  variants: ProductVariant[];
  created_at: string;
}

export interface PackagingItem {
  id: number;
  name: string;
  cost: string | number;
  quantity: string | number;
  cost_per_unit: string | number;
  default_needed_per_batch: string | number;
  cost_per_need: string | number;
  current_stock?: string | number;
  reorder_level?: string | number;
  is_low_stock?: boolean;
}

export interface RecipeIngredient {
  id: number;
  ingredient: number;
  ingredient_name: string;
  ingredient_current_stock: string | number;
  ingredient_stock_status: StockStatus;
  quantity_used: string | number;
  unit: string;
  cost_per_unit: string | number;
  ingredient_cost: string | number;
  notes: string;
}

export interface Recipe {
  id: number;
  product_variant: number;
  variant_name: string;
  product_name: string;
  category_name: string;
  name: string;
  batch_yield: number;
  batch_size_desc: string;
  packaging_cost: string | number;
  shipping_cost: string | number;
  electricity_cost: string | number;
  labor_cost: string | number;
  selling_price: string | number;
  total_ingredient_cost: string | number;
  calculated_packaging_cost: string | number;
  total_overhead_cost: string | number;
  total_batch_cost: string | number;
  calculated_cost_per_unit: string | number;
  profit_per_unit: string | number;
  profit_margin: number;
  profit_margin_percentage: number;
  notes: string;
  recipe_ingredients: RecipeIngredient[];
}

export interface ProductionIngredientUsage {
  id: number;
  ingredient: number;
  ingredient_name: string;
  current_stock?: string | number;
  required_quantity: string | number;
  actual_quantity_used: string | number;
  original_recipe_quantity?: string | number;
  is_additional?: boolean;
  unit: string;
  unit_cost_snapshot: string | number;
  total_cost: string | number;
  notes?: string;
}

export interface ProductionOrder {
  id: number;
  production_number: string;
  order_number_ref?: string;
  customer_inquiry?: number | null;
  recipe: number;
  recipe_name: string;
  product_variant: number;
  product_name: string;
  variant_name: string;
  production_date: string;
  batches_count: string | number;
  planned_yield: number;
  actual_yield: number;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  is_customized?: boolean;
  adjustment_reason?: string;
  adjusted_by_name?: string;
  total_production_cost: string | number;
  cost_per_unit: string | number;
  notes: string;
  ingredient_usages?: ProductionIngredientUsage[];
  created_at: string;
  completed_at: string | null;
}

export interface SaleItem {
  id?: number;
  product_variant: number;
  product_name?: string;
  variant_name?: string;
  display_name?: string;
  quantity: number;
  selling_price: string | number;
  discount: string | number;
  total_price?: string | number;
  historical_unit_cost?: string | number;
  gross_profit?: string | number;
}

export interface SaleOrder {
  id: number;
  receipt_number: string;
  sale_date: string;
  customer_name: string;
  payment_method: string;
  subtotal: string | number;
  discount: string | number;
  total_sales: string | number;
  total_cogs: string | number;
  gross_profit: string | number;
  notes: string;
  items: SaleItem[];
  created_at: string;
}

export interface Expense {
  id: number;
  date: string;
  category: string;
  description: string;
  amount: string | number;
  payment_method: string;
  receipt_reference: string;
  notes: string;
  created_at: string;
}

export interface DashboardStats {
  total_sales: number;
  gross_profit: number;
  operating_expenses: number;
  net_profit: number;
  profit_margin: number;
  units_sold: number;
  inventory_value: number;
  inventory_summary: {
    total_ingredients: number;
    normal: number;
    low_stock: number;
    out_of_stock: number;
  };
  monthly_performance: Array<{
    month: string;
    month_num: number;
    sales: number;
    gross_profit: number;
    expenses: number;
    net_profit: number;
  }>;
  best_sellers: Array<{
    product_name: string;
    total_units: number;
    total_revenue: number;
  }>;
  recent_sales: Array<{
    id: number;
    receipt_number: string;
    sale_date: string;
    total_sales: string | number;
    payment_method: string;
  }>;
  recent_expenses: Array<{
    id: number;
    category: string;
    description: string;
    amount: string | number;
    date: string;
    payment_method: string;
  }>;
  recent_transactions: Array<{
    id: number;
    ingredient__name: string;
    transaction_type: string;
    quantity_change: string | number;
    ingredient__unit: string;
    created_at: string;
    reason: string;
  }>;
  recent_inquiries?: Array<{
    id: number;
    inquiry_number: string;
    customer_name: string;
    customer_phone: string;
    target_date: string | null;
    items_summary: string;
    estimated_total: number | string;
    status: 'PENDING' | 'CONFIRMED' | 'BAKING' | 'COMPLETED' | 'CANCELLED';
    created_at: string;
  }>;
  pending_inquiries_count?: number;
}

export interface CustomerPayment {
  id: number;
  order: number;
  order_number: string;
  customer?: number | null;
  customer_name?: string;
  payment_date: string;
  amount: number | string;
  payment_method: string;
  reference_number: string;
  notes: string;
  recorded_by_name?: string;
  created_at: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  loyalty_card_number?: string;
  loyalty_stamps?: number;
  manual_stamp_adjustment?: number;
  rewards_redeemed?: number;
  reward_notes?: string;
  qualifying_orders_count?: number;
  is_loyalty_eligible?: boolean;
  loyalty_card_removed?: boolean;
  total_orders: number;
  total_ordered_amount: number | string;
  total_paid_amount: number | string;
  total_outstanding_balance: number | string;
  created_at: string;
  updated_at: string;
}

export interface FeaturedOrder {
  id: number;
  title: string;
  description: string;
  image: string;
  image_url?: string;
  media_type?: 'image' | 'video';
  category: string;
  order_type: string;
  order_date: string | null;
  pieces_count: number | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type OrderWorkflowStatus =
  | 'NEW'
  | 'PENDING'
  | 'CONFIRMED'
  | 'AWAITING_PAYMENT'
  | 'SCHEDULED_PRODUCTION'
  | 'BAKING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatusType =
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'UNPAID'
  | 'DUE_SOON'
  | 'OVERDUE';

export interface CustomerInquiry {
  id: number;
  inquiry_number: string;
  shared_order_number?: string;
  customer?: number | null;
  customer_details?: Customer | null;
  customer_name: string;
  customer_phone: string;
  order_type?: string;
  delivery_method?: string;
  delivery_address?: string;
  special_instructions?: string;
  target_date: string | null;
  items_summary: string;
  items_json: Array<{ name: string; price: number; qty: number; notes?: string }>;
  estimated_total: string | number;
  notes: string;
  status: OrderWorkflowStatus;
  payment_type?: string;
  payment_proof?: string | null;
  initial_deposit?: string | number;
  amount_paid?: string | number;
  remaining_balance?: string | number;
  payment_due_date?: string | null;
  payment_status?: PaymentStatusType;
  payment_notes?: string;
  converted_sale?: number | null;
  payments?: CustomerPayment[];
  created_at: string;
  updated_at: string;
}

export interface UpcomingPayment {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  remaining_balance: number;
  amount_paid: number;
  estimated_total: number;
  payment_due_date: string | null;
  days_remaining: number | null;
  payment_status: PaymentStatusType;
}

export interface ReceivablesSummary {
  total_receivables: number;
  unpaid_count: number;
  partial_count: number;
  due_today_count: number;
  due_today_amount: number;
  due_this_week_count: number;
  due_this_week_amount: number;
  overdue_count: number;
  overdue_amount: number;
  upcoming_payments: UpcomingPayment[];
}

export interface CustomerReview {
  id: number;
  customer_name: string;
  customer_location?: string;
  product_name?: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

export interface BusinessSettings {
  id?: number;
  business_name: string;
  tagline: string;
  currency_symbol: string;
  currency_code: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  logo_path: string;
  default_reorder_level: string | number;
  default_minimum_stock: string | number;
  default_target_margin: string | number;
}


export interface CustomerLookupResult {
  found: boolean;
  id?: number;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  loyalty_card_number?: string;
  loyalty_stamps?: number;
  qualifying_orders_count?: number;
  total_orders?: number;
}
