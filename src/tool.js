/*! Eretek IT Admin Tools #108 — Firewall Rule Planner */
ERT.def('108', {
	/** Adres listesi: "any" veya virgüllü CIDR/IP. */
	addrs: function (s, field, c) {
		var I = ERT.ip; s = String(s || '').trim();
		if (s === '' || /^(any|\*|herhangi|alle)$/i.test(s)) { return null; }
		return s.split(/[\s,;]+/).filter(Boolean).map(function (x) { var n = I.parseCidr(x); if (n.err) { throw c.fe(field, 'addr', { a: x }); } return n; });
	},
	ports: function (s, c) {
		s = String(s || '').trim(); if (s === '' || /^any$/i.test(s)) { return null; }
		return s.split(/[\s,;]+/).filter(Boolean).map(function (x) {
			var m = /^(\d{1,5})(?:\s*[-:]\s*(\d{1,5}))?$/.exec(x); if (!m) { throw c.fe('ports', 'port', { p: x }); }
			var a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b > 65535 || b < a) { throw c.fe('ports', 'port', { p: x }); } return [a, b];
		});
	},
	run: function (v, c) {
		var I = ERT.ip, P = ERT.ports, self = this, S = this.addrs(v.src, 'src', c), D = this.addrs(v.dst, 'dst', c), proto = v.proto || 'tcp';
		var T = proto === 'tcp' || proto === 'udp' ? this.ports(v.ports, c) : null;
		if ((proto === 'tcp' || proto === 'udp') && !T && v.act === 'allow') { /* any port: uyarı aşağıda */ }
		var name = String(v.name || '').trim().replace(/[^\w.\-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'ERT-RULE';
		var f = [], lvl = function (a) { return a; };
		var today = v.ref ? new Date(v.ref + 'T00:00:00Z') : new Date(), exp = v.exp ? new Date(v.exp + 'T00:00:00Z') : null;
		if (v.act === 'allow') {
			if (!S) { f.push(['warn', c.t('fSrcAny')]); }
			if (!D) { f.push(['warn', c.t('fDstAny')]); }
			if (!S && !D && (!T || proto === 'any')) { f.push(['err', c.t('fAnyAny')]); }
			if (proto === 'any') { f.push(['warn', c.t('fProtoAny')]); }
			else if ((proto === 'tcp' || proto === 'udp') && !T) { f.push(['warn', c.t('fPortAny')]); }
			(T || []).forEach(function (r) { if (r[1] - r[0] >= 1000) { f.push(['warn', c.t('fWide', { r: r[0] + '-' + r[1], n: r[1] - r[0] + 1 })]); } });
			var pub = function (n) { var p = n.fam === 4 ? ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '100.64.0.0/10'] : ['fc00::/7', 'fe80::/10']; return !p.some(function (q) { var x = I.parseCidr(q); return x.fam === n.fam && n.net >= x.net && n.last <= x.last; }); };
			var fromNet = !S || S.some(pub);
			(S || []).forEach(function (n) { if ((n.fam === 4 && n.len < 16) || (n.fam === 6 && n.len < 32)) { f.push(['warn', c.t('fBroad', { a: I.str(n) })]); } });
			(D || []).forEach(function (n) { if ((n.fam === 4 && n.len < 24) || (n.fam === 6 && n.len < 56)) { f.push(['info', c.t('fBroadDst', { a: I.str(n) })]); } });
			if (fromNet && T) {
				var rk = []; T.forEach(function (r) { for (var p = r[0]; p <= r[1]; p++) { var e = P.find(p, proto)[0]; if (e && P.verdict(e, 'internet') === 'err') { rk.push(p + ' ' + e.name); } } });
				if (rk.length) { f.push(['err', c.t('fRisky', { l: rk.slice(0, 8).join(', ') + (rk.length > 8 ? ' …' : '') })]); }
			}
			if (!exp) { f.push(['warn', c.t('fNoExp')]); }
		}
		if (exp && exp < today) { f.push(['err', c.t('fExpired', { d: v.exp })]); }
		if (exp && exp - today > 366 * 864e5) { f.push(['info', c.t('fLongExp')]); }
		if (!String(v.owner || '').trim()) { f.push(['warn', c.t('fOwner')]); }
		if (String(v.purpose || '').trim().length < 15) { f.push(['warn', c.t('fPurpose')]); }
		if (!v.log && v.act === 'allow') { f.push(['info', c.t('fLog')]); }
		if (!f.length) { f.push(['ok', c.t('fClean')]); }
		// Komut üretimi
		var A = v.act === 'allow', fams = {}; (S || []).concat(D || []).forEach(function (n) { fams[n.fam] = 1; });
		if (fams[4] && fams[6] && S && D && !S.some(function (s) { return D.some(function (d) { return d.fam === s.fam; }); })) { throw c.fe('dst', 'fam'); }
		var famList = Object.keys(fams).length ? Object.keys(fams).map(Number) : [4];
		var pr = proto === 'any' ? null : proto, cmt = (v.name || name) + (v.ticket ? ' ' + v.ticket : '') + (v.exp ? ' exp ' + v.exp : '');
		var pstr = function (sep) { return (T || []).map(function (r) { return r[0] === r[1] ? String(r[0]) : r[0] + sep + r[1]; }).join(','); };
		var list = function (L, fam) { return L ? L.filter(function (n) { return n.fam === fam; }) : null; };
		var out = [], add = function (h, a) { out.push('# ' + h); out = out.concat(a); out.push(''); };
		// iptables
		var ipt = [];
		famList.forEach(function (fam) {
			var cmd = fam === 4 ? 'iptables' : 'ip6tables', ss = list(S, fam), dd = list(D, fam);
			(ss || [null]).forEach(function (s) { (dd || [null]).forEach(function (d) {
				var mt = cmd + ' -A FORWARD' + (s ? ' -s ' + I.str(s) : '') + (d ? ' -d ' + I.str(d) : '') + (pr && pr !== 'icmp' ? ' -p ' + pr : (pr === 'icmp' ? ' -p ' + (fam === 4 ? 'icmp' : 'ipv6-icmp') : '')) +
					(T ? (T.length > 1 || T[0][0] !== T[0][1] ? ' -m multiport --dports ' + pstr(':') : ' --dport ' + T[0][0]) : '');
				if (v.log) { ipt.push(mt + ' -j LOG --log-prefix "' + name.slice(0, 20) + ' "'); }
				ipt.push(mt + ' -m comment --comment "' + cmt.slice(0, 250) + '" -j ' + (A ? 'ACCEPT' : 'DROP'));
			}); });
		});
		add('Linux iptables / ip6tables', ipt);
		// nftables
		var nft = [];
		famList.forEach(function (fam) {
			var k = fam === 4 ? 'ip' : 'ip6', ss = list(S, fam), dd = list(D, fam);
			nft.push('nft add rule inet filter forward' + (ss ? ' ' + k + ' saddr { ' + ss.map(I.str).join(', ') + ' }' : '') + (dd ? ' ' + k + ' daddr { ' + dd.map(I.str).join(', ') + ' }' : '') +
				(pr === 'tcp' || pr === 'udp' ? ' ' + pr + (T ? ' dport { ' + pstr('-') + ' }' : '') : (pr === 'icmp' ? (fam === 4 ? ' ip protocol icmp' : ' ip6 nexthdr ipv6-icmp') : '')) + (v.log ? ' log prefix "' + name.slice(0, 20) + ' "' : '') + ' counter ' + (A ? 'accept' : 'drop') + ' comment "' + cmt.slice(0, 120) + '"');
		});
		add('nftables', nft);
		// Cisco IOS extended ACL
		var cis = function (n) { if (!n) { return 'any'; } if (n.fam === 4) { return n.len === 32 ? 'host ' + I.fmt4(n.net) : I.fmt4(n.net) + ' ' + I.fmt4(I.hostMask(4, n.len)); } return n.len === 128 ? 'host ' + I.fmt6(n.net) : I.str(n); };
		var ios = ['ip access-list extended ' + name, ' remark ' + cmt.slice(0, 100)], asa = [];
		(S || [null]).forEach(function (s) { (D || [null]).forEach(function (d) {
			if (s && d && s.fam !== d.fam) { return; }
			(T || [null]).forEach(function (r) {
				var pp = r ? (r[0] === r[1] ? ' eq ' + r[0] : ' range ' + r[0] + ' ' + r[1]) : '';
				ios.push(' ' + (A ? 'permit' : 'deny') + ' ' + (pr || 'ip') + ' ' + cis(s) + ' ' + cis(d) + pp + (v.log ? ' log' : ''));
				var am = function (n) { if (!n) { return 'any'; } return n.fam === 4 ? (n.len === 32 ? 'host ' + I.fmt4(n.net) : I.fmt4(n.net) + ' ' + I.lenMask4(n.len)) : (n.len === 128 ? 'host ' + I.fmt6(n.net) : I.str(n)); };
				asa.push('access-list ' + name + ' extended ' + (A ? 'permit' : 'deny') + ' ' + (pr || 'ip') + ' ' + am(s) + ' ' + am(d) + pp + (v.log ? ' log' : ''));
			});
		}); });
		add('Cisco IOS / IOS-XE', ios);
		add('Cisco ASA', ['access-list ' + name + ' remark ' + cmt.slice(0, 100)].concat(asa));
		// FortiGate
		var fg = ['config firewall address'], an = function (n, i, k) { return name.slice(0, 24) + '-' + k + (i + 1); };
		(S || []).forEach(function (n, i) { fg.push('    edit "' + an(n, i, 'src') + '"', n.fam === 4 ? '        set subnet ' + I.fmt4(n.net) + ' ' + I.lenMask4(n.len) : '        set type ipprefix', '    next'); });
		(D || []).forEach(function (n, i) { fg.push('    edit "' + an(n, i, 'dst') + '"', n.fam === 4 ? '        set subnet ' + I.fmt4(n.net) + ' ' + I.lenMask4(n.len) : '        set type ipprefix', '    next'); });
		fg.push('end');
		if (T && pr) { fg.push('config firewall service custom', '    edit "' + name.slice(0, 30) + '-svc"', '        set ' + pr + '-portrange ' + T.map(function (r) { return r[0] === r[1] ? r[0] : r[0] + '-' + r[1]; }).join(' '), '    next', 'end'); }
		fg.push('config firewall policy', '    edit 0', '        set name "' + name.slice(0, 35) + '"', '        set srcintf "' + (v.szone || 'port1') + '"', '        set dstintf "' + (v.dzone || 'port2') + '"',
			'        set srcaddr ' + (S ? S.map(function (n, i) { return '"' + an(n, i, 'src') + '"'; }).join(' ') : '"all"'), '        set dstaddr ' + (D ? D.map(function (n, i) { return '"' + an(n, i, 'dst') + '"'; }).join(' ') : '"all"'),
			'        set action ' + (A ? 'accept' : 'deny'), '        set schedule "always"', '        set service ' + (T && pr ? '"' + name.slice(0, 30) + '-svc"' : (pr === 'icmp' ? '"ALL_ICMP"' : '"ALL"')), '        set logtraffic ' + (v.log ? 'all' : 'utm'), '        set comments "' + cmt.slice(0, 1000) + '"', '    next', 'end');
		add('FortiGate CLI', fg);
		// Windows Defender Firewall
		var win = 'New-NetFirewallRule -DisplayName "' + (v.name || name).replace(/"/g, '') + '" -Direction Inbound -Action ' + (A ? 'Allow' : 'Block') + (pr && pr !== 'icmp' ? ' -Protocol ' + pr.toUpperCase() : (pr === 'icmp' ? ' -Protocol ICMPv4' : '')) +
			(T && pr !== 'icmp' ? ' -LocalPort ' + pstr('-') : '') + (S ? ' -RemoteAddress ' + S.map(I.str).join(',') : '') + (D ? ' -LocalAddress ' + D.map(I.str).join(',') : '') + ' -Description "' + cmt.replace(/"/g, '') + '"';
		add('Windows (PowerShell)', [win]);
		// UFW
		var ufw = [];
		(S || [null]).forEach(function (s) { (D || [null]).forEach(function (d) { if (s && d && s.fam !== d.fam) { return; } ufw.push('ufw ' + (A ? 'allow' : 'deny') + (pr === 'tcp' || pr === 'udp' ? ' proto ' + pr : '') + ' from ' + (s ? I.str(s) : 'any') + ' to ' + (d ? I.str(d) : 'any') + (T ? ' port ' + pstr(':') : '') + " comment '" + cmt.replace(/'/g, '').slice(0, 60) + "'"); }); });
		if (pr === 'icmp') { ufw = ['# ' + c.t('ufwIcmp')]; }
		add('UFW', ufw);
		// Kural kaydı (Markdown)
		var fmtA = function (L) { return L ? L.map(I.str).join(', ') : 'any'; };
		var md = ['# ' + c.t('mdT') + ': ' + (v.name || name), '', '| ' + c.t('mdF') + ' | ' + c.t('mdV') + ' |', '|---|---|',
			'| ' + c.t('L_act') + ' | ' + c.t('a_' + v.act) + ' |', '| ' + c.t('L_src') + ' | ' + fmtA(S) + (v.szone ? ' (' + v.szone + ')' : '') + ' |', '| ' + c.t('L_dst') + ' | ' + fmtA(D) + (v.dzone ? ' (' + v.dzone + ')' : '') + ' |',
			'| ' + c.t('L_svc') + ' | ' + (pr || 'any') + (T ? '/' + pstr('-') : '') + ' |', '| ' + c.t('L_owner') + ' | ' + (v.owner || '–') + ' |', '| ' + c.t('L_ticket') + ' | ' + (v.ticket || '–') + ' |',
			'| ' + c.t('L_exp') + ' | ' + (v.exp || '–') + ' |', '| ' + c.t('L_log') + ' | ' + c.yn(!!v.log) + ' |', '', '## ' + c.t('L_purpose'), '', String(v.purpose || '–'), '', '## ' + c.t('mdFind'), ''];
		f.forEach(function (x) { md.push('- [' + x[0].toUpperCase() + '] ' + x[1]); });
		md.push('', '## ' + c.t('mdTest'), '');
		var td = D && D[0] ? I.fmt(D[0].fam, D[0].fam === 4 && D[0].len < 31 ? D[0].net + 1n : D[0].net) : '<dst>';
		if (pr === 'tcp' && T) { md.push('- `nc -vz ' + td + ' ' + T[0][0] + '`', '- `Test-NetConnection ' + td + ' -Port ' + T[0][0] + '`'); }
		else if (pr === 'udp' && T) { md.push('- `nc -vzu ' + td + ' ' + T[0][0] + '`'); }
		else { md.push('- `ping ' + td + '`'); }
		md.push('- ' + c.t('mdNeg'), '', '## ' + c.t('mdBack'), '', '- ' + c.t('mdBack1'), '- ' + c.t('mdBack2'), '', '## ' + c.t('mdCmd'), '', '```', out.join('\n').trim(), '```');
		var ne = f.filter(function (x) { return x[0] === 'err'; }).length, nw = f.filter(function (x) { return x[0] === 'warn'; }).length;
		return { big: c.t('big', { e: ne, w: nw }), msgs: f, kv: [[c.t('L_act'), c.t('a_' + v.act)], [c.t('L_src'), fmtA(S)], [c.t('L_dst'), fmtA(D)], [c.t('L_svc'), (pr || 'any') + (T ? '/' + pstr('-') : '')], [c.t('L_exp'), v.exp || '–']],
			pre: [{ h: c.t('h_cmd'), text: out.join('\n').trim() }, { h: c.t('h_md'), text: md.join('\n') }], x: { copy: out.join('\n').trim(), md: { name: 'firewall-rule-' + name.toLowerCase(), text: md.join('\n') } },
			v: { err: ne, warn: nw, codes: f.map(function (x) { return x[0]; }), ipt: ipt.length } };
	}
});
