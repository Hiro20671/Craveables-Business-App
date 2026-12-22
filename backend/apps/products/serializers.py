from decimal import Decimal
from rest_framework import serializers
from .models import Category, Product, ProductVariant, ProductBundleItem


class ProductBundleItemSerializer(serializers.ModelSerializer):
    included_product_name = serializers.CharField(source='included_variant.product.name', read_only=True)
    included_variant_name = serializers.CharField(source='included_variant.name', read_only=True)
    included_display_name = serializers.CharField(source='included_variant.display_name', read_only=True)
    included_price = serializers.DecimalField(source='included_variant.selling_price', max_digits=10, decimal_places=2, read_only=True)
    line_regular_total = serializers.SerializerMethodField()

    class Meta:
        model = ProductBundleItem
        fields = [
            'id', 'included_variant', 'included_product_name', 'included_variant_name',
            'included_display_name', 'included_price', 'quantity', 'custom_note',
            'line_regular_total'
        ]

    def get_line_regular_total(self, obj):
        return round(float(obj.included_variant.selling_price) * int(obj.quantity or 1), 2)


class ProductVariantSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    category_name = serializers.CharField(source='product.category.name', read_only=True)
    display_name = serializers.CharField(read_only=True)
    cost_per_unit = serializers.SerializerMethodField()
    profit_margin = serializers.SerializerMethodField()
    regular_price = serializers.SerializerMethodField()
    bundle_items = ProductBundleItemSerializer(many=True, read_only=True)
    bundle_items_input = serializers.ListField(child=serializers.DictField(), write_only=True, required=False)

    class Meta:
        model = ProductVariant
        fields = [
            'id', 'product', 'product_name', 'category_name', 'name', 'display_name', 'sku',
            'selling_price', 'regular_price', 'batch_yield', 'current_finished_stock',
            'is_active', 'cost_per_unit', 'profit_margin', 'bundle_items',
            'bundle_items_input', 'created_at'
        ]

    def get_regular_price(self, obj):
        items = list(obj.bundle_items.all())
        if items:
            return round(sum(float(i.included_variant.selling_price) * int(i.quantity or 1) for i in items), 2)
        return round(float(obj.selling_price), 2)

    def get_cost_per_unit(self, obj):
        if hasattr(obj, 'recipe') and obj.recipe:
            return round(float(obj.recipe.calculated_cost_per_unit), 2)
        items = list(obj.bundle_items.all())
        if items:
            total = Decimal('0.00')
            for i in items:
                iv = i.included_variant
                if hasattr(iv, 'recipe') and iv.recipe:
                    total += Decimal(str(iv.recipe.calculated_cost_per_unit)) * Decimal(str(i.quantity or 1))
            return round(float(total), 2)
        return 0.00

    def get_profit_margin(self, obj):
        cost = self.get_cost_per_unit(obj)
        sp = float(obj.selling_price)
        if cost > 0 and sp > 0:
            profit = sp - cost
            return round((profit / sp) * 100, 2)
        return 0.00

    def _sync_bundle_items(self, variant, bundle_items_input):
        variant.bundle_items.all().delete()
        for item in bundle_items_input:
            inc_id = item.get('included_variant')
            if not inc_id:
                continue
            qty = max(1, int(float(item.get('quantity', 1) or 1)))
            note = str(item.get('custom_note', '') or '').strip()
            try:
                inc_variant = ProductVariant.objects.get(pk=inc_id)
            except ProductVariant.DoesNotExist:
                continue
            if inc_variant.id == variant.id:
                continue
            ProductBundleItem.objects.create(
                bundle_variant=variant,
                included_variant=inc_variant,
                quantity=qty,
                custom_note=note,
            )

    def create(self, validated_data):
        bundle_items_input = validated_data.pop('bundle_items_input', None)
        variant = super().create(validated_data)
        if bundle_items_input is not None:
            self._sync_bundle_items(variant, bundle_items_input)
        return variant

    def update(self, instance, validated_data):
        bundle_items_input = validated_data.pop('bundle_items_input', None)
        variant = super().update(instance, validated_data)
        if bundle_items_input is not None:
            self._sync_bundle_items(variant, bundle_items_input)
        return variant


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    display_image_url = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'category', 'category_name', 'description',
            'image', 'image_url', 'display_image_url', 'is_bundle', 'promo_tag',
            'status', 'variants', 'created_at', 'updated_at'
        ]

    def get_display_image_url(self, obj):
        if obj.image and obj.image.name:
            try:
                return obj.image.url
            except Exception:
                pass
        return obj.image_url or ''


class CategorySerializer(serializers.ModelSerializer):
    products_count = serializers.IntegerField(source='products.count', read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'products_count', 'created_at']
