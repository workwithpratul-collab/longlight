import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildHomes } from "../../src/domain/homes.js";
import { ENTRY, toWorld, tourFor, TOURS } from "../../src/domain/tour.js";

describe("homes to walk through", () => {
  it("are free to buy, and stand on floor 7 where the rooms were photographed", () => {
    for (const { home, beds } of TOURS) {
      const h = buildHomes().find((x) => x.id === home);
      expect(h).toMatchObject({ status: "available", floor: 7, beds });
    }
  });
  it("start in the living room, at an hour that exists", () => {
    for (const t of TOURS) {
      expect(t.rooms[0].id).toBe("living");
      expect(t.rooms[0].hours).toContain(ENTRY[Number(t.home)]);
    }
  });
  it("only lead to rooms of the same home, and every room can be reached", () => {
    for (const t of TOURS) {
      const ids = t.rooms.map((r) => r.id);
      const seen = new Set(["living"]);
      for (const id of seen)
        for (const to of t.rooms.find((r) => r.id === id)?.to ?? []) {
          expect(ids).toContain(to);
          seen.add(to);
        }
      expect([...seen].sort()).toEqual([...ids].sort());
    }
  });
  it("lie in their own corner of the tower", () => {
    expect(toWorld(tourFor(3), [0, 0])).toEqual([8, 10]);
    expect(toWorld(tourFor(2), [0, 0])).toEqual([40, 30]);
  });
  it("have every picture they ask for", () => {
    for (const t of TOURS)
      for (const r of t.rooms)
        for (const h of r.hours)
          for (const f of ["distance.png", "0.webp", "5.webp"])
            expect(existsSync(`public/pano/${t.home}/${r.id}-${h}/${f}`), `${t.home} ${r.id} ${h}`).toBe(true); // prettier-ignore
  });
});
