import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyOps, type LibraryOp } from "@/features/library/ops";
import { emptyLibrary, type Library } from "@/features/library/types";
import { clearDevice, connect, mutate, readState } from "./libraryStore";

const bookmark = (verse: number): LibraryOp => ({
  type: "bookmark.add",
  bookmark: {
    lang: "en",
    book: "JHN",
    chapter: 3,
    verseStart: verse,
    verseEnd: verse,
  },
});

/** A server that applies what it receives, like the real endpoint. */
function fakeServer() {
  const server = { library: emptyLibrary() as Library, requests: 0 };
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    server.requests++;
    const { ops } = JSON.parse(init.body as string);
    server.library = applyOps(server.library, ops);
    return new Response(JSON.stringify(server.library));
  });
  vi.stubGlobal("fetch", fetchMock);
  return { server, fetchMock };
}

const verses = (lib: Library) => lib.bookmarks.map((b) => b.verseStart).sort();

// The shared setup stubs localStorage with no-ops; these tests need it to store.
const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.mocked(localStorage.getItem).mockImplementation(
    (k) => stored.get(k) ?? null
  );
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => {
    stored.set(k, String(v));
  });
  vi.mocked(localStorage.removeItem).mockImplementation((k) => {
    stored.delete(k);
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("library store", () => {
  it("keeps a guest's changes on the device only", () => {
    const { fetchMock } = fakeServer();
    mutate(bookmark(16));
    expect(verses(readState().library)).toEqual([16]);
    expect(readState().outbox).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("brings over bookmarks saved by the first release", () => {
    localStorage.setItem(
      "veni:bookmarks",
      JSON.stringify([
        { lang: "en", book: "JHN", chapter: 1, verseStart: 1, verseEnd: 1 },
      ])
    );
    mutate(bookmark(16));
    expect(verses(readState().library)).toEqual([1, 16]);
  });

  it("merges guest data into the account on first sign-in", async () => {
    const { server } = fakeServer();
    server.library = applyOps(server.library, [bookmark(1)]);
    mutate(bookmark(16));
    await expect(connect("ann")).resolves.toBe(true);
    expect(verses(server.library)).toEqual([1, 16]);
    expect(verses(readState().library)).toEqual([1, 16]);
    expect(readState().outbox).toEqual([]);
  });

  it("never uploads one account's data into another", async () => {
    const first = fakeServer();
    await connect("ann");
    first.fetchMock.mockRejectedValue(new TypeError("offline"));
    mutate(bookmark(16));

    const second = fakeServer();
    await connect("bob");
    expect(second.server.library.bookmarks).toEqual([]);
    expect(readState()).toMatchObject({ owner: "bob", outbox: [] });
    expect(readState().library.bookmarks).toEqual([]);
  });

  it("queues changes while offline and sends them later", async () => {
    const { server, fetchMock } = fakeServer();
    await connect("ann");
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    mutate(bookmark(16));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(readState().outbox).toHaveLength(1);

    await expect(connect("ann")).resolves.toBe(true);
    expect(verses(server.library)).toEqual([16]);
    expect(readState().outbox).toEqual([]);
  });

  it("drops only the change the server rejects", async () => {
    const { server, fetchMock } = fakeServer();
    const accept = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url, init) =>
      (init.body as string).includes('"verseStart":2,')
        ? new Response("{}", { status: 400 })
        : accept(url, init)
    );
    mutate(bookmark(1), bookmark(2), bookmark(3));
    await expect(connect("ann")).resolves.toBe(true);
    expect(verses(server.library)).toEqual([1, 3]);
    expect(readState().outbox).toEqual([]);
  });

  it("forgets everything on sign-out", async () => {
    fakeServer();
    mutate(bookmark(16));
    await connect("ann");
    clearDevice();
    expect(readState()).toEqual({
      owner: null,
      library: emptyLibrary(),
      outbox: [],
    });
  });
});
