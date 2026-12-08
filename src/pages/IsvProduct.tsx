import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEOHead from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { useIsvSolutions } from '@/hooks/useIsvSolutions';
import { isvProductPath } from '@/lib/isvPresentation';
import { isvInformationStatusOf, trackIsv } from '@/lib/isvInformationStatus';
import IsvProductPresentation from '@/components/isv/IsvProductPresentation';

export default function IsvProduct() {
  const { id } = useParams();
  const solutions = useIsvSolutions();
  const s = solutions.find(p => p.id === id);
  const seen = useRef<string>();
  useEffect(() => {
    if (!s || seen.current === s.id) return;
    seen.current = s.id;
    trackIsv('isv_product_viewed', { product_id: s.id, vendor_slug: s.vendorSlug, information_status: isvInformationStatusOf(s.informationStatus), presentation: s.hasPresence ? 'presence' : 'standard' });
    window.scrollTo({ top: 0 });
  }, [s?.id]);
  if (!s) return <><Navbar /><main className="max-w-6xl mx-auto px-5 pt-36 pb-16"><SEOHead title="Produkten finns inte | d365.se" description="Hitta tilläggslösningar i produktkatalogen." noIndex /><h1 className="text-3xl font-semibold mb-6">Produkten finns inte i katalogen</h1><Button asChild><Link to="/kunskapscenter/dynamics-365-tillagg/">Till produktkatalogen</Link></Button></main><Footer /></>;
  return <>
    <Navbar />
    <main className="bg-background text-foreground nav-offset">
      <SEOHead title={`${s.name} | Funktioner och användning`} description={s.shortDescription || s.what || `${s.name} från ${s.vendor}. Produktinformation och nästa steg.`} canonicalPath={isvProductPath(s.id)} dateModified="2026-11-26" breadcrumbs={[{ name: 'Tilläggslösningar', url: '/kunskapscenter/dynamics-365-tillagg/' }, { name: s.name, url: isvProductPath(s.id) }]} />
      <IsvProductPresentation solution={s} />
    </main><Footer />
  </>;
}
