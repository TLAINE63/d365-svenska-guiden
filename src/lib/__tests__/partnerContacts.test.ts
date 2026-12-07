import { describe, expect, it } from "vitest";
import { contactInitials, mainContact, productContact, productKeysFromLabel, samePerson } from "@/lib/partnerContacts";

const broad = {
  contactPerson: "Katarina Pärsson",
  contact_photo_url: null,
  email: "info@example.se",
  product_filters: {
    bc: { contactName: "Caroline Rasmussen", contactPhotoUrl: "https://x/c.jpg", contactEmail: "c@example.se" },
    fsc: { contactName: "Katarina  pärsson", contactPhotoUrl: "https://x/k.jpg" },
    sales: {},
  },
};

describe("partnerContacts", () => {
  it("visar huvudkontakten överst oavsett vald produkt", () => {
    expect(mainContact(broad)?.name).toBe("Katarina Pärsson");
    expect(mainContact(broad)?.email).toBe("info@example.se");
  });

  it("lånar foto från produktkontakt med samma namn, aldrig från en annan person", () => {
    expect(mainContact(broad)?.photo).toBe("https://x/k.jpg");
    expect(mainContact({ ...broad, contactPerson: "Någon Annan" })?.photo).toBe("");
  });

  it("ger kontaktperson per produktområde", () => {
    expect(productContact(broad, productKeysFromLabel("Business Central"))?.name).toBe("Caroline Rasmussen");
    expect(productContact(broad, productKeysFromLabel("Finance & Supply Chain Management (F&O)"))?.photo).toBe("https://x/k.jpg");
    expect(productContact(broad, productKeysFromLabel("CRM / Customer Engagement"))).toBeNull();
  });

  it("faller tillbaka på produktkontakt när huvudkontakt saknas", () => {
    expect(mainContact({ product_filters: broad.product_filters })?.name).toBe("Caroline Rasmussen");
    expect(mainContact({})).toBeNull();
  });

  it("jämför personer och bygger initialer för rutan utan foto", () => {
    expect(samePerson("Anders Östby", " anders  östby ")).toBe(true);
    expect(samePerson("Anders Östby", "")).toBe(false);
    expect(contactInitials("Anders Östby")).toBe("AÖ");
    expect(contactInitials("Kjetil Vetlejord Hansen")).toBe("KV");
  });
});
