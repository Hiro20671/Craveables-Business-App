from django.contrib import admin
from .models import Category, Product, ProductVariant, ProductBundleItem

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')

class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1

class ProductBundleItemInline(admin.TabularInline):
    model = ProductBundleItem
    fk_name = 'bundle_variant'
    extra = 1

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'is_bundle', 'promo_tag', 'status', 'created_at')
    list_filter = ('category', 'is_bundle', 'status')
    inlines = [ProductVariantInline]

@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ('product', 'name', 'selling_price', 'batch_yield', 'current_finished_stock', 'is_active')
    inlines = [ProductBundleItemInline]

