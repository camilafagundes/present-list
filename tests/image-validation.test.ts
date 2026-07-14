import { describe, expect, it } from "vitest";
import {
  buildImageObjectName,
  extensionForMime,
  MAX_IMAGE_BYTES,
  validateImageFile,
} from "@/lib/storage/image";

describe("validateImageFile", () => {
  it("aceita JPEG, PNG e WEBP dentro do limite", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 1000 }).ok).toBe(true);
    expect(validateImageFile({ type: "image/png", size: 1000 }).ok).toBe(true);
    expect(validateImageFile({ type: "image/webp", size: 1000 }).ok).toBe(true);
  });

  it("rejeita MIME nao permitido", () => {
    const r = validateImageFile({ type: "image/gif", size: 1000 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/JPEG|PNG|WEBP/);
    expect(validateImageFile({ type: "application/pdf", size: 10 }).ok).toBe(
      false,
    );
    expect(validateImageFile({ type: "", size: 10 }).ok).toBe(false);
  });

  it("rejeita arquivo vazio", () => {
    expect(validateImageFile({ type: "image/png", size: 0 }).ok).toBe(false);
  });

  it("rejeita arquivo acima de 5 MB", () => {
    expect(
      validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 }).ok,
    ).toBe(false);
  });

  it("aceita exatamente no limite de 5 MB", () => {
    expect(
      validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES }).ok,
    ).toBe(true);
  });
});

describe("extensionForMime", () => {
  it("mapeia MIMEs suportados", () => {
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("image/png")).toBe("png");
    expect(extensionForMime("image/webp")).toBe("webp");
  });

  it("retorna null para MIME nao suportado", () => {
    expect(extensionForMime("image/gif")).toBeNull();
  });
});

describe("buildImageObjectName", () => {
  it("gera nome unico na pasta gifts com a extensao correta", () => {
    const name = buildImageObjectName("image/webp", "abc123");
    expect(name).toBe("gifts/abc123.webp");
  });

  it("nunca usa o nome original (usa o uuid informado)", () => {
    const name = buildImageObjectName("image/jpeg", "uuid-xyz");
    expect(name).toBe("gifts/uuid-xyz.jpg");
    expect(name).not.toContain("original");
  });

  it("lanca para MIME nao suportado", () => {
    expect(() => buildImageObjectName("image/gif", "x")).toThrow();
  });
});
