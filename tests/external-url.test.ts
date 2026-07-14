import { describe, expect, it } from "vitest";
import { isSafeExternalUrl } from "@/lib/catalog/url";

describe("isSafeExternalUrl", () => {
  it("aceita apenas URLs https", () => {
    expect(isSafeExternalUrl("https://loja.com/produto")).toBe(true);
    expect(isSafeExternalUrl("https://sub.loja.com.br/p?id=1")).toBe(true);
  });

  it("rejeita http (nao seguro)", () => {
    expect(isSafeExternalUrl("http://loja.com")).toBe(false);
  });

  it("rejeita esquemas perigosos", () => {
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUrl("data:text/html;base64,xxx")).toBe(false);
    expect(isSafeExternalUrl("ftp://loja.com")).toBe(false);
  });

  it("rejeita valores vazios/invalidos", () => {
    expect(isSafeExternalUrl(null)).toBe(false);
    expect(isSafeExternalUrl(undefined)).toBe(false);
    expect(isSafeExternalUrl("")).toBe(false);
    expect(isSafeExternalUrl("não é url")).toBe(false);
    expect(isSafeExternalUrl("loja.com")).toBe(false);
  });
});
