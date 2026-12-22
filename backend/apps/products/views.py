from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from .models import Category, Product, ProductVariant, ProductBundleItem
from .serializers import CategorySerializer, ProductSerializer, ProductVariantSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().prefetch_related(
        'variants__bundle_items__included_variant__product',
        'category'
    ).order_by('-is_bundle', 'name')
    serializer_class = ProductSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    @action(detail=True, methods=['post'], url_path='duplicate')
    def duplicate_product(self, request, pk=None):
        product = self.get_object()
        new_product = Product.objects.create(
            name=f"{product.name} (Copy)",
            category=product.category,
            description=product.description,
            image_url=product.image_url,
            is_bundle=product.is_bundle,
            promo_tag=product.promo_tag,
            status='ACTIVE'
        )
        if product.image and product.image.name:
            new_product.image = product.image
            new_product.save()
        for variant in product.variants.all():
            new_var = ProductVariant.objects.create(
                product=new_product,
                name=variant.name,
                sku=f"{variant.sku}-copy" if variant.sku else '',
                selling_price=variant.selling_price,
                batch_yield=variant.batch_yield,
                current_finished_stock=0
            )
            for bi in variant.bundle_items.all():
                ProductBundleItem.objects.create(
                    bundle_variant=new_var,
                    included_variant=bi.included_variant,
                    quantity=bi.quantity,
                    custom_note=bi.custom_note,
                )
        serializer = self.get_serializer(new_product)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ProductVariantViewSet(viewsets.ModelViewSet):
    queryset = ProductVariant.objects.all().select_related(
        'product', 'product__category'
    ).prefetch_related('bundle_items__included_variant__product').order_by('product__name', 'name')
    serializer_class = ProductVariantSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        product_id = self.request.query_params.get('product')
        if product_id:
            qs = qs.filter(product_id=product_id)
        return qs
