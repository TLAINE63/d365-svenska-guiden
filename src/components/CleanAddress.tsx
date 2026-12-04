import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { cleanAddressSearch } from "@/lib/cleanAddress";

/** Clean the address bar without a second navigation, page view or scroll reset. */
export default function CleanAddress() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    const cleaned = cleanAddressSearch(search);
    if (cleaned !== search && window.location.pathname === pathname) {
      window.history.replaceState(window.history.state, "", `${pathname}${cleaned}${hash}`);
    }
  }, [pathname, search, hash]);
  return null;
}