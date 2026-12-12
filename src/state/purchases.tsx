import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isPremium, PRODUCT_IDS, type Entitlement, type Product, type PurchaseResult } from '../domain/entitlement';
import { describeError, nativeApi } from '../services/native';

type PurchasesValue = {
  entitlement: Entitlement;
  premium: boolean;
  products: Product[] | null;
  productsError: string | null;
  purchase: (productId: string) => Promise<PurchaseResult>;
  restore: () => Promise<'restored' | 'nothing' | { error: string }>;
  reload: () => void;
};

const PurchasesContext = createContext<PurchasesValue | null>(null);
const STORE_UNAVAILABLE = 'Purchases need the App Store on iPhone.';

export function PurchasesProvider({ children }: { children: ReactNode }) {
  const api = nativeApi();
  const [entitlement, setEntitlement] = useState<Entitlement>(api ? { kind: 'loading' } : { kind: 'unavailable', reason: STORE_UNAVAILABLE });
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productsError, setProductsError] = useState<string | null>(api ? null : STORE_UNAVAILABLE);

  const reload = useCallback(() => {
    if (!api) return;
    api.entitlement().then(setEntitlement, (e) => setEntitlement({ kind: 'unavailable', reason: describeError(e) }));
    setProductsError(null);
    api.products(PRODUCT_IDS).then(
      (list) => {
        setProducts(list);
        if (list.length === 0) setProductsError('Subscriptions are not available right now. Check your connection and try again.');
      },
      (e) => setProductsError(describeError(e)),
    );
  }, [api]);

  useEffect(() => {
    reload();
    if (!api) return;
    const sub = api.addListener('onEntitlementChange', setEntitlement);
    return () => sub.remove();
  }, [api, reload]);

  const value = useMemo<PurchasesValue>(
    () => ({
      entitlement,
      premium: isPremium(entitlement),
      products,
      productsError,
      reload,
      purchase: async (id) => {
        if (!api) return { kind: 'failed', message: STORE_UNAVAILABLE };
        try {
          const result = await api.purchase(id);
          if (result.kind === 'purchased') setEntitlement(await api.entitlement());
          return result;
        } catch (e) {
          return { kind: 'failed', message: describeError(e) };
        }
      },
      restore: async () => {
        if (!api) return { error: STORE_UNAVAILABLE };
        try {
          const e = await api.restorePurchases();
          setEntitlement(e);
          return e.kind === 'active' ? 'restored' : 'nothing';
        } catch (e) {
          return { error: describeError(e) };
        }
      },
    }),
    [api, entitlement, products, productsError, reload],
  );
  return <PurchasesContext.Provider value={value}>{children}</PurchasesContext.Provider>;
}

export function usePurchases(): PurchasesValue {
  const v = useContext(PurchasesContext);
  if (!v) throw new Error('usePurchases must be used inside PurchasesProvider');
  return v;
}
