import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { getExistingCustomerContextForPath, getStageForPath } from "@/lib/pageStage";

/** Sidans stadium i köpresan som metatagg. Bara för intern verifiering, påverkar inte sökmotorer. */
export default function PageStageMeta() {
  const { pathname } = useLocation();
  return (
    <Helmet>
      <meta name="d365-stage" content={getStageForPath(pathname)} />
      {getExistingCustomerContextForPath(pathname) && <meta name="d365-existing-customer-context" content="true" />}
    </Helmet>
  );
}
