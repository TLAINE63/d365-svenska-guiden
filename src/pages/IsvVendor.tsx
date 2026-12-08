import { Link, useParams } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEOHead from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { useIsvSolutions, useIsvVendors } from '@/hooks/useIsvSolutions';
import { isvVendorPath } from '@/lib/isvOffer';
import IsvVendorPresentation from '@/components/isv/IsvVendorPresentation';

/** Företagsprofil för ISV-leverantörer med aktiv ISV Presence. Övriga leverantörer har ingen egen sida. */
export default function IsvVendor() {
  const { slug = '' } = useParams();
  const vendor = useIsvVendors()[slug];
  const products = useIsvSolutions().filter((s) => s.vendorSlug === slug);
  if (!vendor || vendor.premium_vendor !== true || !products.length) return <><Navbar /><main className="max-w-6xl mx-auto px-5 nav-offset pb-16"><SEOHead title="Leverantören har ingen företagsprofil | d365.se" description="Hitta tilläggslösningar i produktkatalogen." noIndex /><h1 className="text-3xl font-semibold mt-10 mb-6">Leverantören har ingen företagsprofil</h1><Button asChild><Link to="/kunskapscenter/dynamics-365-tillagg/">Till produktkatalogen</Link></Button></main><Footer /></>;
  const description = (vendor.description || `${vendor.name} levererar tilläggslösningar för Dynamics 365. Se företagets produkter i katalogen på d365.se.`).replace(/\s+/g, ' ').trim();
  return <>
    <Navbar />
    <main className="bg-background text-foreground nav-offset">
      <SEOHead title={`${vendor.name} | Tilläggslösningar för Dynamics 365`} description={description} canonicalPath={isvVendorPath(vendor.slug)} dateModified="2026-12-08" breadcrumbs={[{ name: 'Tilläggslösningar', url: '/kunskapscenter/dynamics-365-tillagg/' }, { name: vendor.name, url: isvVendorPath(vendor.slug) }]} />
      <IsvVendorPresentation vendor={vendor} products={products} />
    </main><Footer />
  </>;
}
