import { expect, test } from "vitest";
import { publicEntry } from "../src/lib/publicEntry";
import { center, districts } from "../src/lib/district";

test("public district links preselect only a known district", () => {
  for (const district of districts) {
    expect(publicEntry("?district=" + encodeURIComponent(district.name)).search)
      .toEqual({ point: center(district), areaChosen: true });
  }
  expect(publicEntry("?district=unknown&lat=999&lng=999").search).toEqual({});
});

test("public language and visit links use a constrained allowlist", () => {
  expect(publicEntry("?lang=ta&visit=Home")).toEqual({
    language: "ta", search: { mode: "Home" },
  });
  expect(publicEntry("?lang=en&visit=Online")).toEqual({
    language: "en", search: { mode: "Online" },
  });
  expect(publicEntry("?lang=xx&visit=admin")).toEqual({
    language: undefined, search: {},
  });
  expect(publicEntry("")).toEqual({ language: undefined, search: {} });
});
