import { Navigate, useParams } from "react-router-dom";

/** Förhandsvisningen av Branschsidor 2027 är avslutad: de gamla adresserna leder till den publicerade branschsidan. */
export default function IndustryPreviewRedirect() {
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={slug ? `/branscher/${slug}/` : "/branscher/"} replace />;
}
