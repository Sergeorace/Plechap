import ProductTile from '@/components/market/ProductTile';

export default function ShopMarquee({ products }) {
  if (!products?.length) return null;
  const loop = [...products, ...products];

  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
      <div className="marquee-track flex w-max gap-3">
        {loop.map((product, index) => (
          <div key={`${product.id}-${index}`} className="w-36 shrink-0 sm:w-40">
            <ProductTile product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}