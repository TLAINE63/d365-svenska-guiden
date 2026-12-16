import { Button } from "@/components/ui/button";
import partnerOffer from "@/assets/partnererbjudande-2027-kundavtal-12-manader.pdf.asset.json";

/** Both public downloads use the approved designed PDF, not the order-specific PDF generator. */
export function PartnerOfferDownload() {
  return (
    <>
      <Button size="lg" variant="outline" asChild className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-center">
        <a href={partnerOffer.url} download="d365-partnererbjudande-2027.pdf">Ladda ner erbjudandet (6 sidor, PDF)</a>
      </Button>
      <Button size="lg" variant="outline" asChild className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-center">
        <a href={partnerOffer.url} download="d365-partnererbjudande-2027.pdf">Ladda ner partnererbjudandet (PDF)</a>
      </Button>
    </>
  );
}
