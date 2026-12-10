import PartnerCard from "@/components/PartnerCard";
import IndustryVerifiedPartnerCard from "@/components/partner/IndustryVerifiedPartnerCard";
import type { DatabasePartner } from "@/hooks/usePartners";

interface Props {
  partner: DatabasePartner;
  profileUrl: string;
  productKey: "bc" | "fsc" | "crm";
  productLabel: string;
  industry?: string | null;
  geography?: string | null;
  companySize?: string | null;
  revenue?: string | null;
  showCustomerExamples?: boolean;
}

/**
 * Partnerkort på produktsidornas partnerlistor (Business Central, F&SCM, CRM).
 * Premiumpartners får samma Premiumkort som i partnersökningen, övriga behåller beslutsstödskortet.
 * Valet styr bara utseendet, aldrig ordningen.
 */
export default function ProductPagePartnerCard({ partner, profileUrl, productKey, productLabel, industry, geography, companySize, revenue, showCustomerExamples }: Props) {
  if (partner.is_featured === true) {
    return (
      <PartnerCard
        partner={partner}
        profileUrl={profileUrl}
        productKey={productKey}
        highlightedProduct={productLabel}
        highlightedIndustry={industry || undefined}
        highlightedGeography={geography || undefined}
        highlightedCompanySize={companySize || undefined}
        highlightedRevenue={revenue || undefined}
      />
    );
  }
  return (
    <IndustryVerifiedPartnerCard
      partner={partner}
      profileUrl={profileUrl}
      productKey={productKey}
      productLabel={productLabel}
      industry={industry}
      geography={geography}
      companySize={companySize}
      revenue={revenue}
      showCustomerExamples={showCustomerExamples}
    />
  );
}
