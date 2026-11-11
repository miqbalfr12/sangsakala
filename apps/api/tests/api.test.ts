import { describe, it, expect } from "vitest";
import app from "../src/index";

describe("Sangsakala API Gateway (Sprint 3 Test Suite)", () => {
  it("GET /health mengembalikan status 200 dengan database sangsakala_v3", async () => {
    const res = await app.fetch(new Request("http://localhost:7350/health"));
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.status).toBe("ok");
    expect(data.service).toBe("@sangsakala/api");
    expect(data.version).toBe("3.0.0");
    expect(data.database).toBe("sangsakala_v3");
    expect(data.engine).toContain("@sangsakala/engine");
  });

  it("GET 404 pada route yang tidak terdaftar", async () => {
    const res = await app.fetch(new Request("http://localhost:7350/unknown-route"));
    expect(res.status).toBe(404);

    const data = await res.json();
    expect(data.success).toBe(false);
  });

  it("GET /admin/categories mengembalikan list kategori turnamen", async () => {
    const res = await app.fetch(new Request("http://localhost:7350/admin/categories"));
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.categories)).toBe(true);
  });

  it("POST /admin/rankings/shootoff menolak payload kosong", async () => {
    const res = await app.fetch(
      new Request("http://localhost:7350/admin/rankings/shootoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(res.status).toBe(400);

    const data = await res.json();
    expect(data.success).toBe(false);
  });

  it("GET /admin/rankings/shootoffs/:categoryId mendeteksi grup seri kualifikasi", async () => {
    const res = await app.fetch(
      new Request("http://localhost:7350/admin/rankings/shootoffs/0b0c350d-9bf6-47a3-848d-661609ad45b2?tahap=KUALIFIKASI")
    );
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.tiedGroups)).toBe(true);
  });

  it("GET /scores/viewer/:categorySlug mengembalikan data klasemen live", async () => {
    const res = await app.fetch(
      new Request("http://localhost:7350/scores/viewer/u9-pa")
    );
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.category).toBeDefined();
    expect(data.category.slug).toBe("u9-pa");
    expect(Array.isArray(data.participants)).toBe(true);
    expect(Array.isArray(data.category.tieBreakerColumns)).toBe(true);
  });
});
