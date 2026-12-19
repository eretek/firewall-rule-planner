# Firewall Rule Planner

Draft a narrow, reviewable firewall rule with owner, purpose, scope and expiry; see the risks and get iptables, nftables, Cisco IOS/ASA, FortiGate, Windows and UFW commands plus a Markdown change record.

## Try it live

- [Türkçe](https://siberguvenlik.eretek.com/araclar/firewall-kural-planlayici)
- [English](https://siberguvenlik.eretek.com/en/tools/firewall-rule-planner)
- [Deutsch](https://siberguvenlik.eretek.com/de/werkzeuge/firewall-regelplaner)
- Demo on GitHub Pages: <https://eretek.github.io/firewall-rule-planner/>

![Firewall Rule Planner: the worked example in the English interface](docs/screenshot.png)

## What it does

Plans a firewall rule so it is narrow, documented and time-limited before it is opened, and writes the commands for six platforms.

Rule bases bloat not because of malice but because of undocumented 'temporary' rules: nobody knows who asked for them, why, or when they were supposed to close, until one day they become any-any. The tool treats every rule as a change record: name, action, source and destination (several CIDRs, IPv4/IPv6), zones, protocol and ports, owner, ticket number, expiry, purpose and logging.

Input is reviewed immediately: any source or destination, all ports, port ranges wider than 1,000, sources broader than /16, risky ports such as RDP/SMB/databases from the internet, missing expiry, owner or justification and past expiry dates are flagged. The same rule is then written for iptables/ip6tables, nftables, Cisco IOS extended ACL, Cisco ASA, FortiGate CLI, Windows PowerShell and UFW, and a Markdown record with test and rollback steps is produced.

## Where it helps

Use it to standardise firewall change requests, prepare records for CAB approval, write the same rule for different firewall brands and enforce rule ownership and expiry policies (ISO 27001 A.8.20–A.8.22, PCI DSS 1.2).

## How to use it

1. Give the rule a meaningful name and choose the action.
2. Enter source and destination as CIDRs or IPs, several separated by commas; empty or any means all addresses. Add zone/interface names.
3. Enter protocol and ports (`443`, `8000-8010`, `80, 443`); fill in owner, ticket, expiry and purpose.
4. Press Run; fix the findings, copy your platform's command and attach the Markdown record to the change request.

### Fields

| Field | Description |
|---|---|
| Rule name | Short and meaningful; used in the commands. |
| Action |  |
| Source | CIDR/IP list or any. |
| Source zone / interface | Optional. |
| Destination | CIDR/IP list or any. |
| Destination zone / interface | Optional. |
| Protocol |  |
| Destination port(s) | Single, range or list; empty = all. |
| Owner | Person or team who requested and owns the rule. |
| Ticket / change no. |  |
| Expiry / review date | Give permanent rules an annual review date too. |
| Purpose | Business justification an auditor can understand. |
| Log matches |  |

## Example input

Press **Fill in example** in the tool to load this input.

| Input | Value |
|---|---|
| Rule name | `CRM-Web-SQL` |
| Action | `Allow` |
| Source | `10.20.30.0/24` |
| Source zone / interface | `DMZ` |
| Destination | `10.10.5.40` |
| Destination zone / interface | `SERVERS` |
| Protocol | `TCP` |
| Destination port(s) | `1433` |
| Owner | `App Team` |
| Ticket / change no. | `CHG-2481` |
| Expiry / review date | `2027-06-30` |
| Log matches | `Yes` |

**Purpose**

```text
CRM web (DMZ) to SQL database, application pool only; admin access via a separate rule.
```

**Expected result:** CRM-Web-SQL: allow 10.20.30.0/24 in the DMZ to 10.10.5.40:1433 (MSSQL); owner, ticket, expiry and purpose are set and logging is on. The rule is narrow and documented; no findings.

## Method and assumptions

Addresses are validated as IPv4/IPv6 CIDRs; ports are parsed as single values, ranges or lists within 1–65535. For permits from the internet (any or a public IP) the destination ports are checked against the services in the TCP/UDP Port Reference and ports that must not be internet-facing are flagged red.

Commands follow each platform's native syntax: iptables multiport and comment modules, nftables set syntax, Cisco IOS wildcard masks and ASA subnet masks, FortiGate address/service objects and policy, PowerShell New-NetFirewallRule, and UFW single source/destination rules. ICMP and portless rules are adapted per platform.

## Limits and common mistakes

- The generated commands are a starting point: chain/table names, interfaces, object naming conventions and rule order must be adapted to your environment. NAT, application (L7) control, user-based rules and schedules are not generated. Back up before running commands on a live device.

## FAQ

### What should a good firewall rule request contain?

At least: source, destination, service (protocol/port), action, owner, business justification, ticket number, creation and expiry/review date, and logging. Rules without an owner and an expiry eventually become 'unknown' rules nobody dares to remove.

### Why is an allow rule with source 'any' risky?

The destination service becomes reachable from the whole address space (on an internet-facing interface, the whole world). Restrict the source to specific networks where possible; for genuinely public services (a website), narrow the destination and port as much as you can.

### Do firewall rules need an expiry date?

Temporary access (projects, vendors, tests) must always have one. Giving permanent rules an annual review date provides the 'rule base is reviewed periodically' evidence PCI DSS and ISO 27001 audits ask for.

### How is the same rule written in iptables and nftables?

iptables needs one line per source/destination pair and the multiport module; nftables writes addresses and ports in one rule with { } sets. The tool generates both from the same input.

### Does logging affect performance?

On very high-traffic allow rules log volume grows; still, logging new rules for at least the first weeks is the easiest way to confirm the rule carries the expected traffic. On deny rules, logging matters for incident review.

## Related tools

- [Port Forwarding Planner](https://siberguvenlik.eretek.com/en/tools/port-forwarding-planner)
- [TCP and UDP Port Reference](https://network.eretek.com/en/tools/tcp-udp-port-reference)
- [All 109 Eretek IT tools](https://eretek.com/en/tools)

## Run it locally

The tool is plain HTML, CSS and JavaScript with no build step and no dependencies.

```bash
git clone https://github.com/eretek/firewall-rule-planner.git
cd firewall-rule-planner
node scripts/serve.js        # or: python3 -m http.server 8080
```

Open <http://127.0.0.1:8080/>. Add `?lang=tr` or `?lang=de` for Turkish or German; without it the page follows the browser language and falls back to English. You can also open `index.html` directly from disk.

Run the tests (Node.js 18 or later):

```bash
node test/run.js    # or: npm test
```

The tests run the tool's own fixtures and the worked examples in all three languages without a browser.

## How it works

All processing happens in your browser. The tool makes no network requests, uses no cookies or browser storage, and does not upload anything you paste.

No server-side component is needed. The version on the Eretek website renders the same page through a private WordPress plugin; that plugin only produces the page markup and is not part of this repository.

| Path | Purpose |
|---|---|
| `index.html` | Page shell |
| `src/app.js` | Builds the page in Turkish, English or German from `src/data.js` |
| `src/data.js` | Field definitions, examples and all texts in three languages |
| `src/core.js` | Shared runtime: validation, number formats, result rendering, CSV/ICS export |
| `src/tool.js` | The calculation or analysis for this tool |
| `docs/screenshot.png` | Screenshot used in this README |
| `src/lib/ip.js` | IPv4/IPv6 library (BigInt) |
| `src/lib/ports.js` | TCP/UDP port knowledge base and exposure verdicts |
| `src/tools.css`, `src/page.css` | Styles |
| `test/run.js`, `test/cases.json` | Headless tests |

## License and attribution

This tool is released under the [Eretek Website Attribution License](LICENSE). You may use, modify and redistribute it, including commercially. If you make it available on a website or web application, show a visible, clickable credit linking to https://eretek.com/ on every page where the tool is available, for example:

```html
<a href="https://eretek.com/">Powered by Eretek</a>
```

You may add `rel="nofollow"` to the link. Keep the copyright notice and license text in copies and redistributions.
