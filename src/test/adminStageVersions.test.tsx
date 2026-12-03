import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminStageVersions from "@/components/AdminStageVersions";

const versions = [
  { version: 2, created_at: "2026-12-03T16:30:00Z", comment: "Justerade regler", kind: "aktivering", restored_from: null, changed_views: 12, rule_count: 107 },
  { version: 1, created_at: "2026-12-03T16:10:00Z", comment: "Utgångsläge", kind: "utgangslage", restored_from: null, changed_views: 0, rule_count: 106 },
];

function setup(request: (p: unknown) => Promise<unknown>, draftChanges = 1) {
  const onMessage = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminStageVersions versions={versions} removed={[]} draftChanges={draftChanges} request={request} onMessage={onMessage} />
    </QueryClientProvider>,
  );
  return onMessage;
}

describe("utkast och versioner i Admin → Stadier", () => {
  it("förhandsgranskning visar aktiv version och utkast utan att aktivera något", async () => {
    const request = vi.fn().mockResolvedValue({
      preview: {
        distribution: [{ stage: "1", active: 0, draft: 6 }, { stage: "2", active: 6, draft: 0 }],
        changes: [{ path: "/vad-ar-dynamics-365/", views: 6, from: "2", to: "1" }],
        changed_paths: 1, changed_views: 6, total_views: 6,
      },
    });
    setup(request);
    fireEvent.click(screen.getByRole("button", { name: "Förhandsgranska" }));
    await waitFor(() => expect(screen.getByText("/vad-ar-dynamics-365/")).toBeInTheDocument());
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ action: "preview" });
  });

  it("bara äldre versioner kan återställas, och återställning kräver bekräftelse", async () => {
    const request = vi.fn().mockResolvedValue({ version: 3, changed_views: 0 });
    const onMessage = setup(request, 0);
    expect(screen.queryByRole("button", { name: "Återställ version 2" })).toBeNull();
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "Återställ version 1" }));
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Återställ version 1" }));
    await waitFor(() => expect(request).toHaveBeenCalledWith({ action: "restore", version: 1 }));
    await waitFor(() => expect(onMessage).toHaveBeenCalledWith("Version 3 är aktiv. 0 sidvisningar fick nytt stadium."));
  });
});
