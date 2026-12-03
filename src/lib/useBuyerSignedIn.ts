import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** True när besökaren är inloggad på sitt frivilliga köparkonto (planen speglas då till kontot). */
export function useBuyerSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(Boolean(s?.user)));
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session?.user)));
    return () => sub.subscription.unsubscribe();
  }, []);
  return signedIn;
}
