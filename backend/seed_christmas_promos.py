"""
Idempotent seed script for CRAVEABLES Christmas Promo Bundles on PythonAnywhere.
Safe to run multiple times: ONLY creates the two Christmas promos if missing
and copies their poster images to backend/media/products/.
NEVER modifies orders, sales, customers, loyalty cards, inventory, or existing edits.
"""
import os
import sys
import shutil
from decimal import Decimal

import django

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BACKEND_DIR)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.conf import settings
from django.db import transaction
from apps.products.models import Category, Product, ProductVariant, ProductBundleItem


def find_variant(product_kw, variant_kw):
    return (
        ProductVariant.objects.select_related('product')
        .filter(product__name__icontains=product_kw, name__icontains=variant_kw)
        .first()
    )


def ensure_poster(filename):
    src = os.path.join(BACKEND_DIR, 'seed_assets', 'promos', filename)
    dest_dir = os.path.join(str(settings.MEDIA_ROOT), 'products')
    os.makedirs(dest_dir, exist_ok=True)
    dest = os.path.join(dest_dir, filename)
    if os.path.isfile(src) and (not os.path.isfile(dest) or os.path.getsize(dest) == 0):
        shutil.copy2(src, dest)
        print(f"   ✔ Copied poster to media/products/{filename}")


def seed():
    ensure_poster('christmas-special-order.jpg')
    ensure_poster('christmas-family-bundle.jpg')

    banana_big = find_variant('Banana', 'Big')
    brownies_big = find_variant('Brownies', '6') or find_variant('Brownies', 'Big')
    choco_box = find_variant('Cookie', 'Choco Chip Box') or find_variant('Choco', 'Box')
    rv_box = find_variant('Cookie', 'Red Velvet') or find_variant('Red Velvet', 'Box')
    # Prefer Box variant for Red Velvet (not single pc)
    rv_box_exact = (
        ProductVariant.objects.select_related('product')
        .filter(product__name__icontains='Cookie', name__icontains='Red Velvet')
        .exclude(name__icontains='Single')
        .first()
    )
    if rv_box_exact:
        rv_box = rv_box_exact

    with transaction.atomic():
        promo_cat, _ = Category.objects.get_or_create(
            name='Promos & Bundles',
            defaults={'description': 'Holiday promos, whole batch deals, and multi-product family bundles.'},
        )

        # 1. Christmas Special Order (P500)
        special, created_special = Product.objects.get_or_create(
            name='Christmas Special Order',
            defaults={
                'category': promo_cat,
                'description': 'Treat your loved ones with homemade goodies! Includes 1 Big Banana Cake, 1 Big Box Brownies, and 1 Big Box Cookies (any flavor).',
                'image': 'products/christmas-special-order.jpg',
                'image_url': '/media/products/christmas-special-order.jpg',
                'is_bundle': True,
                'promo_tag': 'Christmas Special',
                'status': 'ACTIVE',
            },
        )
        if created_special:
            for opt_name, price, items in [
                (
                    'Trio Set (with Choco Chip Box)',
                    Decimal('500.00'),
                    [(banana_big, 1, ''), (brownies_big, 1, ''), (choco_box, 1, 'Choco Chip')],
                ),
                (
                    'Trio Set (with Red Velvet Box)',
                    Decimal('500.00'),
                    [(banana_big, 1, ''), (brownies_big, 1, ''), (rv_box, 1, 'Red Velvet')],
                ),
            ]:
                var, _ = ProductVariant.objects.get_or_create(
                    product=special,
                    name=opt_name,
                    defaults={
                        'selling_price': price,
                        'batch_yield': 1,
                        'current_finished_stock': Decimal('0.00'),
                        'is_active': True,
                    },
                )
                for inc_var, qty, note in items:
                    if inc_var:
                        ProductBundleItem.objects.create(
                            bundle_variant=var,
                            included_variant=inc_var,
                            quantity=qty,
                            custom_note=note,
                        )
            print("   ✔ Created promo: Christmas Special Order (₱500)")
        else:
            print("   • Promo already exists (preserved): Christmas Special Order")

        # 2. Christmas Family Bundle (P399)
        family, created_family = Product.objects.get_or_create(
            name='Christmas Family Bundle',
            defaults={
                'category': promo_cat,
                'description': 'Share the sweetness this Christmas! Whole-batch family bundles at ₱399 each.',
                'image': 'products/christmas-family-bundle.jpg',
                'image_url': '/media/products/christmas-family-bundle.jpg',
                'is_bundle': True,
                'promo_tag': 'Christmas Deals',
                'status': 'ACTIVE',
            },
        )
        if created_family:
            for opt_name, price, items in [
                ('1 Batch Banana Cake (3 Big)', Decimal('399.00'), [(banana_big, 3, '')]),
                ('1 Batch Brownies (2 Box)', Decimal('399.00'), [(brownies_big, 2, '')]),
                ('1 Batch Red Velvet (2 Box)', Decimal('399.00'), [(rv_box, 2, '')]),
                ('1 Batch Choco Chip (2 Box)', Decimal('399.00'), [(choco_box, 2, '')]),
            ]:
                var, _ = ProductVariant.objects.get_or_create(
                    product=family,
                    name=opt_name,
                    defaults={
                        'selling_price': price,
                        'batch_yield': 1,
                        'current_finished_stock': Decimal('0.00'),
                        'is_active': True,
                    },
                )
                for inc_var, qty, note in items:
                    if inc_var:
                        ProductBundleItem.objects.create(
                            bundle_variant=var,
                            included_variant=inc_var,
                            quantity=qty,
                            custom_note=note,
                        )
            print("   ✔ Created promo: Christmas Family Bundle (₱399)")
        else:
            print("   • Promo already exists (preserved): Christmas Family Bundle")


if __name__ == '__main__':
    seed()
