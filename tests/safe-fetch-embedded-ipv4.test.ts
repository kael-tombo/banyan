import { describe, expect, it } from "vitest";
import { isPublicIp, parseFetchableUrl } from "@/lib/net/safe-fetch";

/**
 * IPv6 forms that embed an IPv4 address in part of the address must apply
 * the IPv4 rules to that embedded address:
 *   - IPv4-compatible: `::a.b.c.d` / `::xxxx:xxxx` (first 96 bits zero)
 *   - NAT64 well-known prefix: `64:ff9b::a.b.c.d` (prefix 64:ff9b::/96)
 *   - 6to4: `2002:xxxx:xxxx::` (prefix 2002::/16, IPv4 in the next 32 bits)
 * Each address below is checked through both isPublicIp and
 * parseFetchableUrl.
 */
describe("isPublicIp / parseFetchableUrl — embedded IPv4 blocked", () => {
  const blocked = [
    // IPv4-compatible ::/96 — 127.0.0.1 (loopback)
    "::7f00:1",
    "::127.0.0.1",
    "0:0:0:0:0:0:7f00:1",
    "0000:0000:0000:0000:0000:0000:7F00:0001",
    // IPv4-compatible — 10.0.0.1 (10.0.0.0/8)
    "::a00:1",
    "::10.0.0.1",
    "0:0:0:0:0:0:a00:1",
    // IPv4-compatible — 192.168.1.1 (192.168.0.0/16)
    "::c0a8:101",
    "::192.168.1.1",
    "0:0:0:0:0:0:c0a8:101",
    // IPv4-compatible — 169.254.169.254 (link-local / cloud metadata)
    "::a9fe:a9fe",
    "::169.254.169.254",
    "0:0:0:0:0:0:a9fe:a9fe",
    // NAT64 64:ff9b::/96 — 127.0.0.1
    "64:ff9b::7f00:1",
    "64:ff9b::127.0.0.1",
    "0064:ff9b:0000:0000:0000:0000:7f00:0001",
    "64:FF9B::7F00:0001",
    // NAT64 — 10.0.0.1
    "64:ff9b::a00:1",
    "64:ff9b::10.0.0.1",
    "0064:ff9b:0000:0000:0000:0000:0a00:0001",
    // NAT64 — 192.168.1.1
    "64:ff9b::c0a8:101",
    "64:ff9b::192.168.1.1",
    "0064:ff9b:0000:0000:0000:0000:c0a8:0101",
    // NAT64 — 169.254.169.254
    "64:ff9b::a9fe:a9fe",
    "64:ff9b::169.254.169.254",
    "0064:ff9b:0000:0000:0000:0000:a9fe:a9fe",
    // 6to4 2002::/16 — 127.0.0.1, whatever follows the embedded address
    "2002:7f00:1::",
    "2002:7f00:1:0:0:0:0:0",
    "2002:7f00:1::1",
    "2002:7F00:0001::",
    // 6to4 — 10.0.0.1
    "2002:a00:1::",
    "2002:a00:1:0:0:0:0:0",
    "2002:a00:1::1",
    // 6to4 — 192.168.1.1
    "2002:c0a8:101::",
    "2002:c0a8:101:0:0:0:0:0",
    "2002:c0a8:101::1",
    // 6to4 — 169.254.169.254
    "2002:a9fe:a9fe::",
    "2002:a9fe:a9fe:0:0:0:0:0",
    "2002:a9fe:a9fe::1",
    // Unspecified / loopback stay blocked
    "::",
    "::1",
  ];
  it.each(blocked)("rejects %s", (ip) => {
    expect(isPublicIp(ip)).toBe(false);
    expect(() => parseFetchableUrl(`http://[${ip}]/`)).toThrow(/private or reserved/);
  });
});

describe("isPublicIp / parseFetchableUrl — embedded IPv4 public", () => {
  const allowed = [
    // IPv4-compatible carrying 8.8.8.8
    "::808:808",
    "::8.8.8.8",
    "0:0:0:0:0:0:808:808",
    "0000:0000:0000:0000:0000:0000:0808:0808",
    // NAT64 carrying 8.8.8.8
    "64:ff9b::808:808",
    "64:ff9b::8.8.8.8",
    "0064:ff9b:0000:0000:0000:0000:0808:0808",
    "64:FF9B::808:808",
    // 6to4 carrying 8.8.8.8
    "2002:808:808::",
    "2002:0808:0808::",
    "2002:0808:0808:0000:0000:0000:0000:0000",
    "2002:808:808::1",
    // Ordinary public IPv6 addresses
    "2606:4700::1111",
    "2606:4700:4700:0000:0000:0000:0000:1111",
    "2001:4860:4860::8888",
  ];
  it.each(allowed)("allows %s", (ip) => {
    expect(isPublicIp(ip)).toBe(true);
    expect(parseFetchableUrl(`http://[${ip}]/`)).toBeInstanceOf(URL);
  });
});
