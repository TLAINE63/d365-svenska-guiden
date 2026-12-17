import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, ArrowRight, ExternalLink, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import InformationStatusBadge from '@/components/partner/InformationStatusBadge';
import IsvSolutionCard from '@/components/isv/IsvSolutionCard';
import ProtectedContact from '@/components/partner/ProtectedContact';
import { useVerifiedIsvContacts, type IsvVendorPublic } from '@/hooks/useIsvSolutions';
import { presentationFor, isvProductPath, productPartnerPath, httpsUrl } from '@/lib/isvPresentation';
import { matchVerifiedPartner } from '@/lib/isvVisibility';
import { categoryLabelSv } from '@/lib/isvCategoryLabels';
import { standardIndustriesFor } from '@/lib/isvIndustries';
import { vendorOfficeText } from '@/lib/isvVendorOffice';
import { nowrapBrand } from '@/lib/nowrapBrand';
import partnerData from '@/data/partnerData.json';
import type { IsvSolution } from '@/data/bcIsvSolutions';
import IsvBrandHero from '@/components/isv/IsvBrandHero';
import IsvCatalogLaunchNote from '@/components/isv/IsvCatalogLaunchNote';
import { useIsvBrand, useIsvCampaignTheme } from '@/lib/isvBrand';

/** Tom yta i ett exempel: visar var leverantörens eget material hamnar, utan påhittat innehåll. */
function Slot({ label, className = '' }: { label: string; className?: string }) {
  return <div className={`flex items-center justify-center rounded border border-dashed border-border bg-card/40 p-4 text-center text-sm text-muted-foreground ${className}`}>{label}</div>;
}
const uniq = <T,>(v: T[]) => [...new Set(v)];

/**
 * Företagsprofil för en ISV-leverantör med ISV Presence: samma mall på den publika sidan och i det personliga
 * erbjudandet. Allt innehåll kommer ur leverantörens och produkternas registrerade uppgifter; avsnitt utan
 * uppgifter visas inte, och i exemplet märks tomma ytor i stället för att fyllas med påhittat innehåll.
 * Logotyp, webblänk och kontakt visas publikt bara när leverantören också är verifierad.
 */
export default function IsvVendorPresentation({ vendor, products, example = false }: { vendor: Pick<IsvVendorPublic, 'slug' | 'name' | 'website' | 'description' | 'logo_url'> & Partial<IsvVendorPublic>; products: IsvSolution[]; example?: boolean }) {
  const contacts = useVerifiedIsvContacts();
  const verified = vendor.information_status === 'verified';
  const show = example || verified;
  const logo = show ? httpsUrl(vendor.logo_url) : undefined;
  const website = show ? httpsUrl(vendor.website) : undefined;
  const contact = example ? undefined : contacts.vendor[vendor.slug];
  const partner = matchVerifiedPartner(vendor.name, vendor.slug, partnerData);
  const office = vendorOfficeText(vendor);
  const apps = uniq(products.flatMap((p) => p.products?.length ? p.products : ['Business Central']));
  const areas = uniq(products.map((p) => categoryLabelSv(p.category)).filter(Boolean));
  const industries = standardIndustriesFor(products.flatMap((p) => p.industryFocus?.length ? p.industryFocus : p.industries)).map((i) => i.name);
  // Fördjupat material finns bara på produkter som själva har ISV Presence.
  const shown = products.map((p) => ({ p, pres: presentationFor(p) }));
  const cases = shown.flatMap(({ p, pres }) => pres.cases.map((c) => ({ ...c, product: p.name })));
  const videos = shown.filter(({ pres }) => pres.video);
  const inert = example ? { 'aria-hidden': true, style: { pointerEvents: 'none' as const } } : {};
  const Title = example ? 'h2' : 'h1';
  const Sub = example ? 'h3' : 'h2';
  const section = 'max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16';
  const ownBrand = useIsvBrand(vendor.slug, true);
  const campaignBrand = useIsvCampaignTheme({ vendorSlug: vendor.slug, category: products[0]?.category, industries: products.flatMap((p) => [...(p.industryFocus ?? []), ...(p.industries ?? [])]) });
  // Leverantörsprofilen finns bara med ISV Presence, så inledningen med bild visas alltid.
  const brand = ownBrand ?? campaignBrand;

  return (
    <div className="isv-product-premium bg-background text-foreground" data-isv-vendor-profile={vendor.slug}>
      <Helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap" /></Helmet>
      {brand ? <IsvBrandHero theme={brand} titleAs={Title} eyebrow="Leverantör av tilläggslösningar för Dynamics 365" title={vendor.name} logo={logo} intro={vendor.description}
        back={!example && <Link to="/tillagg/"><ArrowLeft className="w-4 h-4" />Alla tilläggslösningar</Link>}
        badges={<><span className="min-w-0 [&_.text-muted-foreground]:text-[color:var(--bh-soft)]"><InformationStatusBadge kind="isv" showDate explain className={vendor.information_status !== 'verified' ? '!bg-transparent !border-[color:var(--bh-line)] !text-[color:var(--bh-soft)]' : undefined} partner={{ information_status: vendor.information_status, information_verified_at: vendor.last_verified_date }} /></span>{office && <span className="rounded-full border border-[color:var(--bh-line)] px-2.5 py-1 text-xs font-medium">{office}</span>}</>}
        apps={apps} points={areas.slice(0, 3)} pointsLabel={areas.length ? `Områden bland leverantörens ${products.length} produkter i katalogen` : undefined}
        actions={<span className="contents" {...inert}>{website && <Button asChild><a href={website} target="_blank" rel="noopener noreferrer">Besök leverantörens webbplats<ExternalLink className="w-4 h-4" /></a></Button>}<Button asChild variant="outline"><a href="#produkter">Se produkterna<ArrowRight className="w-4 h-4" /></a></Button></span>}
        aside={contact ? <><span className="font-semibold">Kontakt{contact.contact_name ? `: ${contact.contact_name}` : ''}</span>{contact.contact_email && <ProtectedContact kind="email" value={contact.contact_email} />}{contact.contact_phone && <ProtectedContact kind="phone" value={contact.contact_phone} />}</> : example ? <span className="text-muted-foreground">Här visas er kontaktperson</span> : undefined} /> : <header className="isv-product-opening bg-background text-foreground border-b border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
          {!example && <Button asChild variant="ghost" className="px-0 text-muted-foreground mb-8"><Link to="/tillagg/"><ArrowLeft className="w-4 h-4" />Alla tilläggslösningar</Link></Button>}
          <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10 lg:gap-16 items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-start gap-6">
                {logo ? <div className="bg-card border border-border rounded w-40 h-28 p-4 flex items-center justify-center shrink-0"><img src={logo} alt={`${vendor.name} logotyp`} className="max-w-full max-h-full object-contain" /></div> : example && <Slot className="w-40 h-28 shrink-0" label="Er logotyp" />}
                <div className="min-w-0 flex-1">
                  <p className="text-muted-foreground text-sm mb-3">{nowrapBrand('Leverantör av tilläggslösningar för Dynamics 365')}</p>
                  <Title className="text-4xl sm:text-5xl font-semibold leading-tight break-words">{vendor.name}</Title>
                  {vendor.description ? <p className="max-w-3xl text-lg sm:text-xl leading-relaxed mt-6 whitespace-pre-line">{nowrapBrand(vendor.description)}</p> : example && <Slot className="mt-6 min-h-24" label="Här visas er egen beskrivning av företaget och vad ni är specialiserade på" />}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-7">
                <InformationStatusBadge kind="isv" showDate explain partner={{ information_status: vendor.information_status, information_verified_at: vendor.last_verified_date }} />
                {office && <span className="border border-border px-3 py-1 rounded text-xs">{office}</span>}
                <span className="border border-border text-muted-foreground px-3 py-1 rounded text-xs">Utökad leverantörspresentation</span>
              </div>
              <div className="flex flex-wrap gap-3 mt-7">{apps.map((a) => <span key={a} className="border border-border px-3 py-2 rounded text-sm">{nowrapBrand(a)}</span>)}</div>
              <div className="flex flex-wrap gap-3 mt-8" {...inert}>
                {website && <Button asChild><a href={website} target="_blank" rel="noopener noreferrer">Besök leverantörens webbplats<ExternalLink className="w-4 h-4" /></a></Button>}
                <Button asChild variant="secondary"><a href="#produkter">Se produkterna<ArrowRight className="w-4 h-4" /></a></Button>
              </div>
            </div>
            <aside aria-label="Företaget i korthet" className="min-w-0 border-t lg:border-t-0 lg:border-l border-border pt-8 lg:pt-0 lg:pl-10">
              <p className="text-sm text-accent font-semibold mb-4">Företaget i korthet</p>
              <dl className="space-y-4">
                <div><dt className="text-sm text-muted-foreground">Produkter i katalogen</dt><dd className="font-semibold mt-1">{products.length}</dd></div>
                {areas.length > 0 && <div className="border-t border-border pt-4"><dt className="text-sm text-muted-foreground">Områden</dt><dd className="mt-1">{areas.join(', ')}</dd></div>}
                {industries.length > 0 && <div className="border-t border-border pt-4"><dt className="text-sm text-muted-foreground">Angivna branscher</dt><dd className="mt-1">{industries.join(', ')}</dd></div>}
              </dl>
              {contact && <div className="border-t border-border mt-7 pt-6"><Sub className="font-semibold mb-3 text-base">Kontakt</Sub>{contact.contact_name && <p className="mb-3">{contact.contact_name}</p>}<div className="flex flex-wrap gap-4">{contact.contact_email && <ProtectedContact kind="email" value={contact.contact_email} />}{contact.contact_phone && <ProtectedContact kind="phone" value={contact.contact_phone} />}</div></div>}
              {example && <div className="border-t border-border mt-7 pt-6"><Sub className="font-semibold mb-2 text-base">Kontakt</Sub><p className="text-sm text-muted-foreground">Här visas namn, e-post och telefon till er kontaktperson.</p></div>}
            </aside>
          </div>
        </div>
      </header>}

      <IsvCatalogLaunchNote />
      <section id="produkter" className={`${section} scroll-mt-32`}>
        <p className="text-sm text-accent font-semibold mb-3">Produktportfölj</p>
        <Sub className="text-3xl font-semibold mb-8">Lösningar från {vendor.name}</Sub>
        <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" {...inert}>
          {products.map((p) => <li key={p.id}><IsvSolutionCard solution={p} variant="compact" vendor={vendor} example={example ? { logoUrl: vendor.logo_url } : undefined} /></li>)}
        </ul>
      </section>

      {cases.length > 0 ? (
        <div className="bg-muted/40 border-y border-border"><section className={section}>
          <Sub className="text-3xl font-semibold mb-8">Kundcase</Sub>
          <div className="grid md:grid-cols-3 gap-6">{cases.map((c) => (
            <article key={`${c.product}-${c.title}`} className="bg-card border border-border rounded-lg p-6">
              <p className="text-sm text-muted-foreground mb-2">{c.product}</p>
              <p className="text-xl font-semibold mb-3" data-heading>{c.title}</p>
              {c.text && <p className="text-muted-foreground leading-relaxed">{nowrapBrand(c.text)}</p>}
              {httpsUrl(c.url) && <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-primary inline-flex gap-2 mt-5 items-center">Läs kundcaset<ArrowRight className="w-4 h-4" /></a>}
            </article>
          ))}</div>
        </section></div>
      ) : example && (
        <div className="bg-muted/40 border-y border-border"><section className={section}>
          <Sub className="text-3xl font-semibold mb-3">Kundcase och demonstrationer</Sub>
          <p className="text-muted-foreground max-w-3xl mb-8">Kundcase och demofilmer som ni lägger in på era produkter samlas också här på företagsprofilen.</p>
          <div className="grid sm:grid-cols-3 gap-6"><Slot className="h-32" label="Era kundcase" /><Slot className="h-32" label="Era demofilmer" /><Slot className="h-32" label="Era produktbilder" /></div>
        </section></div>
      )}

      {videos.length > 0 && (
        <section className={section}>
          <Sub className="text-3xl font-semibold mb-6">Demonstrationer</Sub>
          <ul className="space-y-3" {...inert}>{videos.map(({ p }) => <li key={p.id}><Link to={`${isvProductPath(p.id)}#funktion`} className="inline-flex items-center gap-2 text-primary font-semibold"><Play className="w-4 h-4" />Se demonstrationen av {p.name}</Link></li>)}</ul>
        </section>
      )}

      {!example && (
        <section className={`${section} border-t border-border`}>
          <Sub className="text-3xl font-semibold mb-6">Nästa steg</Sub>
          <div className="flex flex-wrap gap-3">
            <Button asChild><Link to={productPartnerPath(apps)}>{nowrapBrand('Hitta en Dynamics 365-partner')}<ArrowRight className="w-4 h-4" /></Link></Button>
            {partner && <Button asChild variant="outline"><Link to={`/partner/${partner.slug}/`}>{vendor.name} som partner<ArrowRight className="w-4 h-4" /></Link></Button>}
            <Button asChild variant="outline"><Link to="/tillagg/">Jämför med andra tilläggslösningar</Link></Button>
          </div>
          <p className="text-sm text-muted-foreground mt-6 max-w-3xl">Företagsprofilen ingår i ISV Presence, ett presentationsabonnemang. Den påverkar inte verifiering, ordning i katalogen eller vilka lösningar som föreslås.</p>
        </section>
      )}
    </div>
  );
}
